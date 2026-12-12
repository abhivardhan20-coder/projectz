import {verifyPlate} from './plate-source.mjs';
import {createHash} from 'node:crypto';
import {imageDimensions} from '../../game/src/assets/native/native-security.mjs';
export const menuManifest='game/data/assets/public-menu-ui.json';
const source='authoring/ui/main-menu/main menu.png';
const sourceParts=['authoring/ui/main-menu/main-menu.png.part-00','authoring/ui/main-menu/main-menu.png.part-01'];
const slots=Object.freeze({background:{path:'public/assets/ui/main-menu-background.webp',width:2048,height:1152,limit:512*1024},wordmark:{path:'public/assets/ui/project-z-wordmark.webp',width:1064,height:280,limit:128*1024}});
const check=(ok,message)=>{if(!ok)throw Error('Menu artwork: '+message);};
export async function approvedMenuArtwork(read){
 const m=JSON.parse(await read(menuManifest,8192));
 check(m.schema===1&&m.id==='PZ-UI-002'&&m.rights==='owner-authorized-ui-publication'&&typeof m.authorization==='string'&&m.authorization.length>0,'publication authorization');
 const verify=async(entry,expected,mime)=>{
  check(entry?.path===expected.path&&entry.width===expected.width&&entry.height===expected.height,'invalid approved paths or dimensions');
  check(Number.isSafeInteger(entry.bytes)&&entry.bytes>0&&entry.bytes<=expected.limit&&/^[0-9a-f]{64}$/.test(entry.sha256??''),'invalid integrity record');
  const bytes=await read(entry.path,expected.limit);check(bytes.length===entry.bytes&&createHash('sha256').update(bytes).digest('hex')===entry.sha256,'SHA-256 or byte length mismatch '+entry.path);
  const d=imageDimensions(bytes);check(d.mime===mime&&d.width===expected.width&&d.height===expected.height,'invalid image format or dimensions');return bytes;
 };
 await verifyPlate(read,m);
 const src=m.source;
 check(src?.path===source&&src.width===2048&&src.height===1152&&src.storage==='exact-byte-split-v1'&&Array.isArray(src.parts)&&src.parts.length===sourceParts.length,'invalid approved paths or dimensions');
 check(Number.isSafeInteger(src.bytes)&&src.bytes>0&&src.bytes<=8*1024*1024&&/^[a-f0-9]{64}$/.test(src.sha256??''),'invalid source integrity record');
 const chunks=await Promise.all(sourceParts.map(async(name,i)=>{
  const part=src.parts[i];check(part?.path===name&&Number.isSafeInteger(part.bytes)&&part.bytes>0&&part.bytes<=3*1024*1024&&/^[a-f0-9]{64}$/.test(part.sha256??''),'invalid approved source part');
  const bytes=await read(name,3*1024*1024);check(bytes.length===part.bytes&&createHash('sha256').update(bytes).digest('hex')===part.sha256,'SHA-256 or byte length mismatch '+name);return bytes;
 }));
 const original=Buffer.concat(chunks);check(original.length===src.bytes&&createHash('sha256').update(original).digest('hex')===src.sha256,'SHA-256 mismatch reassembled original');
 const d=imageDimensions(original);check(d.mime==='image/png'&&d.width===2048&&d.height===1152,'invalid source image format or dimensions');
 check(Object.keys(m.runtime??{}).sort().join(',')==='background,wordmark','invalid runtime slots');
 return Promise.all(Object.entries(slots).map(async([key,spec])=>({output:spec.path.slice(7),bytes:await verify(m.runtime[key],spec,'image/webp')})));
}
