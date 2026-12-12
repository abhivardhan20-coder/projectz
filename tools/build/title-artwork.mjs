import {verifyPlate} from './plate-source.mjs';
import {createHash} from 'node:crypto';
import {imageDimensions} from '../../game/src/assets/native/native-security.mjs';
export const titleManifest='game/data/assets/public-ui.json';
export const titleSource='authoring/ui/title-screen/title.png';
export const titleOutput='assets/ui/project-z-title.webp';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const check=(condition,message)=>{if(!condition)throw Error('Title artwork: '+message);};
// A single explicit UI asset. No generic directory copy, private metadata,
// source image, or user-controlled manifest path enters the public build.
export async function approvedTitleArtwork(read){
 const manifest=JSON.parse(await read(titleManifest,8192));
 check(manifest.schema===1&&manifest.id==='PZ-UI-001'&&manifest.rights==='owner-authorized-ui-publication'&&typeof manifest.authorization==='string'&&manifest.authorization.length>0,'publication authorization');
 check(manifest.width===2048&&manifest.height===1152&&manifest.source?.path===titleSource&&manifest.runtime?.path==='public/'+titleOutput,'invalid approved paths or dimensions');
 const verify=async(entry,limit,mime)=>{
  check(Number.isSafeInteger(entry.bytes)&&entry.bytes>0&&entry.bytes<=limit&&/^[a-f0-9]{64}$/.test(entry.sha256??''),'invalid integrity record');
  const bytes=await read(entry.path,limit);
  check(bytes.length===entry.bytes&&hash(bytes)===entry.sha256,'SHA-256 or byte length mismatch '+entry.path);
  const dimensions=imageDimensions(bytes);
  check(dimensions.mime===mime&&dimensions.width===2048&&dimensions.height===1152,'invalid image format or dimensions');
  return bytes;
 };
 await verifyPlate(read,manifest);
 await verify(manifest.source,4*1024*1024,'image/png');
 return {output:titleOutput,bytes:await verify(manifest.runtime,512*1024,'image/webp')};
}
