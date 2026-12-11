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

test('cached patrol axes match every authored anchor and a movable noncanonical fixture',async()=>{
 const {infectedSites,patrolTarget}=await import('../game/src/gameplay/infected-state.mjs');
 const {roads,scale}=await import('../game/src/world/layout.mjs');
 const {heightAt}=await import('../game/src/world/civil-mesh.mjs');
 function old(s,phase){
  const r=roads.map(v=>{const [x,z]=v.from.map(q=>q*scale),[X,Z]=v.to.map(q=>q*scale),l=Math.hypot(X-x,Z-z),ux=(X-x)/l,uz=(Z-z)/l,t=Math.max(0,Math.min(l,(s.x-x)*ux+(s.z-z)*uz));return{x,z,l,ux,uz,t,d:Math.hypot(s.x-x-t*ux,s.z-z-t*uz)}}).sort((a,b)=>a.d-b.d)[0];
  const along=Math.max(1,Math.min(r.l-1,r.t+Math.sin(phase*.19+s.variant*.7)*6)),side=Math.cos(phase*.23+s.variant)*.65;
  const x=r.x+along*r.ux-side*r.uz,z=r.z+along*r.uz+side*r.ux;
  return [x,heightAt(x,z),z];
 }
 for(const site of [...infectedSites,{x:62,z:35,variant:2}])for(let t=0;t<24;t++)assert.deepEqual(patrolTarget(site,t*.37),old(site,t*.37));
});

test('bounded timing ring preserves exact rolling quantiles on native output',()=>{
 const b=createRenderBudget(1,'low'),ref=[];b.sample(0);let now=0;
 for(let i=1;i<=360;i++){const dt=9+(i*171%67);now+=dt;b.sample(now);ref.push(dt);if(ref.length>120)ref.shift();}
 ref.sort((a,b)=>a-b);const stats=b.stats();
 assert.equal(stats.p95FrameMs,ref[Math.ceil(ref.length*.95)-1]);assert.equal(stats.p99FrameMs,ref[Math.ceil(ref.length*.99)-1]);
 assert.deepEqual([stats.width,stats.height,stats.ratio],[1920,1080,1]);
});
