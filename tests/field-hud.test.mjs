import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldLocation,createFieldLocation,createVitals} from '../game/src/host/presentation-ui.mjs';
import {sites,districts,scale} from '../game/src/world/layout.mjs';
class Element{
 constructor(doc){this.ownerDocument=doc;this.children=[];this.dataset={};this.style={};this.attrs={};this.writes=0;this.value='';}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.children=children;}
 setAttribute(k,v){this.attrs[k]=v;}
 set textContent(value){this.writes++;this.value=String(value);}
 get textContent(){return this.value;}
}
const doc={createElement(){return new Element(doc);}};
const full={health:100,hunger:100,thirst:100,stamina:100,fatigue:0,bleeding:0};
test('field location follows every canonical parcel and district; road is not a fictional town centre',()=>{
 for(const s of sites)assert.deepEqual(fieldLocation([s.center[0]*scale,0,s.center[1]*scale]),{id:s.id,name:districts.find(d=>d.id===s.district).name});
 assert.deepEqual(fieldLocation([2,0,150]),{id:'H',name:'Woodland'});assert.deepEqual(fieldLocation([272,0,150]),{id:'I',name:'Estuary'});assert.deepEqual(fieldLocation([154,0,125]),{id:'',name:'Hillview'});assert.deepEqual(fieldLocation([NaN,0,1]),{id:'',name:'Hillview'});
});
test('location and time nodes are reused and unchanged values do not mutate the DOM',()=>{
 const root=new Element(doc),update=createFieldLocation(root),nodes=[...root.children];update([64,5,75],8*3600+4*60);assert.deepEqual(nodes.map(n=>n.textContent),['A01 / ','Residential','08:04']);const writes=nodes.map(n=>n.writes);update([65,5,75],8*3600+4*60+4);assert.deepEqual(nodes.map(n=>n.writes),writes);update([92,5,216],43200);assert.deepEqual(nodes.map(n=>n.textContent),['D01 / ','Supermarket','12:00']);assert.deepEqual(root.children,nodes);
});
test('all six vital values are real, zero bleeding is safe and reversed fatigue/bleeding warnings remain correct',()=>{
 const previous=globalThis.document;globalThis.document=doc;
 try{const root=new Element(doc),update=createVitals(root),rows=root.children.slice(0,6),notes=root.children[6];update(full,'Saved to IndexedDB');assert.deepEqual(rows.map(r=>r.children[1].textContent),['100','100','100','100','000','000']);assert.ok(rows.every(r=>r.dataset.alert==='false'));assert.equal(notes.textContent,'Saved to IndexedDB');const writes=rows.map(r=>r.children[1].writes);update(full,'Saved to IndexedDB');assert.deepEqual(rows.map(r=>r.children[1].writes),writes);update({health:25,hunger:25,thirst:25,stamina:25,fatigue:75,bleeding:1},'Swimming');assert.ok(rows.every(r=>r.dataset.alert==='true'));assert.deepEqual(rows.map(r=>r.children[1].textContent),['025','025','025','025','075','001']);assert.equal(notes.textContent,'Swimming');update(full,'');assert.ok(rows.every(r=>r.dataset.alert==='false'));assert.equal(notes.textContent,'');}
 finally{globalThis.document=previous;}
});

test('the exact gameplay HUD reference is authoring-only and its split bytes match provenance',async()=>{
 const {readFile}=await import('node:fs/promises'),{createHash}=await import('node:crypto');
 const root=new URL('../',import.meta.url),folder='authoring/ui/gameplay-hud/';
 const record=JSON.parse(await readFile(new URL(folder+'provenance.json',root),'utf8'));const hash=b=>createHash('sha256').update(b).digest('hex');
 assert.equal(record.id,'PZ-UI-008');assert.equal(record.runtime,null);assert.equal(record.source.storage,'exact-byte-split-v1');assert.equal(record.source.parts.length,3);assert.equal(record.source.bytes,3870454);assert.equal(record.source.sha256,'f0fc195710b752381d7d789816050f8dbe55718e266f28547e4cd0be20bc60ee');
 const parts=await Promise.all(record.source.parts.map(async(p,i)=>{assert.equal(p.path,folder+'PZ-UI-008.png.part-0'+i);const b=await readFile(new URL(p.path,root));assert.equal(b.length,p.bytes);assert.equal(hash(b),p.sha256);return b;}));
 assert.equal(hash(Buffer.concat(parts)),record.source.sha256);
});
