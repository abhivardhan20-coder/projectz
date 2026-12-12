/* One linear, mip-filtered microrelief field per world. Pavement, its markings
 * and the soil beside it sample the same water film in metres. */
import * as T from '../vendor/three.mjs';
import {roadNodes,scale} from './layout.mjs';

function relief(n=128){
 const data=new Uint8Array(n*n*4);
 const hash=(i,j)=>{let v=Math.imul(i+181,453695573)^Math.imul(j+1,84917963);v=Math.imul(v^(v>>>15),374761393);return ((v^(v>>>16))>>>0)/4294967296;};
 const noise=(x,y,k)=>{
  const a=x*k/n,b=y*k/n,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;
  const h=(p,q)=>hash(p%k,q%k);
  return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v;
 };
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4;
  data[i]=255*(.48*noise(x,y,5)+.28*noise(x,y,11)+.16*noise(x,y,31)+.08*hash(x,y));
  data[i+1]=hash(x+19,y)*255;data[i+2]=hash(y+43,x)*255;data[i+3]=255;
 }
 const map=new T.DataTexture(data,n,n,T.RGBAFormat);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;
 map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 return map;
}
const xAxes=['NW','MID','NE'].map(k=>roadNodes[k][0]*scale);
const zAxes=['NW','WR','MID','SW'].map(k=>roadNodes[k][1]*scale);
const distance=(axes,p)=>axes.map(a=>'abs('+p+'-'+a.toFixed(4)+')').reduce((a,b)=>'min('+a+','+b+')');
export function createSurfaceWeather(){
 const field=relief(),uniforms={pzRelief:{value:field},pzWet:{value:0},pzSky:{value:new T.Color()},pzSun:{value:new T.Vector3()}};
 function update(env={}){
  const day=env.daylight??1,cloud=env.cloudCover??env.visualOvercast??env.rain??0;
  uniforms.pzWet.value=T.MathUtils.clamp(env.wetness??env.rain??0,0,1);
  uniforms.pzSky.value.setRGB(.72,.79,.85).multiplyScalar((.025+.95*Math.sqrt(day))*(1-.43*cloud));
  const angle=((env.worldTime??43200)/3600-6)*Math.PI/12;
  uniforms.pzSun.value.set(Math.cos(angle),Math.sin(angle),.42).normalize();
 }
 function coat(material,kind){
  const donor=material.onBeforeCompile,key=material.customProgramCacheKey(),terrain=kind==='terrain';
  const asphalt=kind==='asphalt2'||kind==='repair'||kind==='gutter';
  material.onBeforeCompile=function(s,renderer){
   donor.call(this,s,renderer);Object.assign(s.uniforms,uniforms);
   s.vertexShader='varying vec3 pzP;\n'+s.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\npzP=(modelMatrix*vec4(transformed,1.)).xyz;');
   s.fragmentShader='varying vec3 pzP; uniform sampler2D pzRelief; uniform float pzWet; uniform vec3 pzSky,pzSun;\n'+s.fragmentShader;
   const track=kind==='asphalt2'?`
    float curb=min(${distance(xAxes,'pzP.x')},${distance(zAxes,'pzP.z')});
    float tire=1.-smoothstep(.06,.24,abs(abs(curb-1.56)-.79));
    diffuseColor.rgb*=1.-.105*tire;
    // Grit concentrates against the kerb outside the lane markings.
    float seam=smoothstep(2.62,3.24,curb+.26*(grain.r-.5));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.104,.077,.046),seam*.59*grain.g);
    float aggregate=texture2D(pzRelief,pzP.xz*1.38).g;
    float fines=smoothstep(.51,.72,.62*aggregate+.38*grain.b)*seam;
    diffuseColor.rgb*=.75+.30*aggregate+.21*drift;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.118,.062),fines*.64);
    // The gently crowned carriageway retains more water near the
    // kerb. Tyre paths shed the continuous film before the coarse mix dries.
    drainage=.065*smoothstep(2.04,3.14,curb)-.035*tire;`:'';
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 grain=texture2D(pzRelief,pzP.xz*.118).rgb;
    float drift=texture2D(pzRelief,mat2(.045,.022,-.022,.045)*pzP.xz).r;
    float pool=grain.r*.59+drift*.28+texture2D(pzRelief,pzP.xz*.57).r*.13;
    float drainage=${kind==='gutter'?'.065':'0.'};
    ${track}
    ${asphalt?`
    // Thin damp aggregate remains rough. Only the upper tail of the
    // microrelief signal connects into a reflective film as rain accumulates.
    float damp=pzWet*(.64+.24*grain.r+.20*drift);
    float film=smoothstep(.70,.86,pool+drainage+pzWet*.245)*smoothstep(.08,.60,pzWet);
    // Capillary moisture clings in coarse pores after a shower, briefly
    // sharpening grazing highlights before the connected film dries.
    float pores=smoothstep(.48,.69,pool+drainage)*smoothstep(.08,.35,pzWet)*(1.-smoothstep(.55,.92,pzWet));
    film=max(film,pores*.46);
    float retained=damp*.31;
    diffuseColor.rgb*=clamp(.94+drift*.12-retained-.13*film,.53,1.05);
    roughnessFactor=mix(max(.42,roughnessFactor-retained*.48),.30,film);
    `:`
    float film=smoothstep(.665,.774,pool+pzWet*.294)*smoothstep(.015,.27,pzWet)*${terrain?'clamp(vTer0.z+vTer1.x*.38,0.,1.)':'.44'};
    float retained=pzWet*${terrain?'.26':'.39'};
    diffuseColor.rgb*=clamp(.72+drift*.43+grain.g*.11-retained-.21*film,.39,1.08);
    roughnessFactor=mix(max(.29,roughnessFactor-retained*.6),.165,film);
    `}
    vec3 rainNormal=mat3(viewMatrix)*normalize(vec3((grain.g-.5)*.066,1.,(grain.b-.5)*.066));
    normal=normalize(mix(normal,rainNormal,${asphalt?'.56':'.84'}*film));
   `).replace('#include <opaque_fragment>',`
    vec3 viewRay=normalize(vViewPosition);
    vec3 skyRay=inverseTransformDirection(reflect(-viewRay,normal),viewMatrix);
    float fresnel=.025+.72*pow(1.-clamp(dot(normal,viewRay),0.,1.),5.);
    float edge=smoothstep(.015,.19,skyRay.y+drift*.11);
    vec3 reflected=pzSky*mix(.18,.86,edge)+pzSky*vec3(1.,.78,.49)*pow(max(0.,dot(skyRay,pzSun)),44.)*1.65;
    outgoingLight=mix(outgoingLight,reflected,fresnel*(film*${asphalt?'.57':'.73'}+retained*${asphalt?'.12':'.22'}));
    #include <opaque_fragment>
   `);
  };
  material.customProgramCacheKey=()=>key+'-weather-5-'+kind;
  material.needsUpdate=true;
 }
 return {coat,update,dispose:()=>field.dispose()};
}
