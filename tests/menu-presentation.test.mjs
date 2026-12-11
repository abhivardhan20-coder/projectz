import test from 'node:test';
import assert from 'node:assert/strict';
import {createMenuSaveProbe,describeMenuSave,installMenuArtwork} from '../game/src/host/menu-presentation.mjs';
test('menu distinguishes valid, recovered, absent and malformed records',()=>{
 assert.deepEqual(describeMenuSave({state:{player:{health:80}},exists:true}),{state:'available',message:''});
 assert.match(describeMenuSave({state:{player:{health:43}},recovered:true}).message,/recovery/);
 assert.equal(describeMenuSave({exists:false,state:null}).state,'empty');
 assert.equal(describeMenuSave({exists:true,state:null}).state,'unavailable');
 for(const state of [{},{player:{}},{player:{health:0}},{player:{health:Infinity}}])assert.equal(describeMenuSave({exists:true,state}).state,'unavailable');
});
test('probe is read-only and reports blocked storage without claiming no save exists',async()=>{
 let read=0;const events=[];const p=createMenuSaveProbe({inspect:async()=>{read++;throw Error('blocked');},apply:v=>events.push(v),isActive:()=>true});
 await p.refresh();assert.equal(read,1);assert.equal(events.length,1);assert.equal(events[0].state,'unavailable');assert.match(events[0].message,/unchanged/);
});
test('stale availability cannot overwrite an actual load result or a live session',async()=>{
 let release,active=true;const events=[];const p=createMenuSaveProbe({inspect:()=>new Promise(r=>release=r),apply:v=>events.push(v),isActive:()=>active});
 const old=p.refresh();p.set({state:'available',message:''});release({exists:false});await old;assert.deepEqual(events,[{state:'available',message:''}]);
 const task=p.refresh();active=false;release({exists:true,state:{}});await task;assert.equal(events.length,1);
});
test('decorative image failures keep controls and readable identity intact',()=>{
 const image=(width,height)=>Object.assign(new EventTarget(),{complete:true,naturalWidth:width,naturalHeight:height,hidden:false});
 const art=image(0,0),word=image(0,0),fallback={hidden:true},control={disabled:false};const nodes={'menu-art':art,'menu-wordmark':word,'menu-brand-fallback':fallback,new:control};
 installMenuArtwork({getElementById:id=>nodes[id]});assert.equal(art.hidden,true);assert.equal(word.hidden,true);assert.equal(fallback.hidden,false);assert.equal(control.disabled,false);
});
