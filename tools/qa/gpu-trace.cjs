/* Playwright injection only. No runtime import, user data, shader sources or
 * synchronous GPU polls. Observe the compile/link checks Three already makes. */
function installGpuTrace(){
 const events=[],contexts=new WeakSet(),get=HTMLCanvasElement.prototype.getContext;
 const emit=(kind,data)=>{
  if(events.length===96)events.shift();
  events.push({ms:Math.round(performance.now()),kind,...data});
 };
 const clean=s=>String(s??'').replace(/[^a-zA-Z0-9_ ()+.,:-]/g,' ').slice(0,160);
 const signature=src=>{
  let hash=2166136261;
  for(let i=0;i<src.length;i++)hash=Math.imul(hash^src.charCodeAt(i),16777619);
  const name=src.match(/#define SHADER_NAME\s+(\w+)/)?.[1]??'shader';
  return name.slice(0,42)+'-'+(hash>>>0).toString(16);
 };
 let generation=0,errors=0,losses=0,latest=()=>({});
 window.__hillviewTrace=()=>({errors,losses,events,latest:latest()});
 HTMLCanvasElement.prototype.getContext=function(...args){
  const gl=get.apply(this,args);
  if(this.id!=='view'||args[0]!=='webgl2'||!gl||contexts.has(gl))return gl;
  contexts.add(gl);
  const id=++generation,shaders=new WeakMap(),programs=new WeakMap();
  let serial=0,switches=0,submissions=0,last=null,changes=[],allocated=0,textureBytes=0;
  let bindings=new Map(),sizes=new WeakMap(),unit=gl.TEXTURE0,previous=-Infinity;
  const backend=gl.getExtension('WEBGL_debug_renderer_info');
  emit('context',{id,backend:clean(gl.getParameter(backend?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)),
   textureSize:gl.getParameter(gl.MAX_TEXTURE_SIZE),units:gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),samples:gl.getParameter(gl.SAMPLES)});
  const snapshot=()=>{
   const d=window.hillviewEnvironmentDiagnostics?.();
   return {id,submissions,switches,changes:changes.slice(),allocated,estimatedRGBA8Bytes:textureBytes,
    sites:d?.activeSites?.map(s=>s.id).slice(0,16),position:d?.position?.map(Math.round),
    renderer:d?.renderer,pending:d?.gpuQueue?.pending,blocked:d?.gpuQueue?.blocked};
  };
  latest=snapshot;
  function observe(key,callback){
   const fn=gl[key];
   gl[key]=function(...args){const result=fn.apply(this,args);callback(result,...args);return result;};
  }
  observe('shaderSource',(_,shader,src)=>{if(shader)shaders.set(shader,signature(src));});
  observe('createProgram',program=>{if(program)programs.set(program,{variant:++serial,shaders:[]});});
  observe('attachShader',(_,p,s)=>programs.get(p)?.shaders.push(shaders.get(s)));
  observe('linkProgram',(_,p)=>emit('link',{id,...programs.get(p)}));
  observe('getProgramParameter',(ok,p,key)=>{
   if(key===gl.LINK_STATUS&&ok===false&&!gl.isContextLost()){
    errors++;emit('link-failure',{id,...programs.get(p),log:clean(gl.getProgramInfoLog(p))});
   }
  });
  observe('getShaderParameter',(ok,s,key)=>{
   if(key===gl.COMPILE_STATUS&&ok===false&&!gl.isContextLost()){
    errors++;emit('compile-failure',{id,shader:shaders.get(s),log:clean(gl.getShaderInfoLog(s))});
   }
  });
  observe('useProgram',(_,p)=>{
   const variant=programs.get(p)?.variant;
   if(variant&&variant!==last){switches++;last=variant;if(changes.length===12)changes.shift();changes.push(variant);}
   const now=performance.now();
   if(now-previous>=1500){previous=now;emit('sample',snapshot());}
  });
  for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'])observe(name,()=>submissions++);
  observe('activeTexture',(_,v)=>unit=v);
  observe('bindTexture',(_,target,tex)=>bindings.set(unit+':'+target,tex));
  function allocate(target,levels,w,h,depth=1){
   const tex=bindings.get(unit+':'+target);
   if(!tex||!Number.isFinite(w*h*depth))return;
   let bytes=0;
   for(let i=0;i<Math.min(levels,32);i++)bytes+=Math.max(1,w>>i)*Math.max(1,h>>i)*depth*4;
   textureBytes+=bytes-(sizes.get(tex)??0);sizes.set(tex,bytes);allocated++;
  }
  observe('texStorage2D',(_,t,l,f,w,h)=>allocate(t,l,w,h));
  observe('texStorage3D',(_,t,l,f,w,h,d)=>allocate(t,l,w,h,d));
  observe('texImage2D',(_,t,l,f,...a)=>{if(l===0)allocate(t,1,a.length===3?a[2]?.width:a[0],a.length===3?a[2]?.height:a[1]);});
  observe('deleteTexture',(_,t)=>{textureBytes-=sizes.get(t)??0;sizes.delete(t);});
  this.addEventListener('webglcontextlost',()=>{losses++;emit('lost',snapshot());});
  this.addEventListener('webglcontextrestored',()=>{
   sizes=new WeakMap();bindings.clear();textureBytes=0;unit=gl.TEXTURE0;last=null;changes=[];emit('restored',{id});
  });
  return gl;
 };
}
module.exports={installGpuTrace};
