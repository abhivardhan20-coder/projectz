import test from 'node:test';
import assert from 'node:assert/strict';
import {selectGameRenderer,contextProfiles,watchWebGLRecovery,createGraphicsRecoveryPolicy} from '../game/src/host/renderer-startup.mjs';
function fixture({deny=false,lowMemory=false,forceCompatibility=false,firstFails=false}={}){
 const requests=[],canvases=[];let compatibilityCalls=0;const gl={isContextLost:()=>false};
 const options={lowMemory,forceCompatibility,createCanvas(){const i=canvases.length,c={width:3840,height:2160,getContext(type,attrs){requests.push({type,attrs,width:this.width,height:this.height});return deny||firstFails&&i===0?null:gl;}};canvases.push(c);return c;},makeWebGL:({context})=>({context}),makeCompatibility:c=>{compatibilityCalls++;return {canvas:c};}};
 return {requests,canvases,options,get compatibilityCalls(){return compatibilityCalls;}};
}
test('exhausted WebGL2 attempts fail closed, without ever allocating a compatibility canvas',()=>{
 for(const lowMemory of [false,true]){const f=fixture({deny:true,lowMemory});const count=lowMemory?contextProfiles.filter(p=>!p.antialias).length:contextProfiles.length;assert.throws(()=>selectGameRenderer({},f.options),e=>/3D graphics unavailable/.test(e.message)&&e.attempts.length===count);assert.equal(f.compatibilityCalls,0);assert.equal(f.canvases.length,count);assert.equal(f.requests.length,count);assert.ok(f.requests.every(c=>c.type==='webgl2'&&c.width===1&&c.height===1));}
});
test('successful profile retry remains in WebGL2 and uses the same GPU safety profiles',()=>{
 const f=fixture({firstFails:true}),r=selectGameRenderer({},f.options);assert.equal(r.mode,'webgl2');assert.equal(r.attempts.length,1);assert.equal(r.canvas,f.canvases[1]);assert.equal(f.compatibilityCalls,0);assert.equal(f.requests[0].attrs.antialias,true);assert.equal(f.requests[1].attrs.antialias,false);
});
test('legacy explicit compatibility options cannot select 2D',()=>{const f=fixture({forceCompatibility:true,deny:true});assert.throws(()=>selectGameRenderer({},f.options),/3D graphics unavailable/);assert.equal(f.compatibilityCalls,0);assert.ok(f.requests.length>0&&f.requests.every(r=>r.type==='webgl2'));const good=fixture({forceCompatibility:true});assert.equal(selectGameRenderer({},good.options).mode,'webgl2');assert.equal(good.compatibilityCalls,0);});
test('current canvas permits native restoration and dispatches both events in order',()=>{
 const canvas=new EventTarget(),events=[];watchWebGLRecovery(canvas,{isCurrent:()=>true,onLost:()=>events.push('lost'),onRestored:()=>events.push('restored')});const loss=new Event('webglcontextlost',{cancelable:true});assert.equal(canvas.dispatchEvent(loss),false);assert.equal(loss.defaultPrevented,true);canvas.dispatchEvent(new Event('webglcontextrestored'));assert.deepEqual(events,['lost','restored']);
});
test('retired canvas cannot suspend or restore a newer renderer',()=>{
 let current=true;const canvas=new EventTarget(),events=[];watchWebGLRecovery(canvas,{isCurrent:()=>current,onLost:()=>events.push('lost'),onRestored:()=>events.push('restored')});canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));current=false;canvas.dispatchEvent(new Event('webglcontextrestored'));const loss=new Event('webglcontextlost',{cancelable:true});canvas.dispatchEvent(loss);assert.equal(loss.defaultPrevented,false);assert.deepEqual(events,['lost']);
});

test('retiring a renderer removes both host recovery listeners, idempotently',()=>{
 const canvas=new EventTarget(),events=[];
 const remove=watchWebGLRecovery(canvas,{isCurrent:()=>true,onLost:()=>events.push('lost'),onRestored:()=>events.push('restored')});
 for(let i=0;i<2;i++){canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));canvas.dispatchEvent(new Event('webglcontextrestored'));}
 remove();remove();
 const loss=new Event('webglcontextlost',{cancelable:true});canvas.dispatchEvent(loss);canvas.dispatchEvent(new Event('webglcontextrestored'));
 assert.equal(loss.defaultPrevented,false);assert.deepEqual(events,['lost','restored','lost','restored']);
});

test('live framebuffer faults repair without a browser restore event and only once per incident',()=>{
 let t=0;const p=createGraphicsRecoveryPolicy({now:()=>t});
 assert.equal(p.begin('framebuffer',false),true);assert.equal(p.begin('duplicate',false),false);
 assert.equal(p.take({lost:false,blocked:true}),null);assert.equal(p.take({lost:false}),'repair');
 assert.equal(p.take({lost:false}),'replace');assert.equal(p.take({lost:false}),null);assert.equal(p.exhausted(false),true);
 p.complete('replace');assert.deepEqual(p.stats(),{incidents:1,repairs:1,replacements:1,last:{kind:'framebuffer',outcome:'replace'}});
 p.begin('context-lost',true);t=15000;assert.equal(p.take({lost:true}),null);assert.equal(p.exhausted(true),false);assert.equal(p.cooldownRemaining(),45000);
 t=60000;assert.equal(p.take({lost:true}),'replace');p.clear();assert.equal(p.take({lost:false}),null);
});
test('real loss gives native restoration priority and otherwise uses one bounded fresh context',()=>{
 let t=100;const p=createGraphicsRecoveryPolicy({now:()=>t});
 p.begin('context-lost',true);t=15099;assert.equal(p.waiting(true),true);assert.equal(p.take({lost:true}),null);
 assert.equal(p.take({lost:false}),'repair');assert.equal(p.wasLost,true);p.complete('repair');
 p.begin('context-lost',true);t+=15000;assert.equal(p.waiting(true),false);assert.equal(p.take({lost:true}),'replace');
 assert.equal(p.take({lost:true}),null);assert.equal(p.exhausted(true),true);p.complete('replace');
 p.begin('framebuffer',false);assert.equal(p.take({lost:false}),'repair');
 assert.equal(p.take({lost:false}),null);assert.equal(p.exhausted(false),false);assert.ok(p.cooldownRemaining()>0);
});
test('a repair which subsequently loses the context can still accept a native restore',()=>{
 let t=0;const p=createGraphicsRecoveryPolicy({now:()=>t});p.begin('framebuffer');assert.equal(p.take({lost:false}),'repair');
 t=10;assert.equal(p.take({lost:true}),null);assert.equal(p.wasLost,true);
 t=20;assert.equal(p.take({lost:false}),'repair');p.complete('repair');assert.equal(p.stats().repairs,2);
});

test('recovery records real causes and profile failures instead of a generic waiting message',()=>{
 const p=createGraphicsRecoveryPolicy({now:()=>0});p.begin('framebuffer',false,'Drawing buffer undersized');
 const error=Error('No native framebuffer');error.attempts=[{profile:'low-power',message:'Allocation denied'}];p.recordFailure('replace',error);
 assert.match(p.failureMessage(),/No native framebuffer.*Allocation denied/);
 assert.equal(p.stats().last.reason,'Drawing buffer undersized');
 const snapshot=p.stats();snapshot.last.failure.message='mutated';assert.equal(p.stats().last.failure.message,'No native framebuffer');
 p.complete('repair');assert.equal(p.stats().last.outcome,'repair');assert.equal(p.stats().last.failure.action,'replace');
});
