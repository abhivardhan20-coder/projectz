import {definitions,requireDefinition,metadata,hash,random} from './definitions.mjs';
import {initialState,validateState,reduceState,canStack} from './state.mjs';
import {ringSweep,wallProfile,diskProfile,stripProfile,dentFunction,triangleCount} from './geometry.mjs';
import {makeLabel} from './labels.mjs';
import {buildContents} from './contents.mjs';

export function createPreservedFoodKit(T,{glassQuality='physical',inventoryAdapter=null}={}){
 if(!T?.BufferGeometry||!T?.Group)throw Error('Pass the host Three.js namespace');
 const cacheG=new Map(),cacheM=new Map(),active=new Map(),textures=new Set();let disposed=false,serial=0;
 const geometry=(key,f)=>{if(!cacheG.has(key))cacheG.set(key,f());return cacheG.get(key);};
 const material=(key,f)=>{if(!cacheM.has(key)){const m=f();cacheM.set(key,m);if(m.map)textures.add(m.map);}return cacheM.get(key);};
 const metal=(rust=0)=>material('metal:'+rust,()=>new T.MeshStandardMaterial({color:new T.Color(0xb4b8b6).lerp(new T.Color(0x875131),rust),metalness:1-rust,roughness:.32+rust*.45}));
 const steel=()=>metal(0),rubber=()=>material('gasket',()=>new T.MeshStandardMaterial({color:0xc65a21,roughness:.82}));
 const capMat=()=>material('goldcap',()=>new T.MeshStandardMaterial({color:0xb2a07a,metalness:.86,roughness:.36}));
 const glass=lod=>material('glass:'+glassQuality+':'+lod,()=>glassQuality==='physical'&&lod===0?new T.MeshPhysicalMaterial({color:0xf1faf0,transmission:1,opacity:1,roughness:.075,ior:1.5,thickness:.003,metalness:0,side:T.FrontSide}):new T.MeshStandardMaterial({color:0xc4e1d1,transparent:true,opacity:lod===2?.19:.25,depthWrite:false,roughness:.19,metalness:0,side:T.FrontSide}));
 function addMesh(parent,g,m,name,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.name=name;o.position.set(x,y,z);o.castShadow=!m.transparent&&!(m.transmission>0);o.receiveShadow=true;parent.add(o);return o;}
 function group(parent,name,x=0,y=0,z=0){const o=new T.Group();o.name=name;o.position.set(x,y,z);parent.add(o);return o;}
 function build(instance){const {root,definition:d}=instance,s=instance._state,lod=instance.lod;for(const g of instance._private)g.dispose();instance._private.clear();root.traverse(o=>{if(o.isInstancedMesh)o.dispose?.();});root.clear();
 const [w,h,z]=d.dimensions,r=w/2,rz=z/2,rounded=d.family==='tin'||d.family==='clamp',isMetal=d.family==='can'||d.family==='tin',n=d.lodSegments[lod],dent=dentFunction(d,s);
 const key=d.id+':'+lod;const priv=(parent,g,m,name,x=0,y=0,z=0)=>{instance._private.add(g);return addMesh(parent,g,m,name,x,y,z);};
 const sweep=(parent,part,profile,m,opts={},dynamic=false)=>{const make=()=>ringSweep(T,profile,n,{rounded,...opts});return dynamic?priv(parent,make(),m,part):addMesh(parent,geometry(key+':'+part,make),m,part);};
 const body=group(root,'body');sweep(body,isMetal?'formed_hollow_shell':'hollow_glass_body',wallProfile(d,lod),isMetal?steel():glass(lod),{dent},!!dent);
 const ring=(parent,name,radius,t,y,m=steel())=>{const g=geometry(key+':'+name,()=>new T.TorusGeometry(radius,t,lod===0?5:3,n));const o=addMesh(parent,g,m,name,0,y,0);o.rotation.x=Math.PI/2;return o;};
 const rust=Math.round(Math.max(s.damage.rustAmount,s.damage.variantId==='rust'?.65:0)*4)/4;
 if(isMetal&&d.family==='can'&&lod===0){const rim=Math.min(.0012,h*.055);for(const [name,y] of [['lower_seam',rim*.7],['upper_seam',h-rim*.7]])ring(body,name,r-rim*.5,rim*.42,y,metal(rust*.7));}
 if(isMetal&&rust>0){const bandH=Math.min(.0018,h*.05);sweep(body,'localized_oxidation_lower',stripProfile(d,.001,.001+bandH,.993),metal(rust),{dent},!!dent);}
 const wear=Math.round(Math.max(s.damage.labelWear,s.damage.variantId==='scuffed'?.75:s.damage.variantId==='used'?.28:0)*4)/4;
 const labelMat=top=>material('label:'+d.id+':'+wear+':'+top,()=>makeLabel(T,d,wear,top));
 if(d.family==='can')sweep(root,'wrap_label',stripProfile(d,Math.min(.004,h*.11),h-Math.min(.004,h*.11),.977),labelMat(false),{dent},!!dent);
 else if(d.family==='jar'||d.family==='bottle'){
  const y0=d.family==='bottle'?h*.12:h*.13,y1=d.family==='bottle'?h*.62:h*.68;
  sweep(root,'paper_wrap',stripProfile(d,y0,y1,1.001),labelMat(false));
 }else if(d.family==='clamp'){const g=geometry(key+':label_plane',()=>new T.PlaneGeometry(w*.65,h*.42));addMesh(root,g,labelMat(true),'front_label',0,h*.43,rz+.00015);}
 // All movable parts are assembled relative to their semantic local pivots.
 const screw=d.closure==='screw',clamp=d.family==='clamp',lipY=isMetal?h-.0021:h-(d.family==='bottle'?.016:clamp?.010:.012),pivot=group(root,'closure_pivot',0,lipY,screw?0:-rz);
 const lid=group(pivot,'lid_assembly',0,0,screw?0:rz);
 if(isMetal){const lidRx=r*.955,lidRz=rz*.955,top=.0008;const deformed=['partiallyOpen','open'].includes(s.closurePose);let panel=deformed?ringSweep(T,diskProfile(lidRx,lidRz,0,top),n,{rounded}):geometry(key+':lid_panel',()=>ringSweep(T,diskProfile(lidRx,lidRz,0,top),n,{rounded}));
  // Retained-edge deformation, with a continuous bend increasing towards the leading edge.
  if(['partiallyOpen','open'].includes(s.closurePose)){const p=panel.attributes.position,amount=s.closurePose==='partiallyOpen'?.18:.36;for(let i=0;i<p.count;i++){const zz=p.getZ(i),t=(zz+lidRz)/(2*lidRz);p.setY(i,p.getY(i)+amount*lidRz*t*t);}panel.computeVertexNormals();panel.computeBoundingBox();}
  if(deformed)priv(lid,panel,metal(rust*.5),'lid_panel');else addMesh(lid,panel,metal(rust*.5),'lid_panel');
  if(d.family==='tin'){const g=geometry(key+':toplabel',()=>new T.PlaneGeometry(w*.83,z*.76));const o=addMesh(lid,g,labelMat(true),'printed_top',0,top+.0001,0);o.rotation.x=-Math.PI/2;if(s.closurePose!=='closed')o.visible=false;}
  if(d.family==='can'&&lod===0&&!deformed){ring(lid,'score_line',lidRx*.84,.00027,top+.00003,steel());}
  const tab=group(lid,'pull_tab_pivot',0,top+.00025,-rz*.18);const tabGeo=geometry(key+':pulltab',()=>new T.TorusGeometry(Math.min(r,rz)*.19,.00048,lod===0?5:3,lod===0?20:10));const tabMesh=addMesh(tab,tabGeo,steel(),'pull_ring',0,0,rz*.10);tabMesh.rotation.x=Math.PI/2;tabMesh.scale.set(.75,1.25,1);if(s.tabRaised)tab.rotation.x=-.83;
  const rivet=geometry(key+':rivet',()=>new T.CylinderGeometry(.0012,.0012,.00045,8));addMesh(lid,rivet,steel(),'tab_rivet',0,top+.0002,-rz*.18);
  if(s.closurePose==='partiallyOpen')pivot.rotation.x=-.72;if(s.closurePose==='open')pivot.rotation.x=-1.65;
 }else if(screw){const neck=d.family==='bottle'?r*.42:r*.82,capR=neck+.0018,capH=h-lipY;const capProfile=[[neck-.0006,.0005],[capR-.0005,0],[capR,.0015],[capR,capH-.001],[capR-.001,capH],[0,capH],[0,capH-.0012],[neck-.001,capH-.0012],[neck-.001,.0005]];sweep(lid,'threaded_cap',capProfile,capMat(),{rounded:false});
  if(lod<2){for(let i=0;i<(lod===0?24:12);i++){const a=i*Math.PI*2/(lod===0?24:12);const g=geometry(key+':grip',()=>new T.BoxGeometry(.0007,capH*.55,.0006));const o=addMesh(lid,g,capMat(),'cap_grip',Math.sin(a)*(capR-.0002),capH*.51,Math.cos(a)*(capR-.0002));o.rotation.y=a;}
   const threadGeo=geometry(key+':thread',()=>{const pts=[];for(let i=0;i<=n*2;i++){const a=i/n*2*Math.PI;pts.push(new T.Vector3(Math.sin(a)*(neck+.0003),lipY-.006+.004*i/(n*2),Math.cos(a)*(neck+.0003)));}return new T.TubeGeometry(new T.CatmullRomCurve3(pts),n*2,.00038,4,false);});addMesh(body,threadGeo,glass(lod),'neck_thread');}
  if(s.closurePose==='partiallyOpen'){pivot.rotation.y=1.8;pivot.position.y+=.009;}if(s.closurePose==='open'){pivot.rotation.z=-.35;pivot.position.x=r*1.45;pivot.position.y+=.018;}
 }else if(clamp){sweep(lid,'glass_lid',diskProfile(r*.91,rz*.91,.001,h-lipY),glass(lod));const gasket=group(root,'sealing_gasket',0,0,0);sweep(gasket,'rubber_seal',[[r*.88,lipY-.001,rz*.88],[r*.90,lipY,rz*.90],[r*.90,lipY+.001,rz*.90],[r*.85,lipY+.001,rz*.85],[r*.85,lipY-.001,rz*.85],[r*.88,lipY-.001,rz*.88]],rubber());if(s.gasketRemoved){gasket.position.x=w*1.25;gasket.position.y=-lipY+.002;}
  const wire=group(root,'clamp_lever_pivot',0,lipY-.028,rz-.009);const wireMat=metal(s.damage.variantId==='wornClamp'?.35:rust*.45);const wireGeo=(name,coords)=>geometry(key+':'+name,()=>new T.TubeGeometry(new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p))),lod===0?18:8,.00125,lod===0?6:4,false));
  addMesh(wire,wireGeo('bail',[[-.016,0,0],[-.017,.023,.005],[0,.032,.007],[.017,.023,.005],[.016,0,0]]),wireMat,'wire_bail');
  addMesh(wire,wireGeo('lever',[[-.016,.002,0],[-.013,-.014,.005],[0,-.018,.006],[.013,-.014,.005],[.016,.002,0]]),wireMat,'clamp_lever');if(!s.clampLocked)wire.rotation.x=.85;
  const hinge=geometry(key+':hinge',()=>new T.CylinderGeometry(.003,.003,.037,12));const hm=addMesh(root,hinge,wireMat,'rear_hinge',0,lipY,-rz+.0032);hm.rotation.z=Math.PI/2;if(s.closurePose==='open')pivot.rotation.x=-1.85;else if(s.closurePose==='partiallyOpen')pivot.rotation.x=-.62;
 }
 if(s.closurePose==='detached'){pivot.rotation.set(0,0,0);pivot.position.set(w*.85,.001,screw?0:-rz);}
 if(d.family==='bottle'&&s.damage.variantId==='residue'){ring(root,'dried_residue',r*.42,.0008,lipY-.001,material('sauce_residue',()=>new T.MeshStandardMaterial({color:0x833c1e,roughness:.91})));}
 buildContents({T,root,mesh:addMesh,geometry,material,privateMesh:priv},d,s,lod);
 const anchors=group(root,'semantic_anchors');group(anchors,'SOCKET_STACK_BASE',0,0,0);group(anchors,'SOCKET_STACK_TOP',0,h,0);group(anchors,'SOCKET_GRIP_PRIMARY',0,h*.52,0);root.userData={assetId:d.id,instanceId:instance.instanceId,version:d.version,collider:metadata(d).collider,stackable:canStack(d,s),lod};
 }
 function create(id,opts={}){if(disposed)throw Error('Kit disposed');const definition=requireDefinition(id),instanceId=opts.instanceId??'pres-'+(++serial);if(active.has(instanceId))throw Error('Duplicate instance identity');const root=new T.Group();root.name=id;const lod=opts.lod??0;if(![0,1,2].includes(lod))throw Error('Invalid LOD');const seed=opts.seed??hash(instanceId);const state=opts.state?validateState(definition,opts.state):initialState(definition,{condition:opts.condition??'fresh',damage:{variantId:opts.damageVariant??'clean',dentAmount:opts.dentAmount??0,rustAmount:0,labelWear:0,seed}});
 let released=false;const inst={root,definition,instanceId,lod,_state:state,_private:new Set(),get state(){return JSON.parse(JSON.stringify(this._state));},get components(){const o={};root.traverse(n=>{if(n.name)o[n.name]=n;});return o;},get bounds(){return new T.Box3().setFromObject(root,true);},get measuredDimensions(){return this.bounds.getSize(new T.Vector3()).toArray();},get metadata(){return {...metadata(definition),state:this.state,instanceId,lod:this.lod,measuredDimensions:this.measuredDimensions};},command(c){if(released)throw Error('Released');const next=reduceState(definition,this._state,c);if(next.transfer&&inventoryAdapter){const accepted=inventoryAdapter.commit({instanceId,expectedRevision:this._state.revision,nextState:next.state,quantity:next.transfer});if(accepted!==true)throw Error('Transfer rejected by authoritative owner');}this._state=next.state;build(this);return {state:this.state,transfer:next.transfer};},restore(s){if(released)throw Error('Released');this._state=validateState(definition,s);build(this);},serialize(){return {schema:1,assetId:id,instanceId,state:this.state,lod:this.lod};},setLOD(v){if(released||![0,1,2].includes(v))throw Error('Invalid LOD');if(v!==this.lod){this.lod=v;build(this);}},release(){if(released)return;released=true;root.removeFromParent();root.traverse(o=>{if(o.isInstancedMesh)o.dispose?.();});root.clear();for(const g of this._private)g.dispose();this._private.clear();active.delete(instanceId);}};active.set(instanceId,inst);try{build(inst);}catch(e){inst.release();throw e;}return inst;}
 function restore(serialized){if(serialized.schema!==1)throw Error('Unsupported schema');return create(serialized.assetId,{instanceId:serialized.instanceId,state:serialized.state,lod:serialized.lod});}
 function dispose(){if(disposed)return;for(const a of [...active.values()])a.release();for(const g of cacheG.values())g.dispose();for(const m of cacheM.values())m.dispose();for(const t of textures)t.dispose();cacheG.clear();cacheM.clear();textures.clear();disposed=true;}
 return {create,restore,dispose,definitions,updateLOD(camera,viewportHeight,{near=85,medium=25,hysteresis=.15}={}){const eye=new T.Vector3();camera.getWorldPosition(eye);let changed=0;for(const i of active.values()){const center=i.root.getWorldPosition(new T.Vector3());const extent=Math.max(...i.definition.dimensions);const px=camera.isOrthographicCamera?extent*viewportHeight*camera.zoom/(camera.top-camera.bottom):extent*viewportHeight/(2*Math.max(.001,eye.distanceTo(center))*Math.tan(camera.fov*Math.PI/360));let lod=i.lod;if(lod===0&&px<near*(1-hysteresis))lod=px<medium*(1-hysteresis)?2:1;else if(lod===1){if(px>near*(1+hysteresis))lod=0;else if(px<medium*(1-hysteresis))lod=2;}else if(lod===2&&px>medium*(1+hysteresis))lod=px>near*(1+hysteresis)?0:1;if(lod!==i.lod){i.setLOD(lod);changed++;}}return changed;},stats:()=>({instances:active.size,cachedGeometries:cacheG.size,cachedMaterials:cacheM.size,cachedTextures:textures.size})};
}
export function countTriangles(root){let triangles=0;root.traverse(o=>{if(o.isMesh&&o.visible)triangles+=triangleCount(o.geometry)*(o.isInstancedMesh?o.count:1);});return triangles;}
