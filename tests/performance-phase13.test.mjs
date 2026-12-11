import test from 'node:test';
import assert from 'node:assert/strict';
import {createRenderBudget,framebufferPlan} from '../game/src/host/render-budget.mjs';

test('all current quality and viewport plans retain one native full HD framebuffer',()=>{
 for(const quality of ['low','auto','high'])for(const [w,h] of [[800,560],[1920,1080],[3440,1440]]){
  const p=framebufferPlan(w,h,quality);assert.deepEqual([p.width,p.height,p.ratio],[1920,1080,1]);
 }
});

test('a budget cannot accept a smaller primary allocation or retain a caller-mutated plan',()=>{
 const budget=createRenderBudget(),native=framebufferPlan(1280,720);
 assert.throws(()=>budget.setPlan({...native,width:1280,height:720}),/Invalid native/);
 assert.throws(()=>budget.setPlan({...native,ratio:.5}),/Invalid native/);
 budget.setPlan(native);native.width=1;assert.equal(budget.stats().width,1920);
});

test('market detail fails closed on invalid distance without changing nearby geometry tier',async()=>{
 const {marketProductBudget}=await import('../game/src/world/site-view.mjs');
 for(const x of [NaN,Infinity,-1])assert.deepEqual(marketProductBudget(x,true,'high'),{visible:false,lod:2});
 assert.deepEqual(marketProductBudget(5,true,'high'),{visible:true,lod:0});
 assert.deepEqual(marketProductBudget(17,false,'high'),{visible:false,lod:2});
});

test('public daylight samples stay independent while the internal renderer may reuse scratch storage',async()=>{
 const {daylightAt}=await import('../game/src/host/world-lighting.mjs');
 const noon=daylightAt(12),copy=noon.sunDirection.toArray(),night=daylightAt(0);
 assert.notEqual(noon.sunDirection,night.sunDirection);
 assert.deepEqual(noon.sunDirection.toArray(),copy);
 assert.ok(noon.direct>night.direct);
});
