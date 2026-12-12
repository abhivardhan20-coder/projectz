import {verifyPlate} from './plate-source.mjs';
import {createHash} from 'node:crypto';
import {imageDimensions} from '../../game/src/assets/native/native-security.mjs';
const initial=Object.freeze({manifest:'game/data/assets/public-loading-ui.json',folder:'authoring/ui/loading/initial/',output:'assets/ui/loading-initial.webp',id:'PZ-UI-004'});
const native=Object.freeze({manifest:'game/data/assets/public-native-loading-ui.json',folder:'authoring/ui/loading/native-assets/',output:'assets/ui/loading-native-assets.webp',id:'PZ-UI-005'});
// Explicit approved reference list; gameplay plates remain authoring-only.
const cinematic=Object.freeze([
 {id:'PZ-UI-006',folder:'authoring/ui/loading/world-streaming/',manifest:'game/data/assets/public-world-loading-ui.json',output:'assets/ui/loading-world-streaming.webp',parts:3},
 {id:'PZ-UI-007',folder:'authoring/ui/loading/continue/',manifest:'game/data/assets/public-continue-loading-ui.json',output:'assets/ui/loading-continue.webp',parts:3},
 ...[['PZ-UI-008','gameplay-hud',3],['PZ-UI-009','inventory',2],['PZ-UI-010','container-search',2],['PZ-UI-012','portable-lighting',2],['PZ-UI-016','pause',2],['PZ-UI-017','settings',2],['PZ-UI-019','death',2],['PZ-UI-020','save-recovery',2]].map(([id,dir,parts])=>({id,folder:'authoring/ui/'+dir+'/',manifest:'authoring/ui/'+dir+'/provenance.json',output:null,parts}))
].map(Object.freeze));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const check=(ok,message)=>{if(!ok)throw Error('Loading artwork: '+message);};
const integrity=(record,limit)=>Number.isSafeInteger(record?.bytes)&&record.bytes>0&&record.bytes<=limit&&/^[a-f0-9]{64}$/.test(record.sha256);
async function approvedScreenArtwork(read,{manifest,folder,output,id,parts=2}){
 const raw=await read(manifest,8192),m=JSON.parse(raw);
 check(m.schema===1&&m.id===id&&m.rights==='owner-authorized-ui-publication'&&typeof m.authorization==='string'&&m.authorization.length>0,'publication authorization');
 if(manifest!==folder+'provenance.json')check(Buffer.from(raw).equals(await read(folder+'provenance.json',8192)),'provenance record mismatch');
 const s=m.source;
 check(s?.storage==='exact-byte-split-v1'&&s.width===2048&&s.height===1152&&integrity(s,8*1024*1024)&&Array.isArray(s.parts)&&s.parts.length===parts,'invalid source record');
 const chunks=await Promise.all(s.parts.map(async(p,i)=>{
  const name=folder+id+'.png.part-0'+i;
  check(p?.path===name&&integrity(p,3*1024*1024),'invalid source part');const bytes=await read(name,3*1024*1024);check(bytes.length===p.bytes&&hash(bytes)===p.sha256,'SHA-256 or length mismatch '+name);return bytes;
 }));
 const source=Buffer.concat(chunks);check(source.length===s.bytes&&hash(source)===s.sha256,'SHA-256 mismatch reassembled source');
 const sd=imageDimensions(source);check(sd.mime==='image/png'&&sd.width===2048&&sd.height===1152,'invalid source image');
 if(output===null){check(m.runtime===null,'authoring-only reference must not publish runtime artwork');return null;}
 await verifyPlate(read,m);
 const r=m.runtime;check(r?.path==='public/'+output&&r.width===2048&&r.height===1152&&integrity(r,512*1024)&&m.sharedWordmark==='public/assets/ui/project-z-wordmark.webp','invalid approved runtime record');
 const bytes=await read(r.path,512*1024);check(bytes.length===r.bytes&&hash(bytes)===r.sha256,'runtime SHA-256 or length mismatch');const d=imageDimensions(bytes);check(d.mime==='image/webp'&&d.width===2048&&d.height===1152,'invalid runtime image');return {output,bytes};
}
export const approvedLoadingArtwork=read=>approvedScreenArtwork(read,initial);
export const approvedNativeLoadingArtwork=read=>approvedScreenArtwork(read,native);
export async function approvedCinematicArtwork(read){const result=[];for(const spec of cinematic){const asset=await approvedScreenArtwork(read,spec);if(asset)result.push(asset);}return result;}
