// Explicit paths only. Neither the reference nor the native master is copied
// to dist. Verify both independently of the legacy source and WebP checks.
import {createHash} from 'node:crypto';
import {imageDimensions} from '../../game/src/assets/native/native-security.mjs';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const check=(ok,why)=>{if(!ok)throw Error('Cinematic source: '+why);};
const paths={
 'PZ-UI-001':['title-screen','title','title'],
 'PZ-UI-002':['main-menu','main menu','main-menu'],
 'PZ-UI-004':['loading/initial','Initial loading screen','initial'],
 'PZ-UI-005':['loading/native-assets','Native asset loading screen','native-assets'],
 'PZ-UI-006':['loading/world-streaming','World streaming loading screen','world-streaming'],
 'PZ-UI-007':['loading/continue','Continue saved game loading screen','continue']
};
export async function verifyPlate(read,manifest){
 const [folder,filename,name]=paths[manifest.id];
 const refDir='authoring/ui/'+folder+'/r2/',master='authoring/ui/captures/'+name;
 const ref=JSON.parse(await read(refDir+'reference.json',4096));
 const metaBytes=await read(master+'.json',16384),meta=JSON.parse(metaBytes);
 check(ref.id===manifest.id&&ref.revision===2&&ref.filename===filename+'.png'&&ref.sha256===manifest.referenceSha256,'wrong reference');
 check(digest(metaBytes)===manifest.captureSha256&&meta.name===name&&meta.quality==='high'&&meta.renderer?.triangles>0&&meta.renderer.calls>0&&meta.engine.startsWith('Three.js WebGL2')&&meta.sites.some(s=>s.id===meta.site),'wrong capture');
 for(const [file,record,width,height] of [[refDir+filename+'.png',ref,1672,941],[master+'.png',meta,3840,2160]]){
  const bytes=await read(file,24*1024*1024);
  check(bytes.length===record.bytes&&digest(bytes)===record.sha256,'SHA-256 mismatch '+file);
  const d=imageDimensions(bytes);
  check(d.mime==='image/png'&&d.width===width&&d.height===height,'wrong PNG dimensions');
 }
}
