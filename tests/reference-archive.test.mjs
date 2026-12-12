import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {imageDimensions} from '../game/src/assets/native/native-security.mjs';

for(const [folder,id] of [['title-screen',1],['main-menu',2],['loading/initial',4],['loading/native-assets',5],['loading/world-streaming',6],['loading/continue',7]]){
 test('r2 source integrity · '+folder,async()=>{
  const dir='authoring/ui/'+folder+'/r2/';
  const meta=JSON.parse(await readFile(dir+'reference.json'));
  assert.equal(meta.id,'PZ-UI-00'+id);
  assert.match(meta.filename,/^[a-zA-Z ]+\.png$/);
  const bytes=await readFile(dir+meta.filename);
  assert.equal(meta.bytes,bytes.length);
  assert.equal(meta.sha256,createHash('sha256').update(bytes).digest('hex'));
  const {width,height,mime}=imageDimensions(bytes);
  assert.deepEqual([width,height,mime],[1672,941,'image/png']);
  assert.deepEqual([width,height],[meta.width,meta.height]);
 });
}
import {verifyPlate} from '../tools/build/plate-source.mjs';
test('a valid reference cannot stand in for a native capture or tampered camera record',async()=>{
 const m=JSON.parse(await readFile('game/data/assets/public-ui.json'));
 for(const target of ['authoring/ui/title-screen/r2/title.png','authoring/ui/captures/title.png','authoring/ui/captures/title.json']){
  await assert.rejects(verifyPlate(async file=>{
   const bytes=await readFile(file);
   if(file===target)bytes[bytes.length-1]^=1;
   return bytes;
  },m));
 }
});
