import {createHash} from 'node:crypto';
import {imageDimensions} from '../../game/src/assets/native/native-security.mjs';
const folder='authoring/ui/new-game-confirmation/';
const check=(ok,message)=>{if(!ok)throw Error('Confirmation artwork: '+message);};
const hash=b=>createHash('sha256').update(b).digest('hex');
export async function verifyConfirmationReference(read){
 const m=JSON.parse(await read(folder+'provenance.json',8192));
 check(m.schema===1&&m.id==='PZ-UI-003'&&m.rights==='owner-authorized-ui-publication'&&typeof m.authorization==='string'&&m.authorization.length>0,'publication authorization');
 const s=m.source;
 check(s?.storage==='exact-byte-split-v1'&&s.width===2048&&s.height===1152&&Number.isSafeInteger(s.bytes)&&s.bytes>0&&s.bytes<=8*1024*1024&&/^[a-f0-9]{64}$/.test(s.sha256)&&Array.isArray(s.parts)&&s.parts.length===2,'invalid source record');
 const chunks=await Promise.all(s.parts.map(async(p,i)=>{
  const name=folder+'PZ-UI-003.png.part-0'+i;
  check(p?.path===name&&Number.isSafeInteger(p.bytes)&&p.bytes>0&&p.bytes<=3*1024*1024&&/^[a-f0-9]{64}$/.test(p.sha256),'invalid source part');
  const b=await read(name,3*1024*1024);check(b.length===p.bytes&&hash(b)===p.sha256,'SHA-256 or length mismatch '+name);return b;
 }));
 const original=Buffer.concat(chunks);check(original.length===s.bytes&&hash(original)===s.sha256,'SHA-256 mismatch reassembled original');
 const d=imageDimensions(original);check(d.mime==='image/png'&&d.width===s.width&&d.height===s.height,'invalid image dimensions');
 check(m.runtime?.reuseManifest==='game/data/assets/public-menu-ui.json'&&m.runtime.background==='public/assets/ui/main-menu-background.webp'&&m.runtime.wordmark==='public/assets/ui/project-z-wordmark.webp','invalid shared artwork paths');
 return {sha256:s.sha256,bytes:s.bytes};
}
