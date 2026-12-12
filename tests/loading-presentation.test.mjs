import test from 'node:test';
import assert from 'node:assert/strict';
import {createLoadingPresentation,yieldLoadingPaint,submitInitialFrame} from '../game/src/host/loading-presentation.mjs';
class Element extends EventTarget{
 constructor(id){super();this.id=id;this.children=[];this.attrs=new Map();this.hidden=false;this.inert=false;this.textContent='';this.classList={remove(){}};}
 append(...items){for(const node of items){if(node.parentElement)node.parentElement.children=node.parentElement.children.filter(n=>n!==node);node.parentElement=this;this.children.push(node);}}
 setAttribute(k,v){this.attrs.set(k,String(v));}
 getAttribute(k){return this.attrs.get(k)??null;}
 removeAttribute(k){this.attrs.delete(k);}
 set value(v){this.setAttribute('value',v);}
 set max(v){this.setAttribute('max',v);}
 focus(){this.focused=true;}
}
function fixture(){
 const names=['session-loading','menu','status','loading-progress','session-loading-heading','session-loading-art','session-loading-native-art','session-loading-info','session-loading-wordmark','session-loading-brand-fallback','session-loading-progress-slot','session-loading-status-slot','home'];
 const nodes=Object.fromEntries(names.map(id=>[id,new Element(id)])),doc=new EventTarget();doc.getElementById=id=>nodes[id];
 const art=nodes['session-loading-art'],brand=nodes['session-loading-wordmark'];Object.assign(art,{naturalWidth:2048,naturalHeight:1152});Object.assign(brand,{naturalWidth:1064,naturalHeight:280});nodes['session-loading-info'].append(nodes['session-loading-heading'],nodes['session-loading-progress-slot'],nodes['session-loading-status-slot']);nodes.home.append(nodes.status,nodes['loading-progress']);nodes['session-loading'].hidden=true;nodes['loading-progress'].hidden=true;
 return {nodes,doc,ui:createLoadingPresentation(doc)};
}
test('loading uses the original semantic status and indeterminate progress; restores them exactly once',()=>{
 const {nodes:n,ui}=fixture();assert.equal(n['session-loading-art'].getAttribute('src'),null);ui.prepare();assert.equal(n['session-loading-art'].getAttribute('src'),'assets/ui/loading-initial.webp');assert.equal(ui.begin(1),true);assert.equal(ui.active,1);assert.equal(n.menu.inert,true);assert.equal(n['session-loading'].hidden,false);assert.equal(n['session-loading'].focused,true);assert.equal(n.status.parentElement,n['session-loading-status-slot']);assert.equal(n['loading-progress'].parentElement,n['session-loading-progress-slot']);assert.equal(n['loading-progress'].getAttribute('value'),null);assert.equal(n.status.textContent,'Initializing native renderer…');
 assert.equal(ui.begin(2),false);assert.equal(ui.stage(2,'stale'),false);assert.equal(ui.finish(2),false);assert.equal(ui.stage(1,'Entering Hillview…'),true);assert.equal(ui.finish(1),true);assert.equal(ui.finish(1),false);assert.equal(n.menu.inert,false);assert.equal(n['session-loading'].hidden,true);assert.equal(n['loading-progress'].hidden,true);assert.deepEqual(n.home.children,[n.status,n['loading-progress']]);assert.equal(n.status.textContent,'Entering Hillview…');
});
test('future scoped measured stages do not invent a global percentage and reject invalid values',()=>{
 const {nodes:n,ui}=fixture();ui.begin(1);assert.throws(()=>ui.stage(1,'invalid',{completed:5,total:2,label:'Assets'}),/Invalid scoped/);assert.equal(n['loading-progress'].getAttribute('value'),null);ui.stage(1,'Loading required resources',{completed:2,total:5,label:'Required resources'});assert.equal(n['loading-progress'].getAttribute('value'),'2');assert.equal(n['loading-progress'].getAttribute('max'),'5');assert.equal(n['loading-progress'].getAttribute('aria-label'),'Required resources');ui.stage(1,'Entering Hillview…');assert.equal(n['loading-progress'].getAttribute('value'),null);assert.equal(n['loading-progress'].getAttribute('max'),null);ui.finish(1);
});
test('missing artwork and invalid paths do not create a false ready state',()=>{
 const {nodes:n,ui}=fixture();assert.throws(()=>ui.begin(1,{background:'https://external.invalid/test.webp'}),/Invalid loading artwork/);assert.equal(ui.active,null);n['session-loading-art'].naturalWidth=0;n['session-loading-art'].dispatchEvent(new Event('error'));n['session-loading-wordmark'].naturalWidth=0;n['session-loading-wordmark'].dispatchEvent(new Event('error'));assert.equal(n['session-loading-art'].hidden,true);assert.equal(n['session-loading-brand-fallback'].hidden,false);ui.begin(1);assert.equal(n.status.textContent,'Initializing native renderer…');ui.finish(1);
});
test('paint opportunity precedes initial rendering and stale generations never render',async()=>{
 const order=[];await submitInitialFrame({isCurrent:()=>true,paint:async()=>order.push('paint'),render:()=>order.push('render')});assert.deepEqual(order,['paint','render']);await assert.rejects(submitInitialFrame({isCurrent:()=>false,paint:async()=>order.push('stale paint'),render:()=>assert.fail('stale render')}),/superseded/);assert.deepEqual(order,['paint','render','stale paint']);
});
test('initial frame failure and generation changes during submission reject the handoff',async()=>{
 const error=Error('render failed');await assert.rejects(submitInitialFrame({isCurrent:()=>true,paint:async()=>{},render:()=>{throw error;}}),e=>e===error);let current=true;await assert.rejects(submitInitialFrame({isCurrent:()=>current,paint:async()=>{},render:()=>{current=false;}}),/superseded/);
});
test('hidden tabs yield a task rather than waiting indefinitely for a suspended animation frame',async()=>{
 const doc=new EventTarget(),calls=[];doc.hidden=true;await yieldLoadingPaint(doc,async(s,o)=>{calls.push(o?.afterPaint??false);return true;});assert.deepEqual(calls,[false]);doc.hidden=false;await yieldLoadingPaint(doc,async(s,o)=>{calls.push(o?.afterPaint??false);if(o?.afterPaint){doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(s.aborted,true);return false;}return true;});assert.deepEqual(calls,[false,true,false]);
});

test('native asset stage switches the existing heading, status and progress without eager artwork',()=>{
 const {nodes:n,ui}=fixture(),art=n['session-loading-native-art'],info=n['session-loading-info'],status=n['session-loading-status-slot'],progress=n['session-loading-progress-slot'];
 ui.prepare();assert.equal(art.getAttribute('src'),null);assert.equal(ui.begin(1),true);assert.equal(art.getAttribute('src'),null);assert.equal(n['session-loading'].getAttribute('data-screen'),'initial');
 assert.equal(ui.screen(1,'native-assets','Checking native asset registry…'),true);
 assert.equal(n['session-loading-heading'].textContent,'Preparing the World');assert.equal(n['session-loading'].getAttribute('data-screen'),'native-assets');assert.equal(art.getAttribute('src'),'assets/ui/loading-native-assets.webp');assert.deepEqual(info.children,[n['session-loading-heading'],status,progress]);assert.equal(n.status.parentElement,status);assert.equal(n['loading-progress'].parentElement,progress);assert.equal(n['loading-progress'].getAttribute('value'),null);
 ui.stage(1,'Validating native asset metadata…');assert.equal(n['session-loading-heading'].textContent,'Preparing the World');
 ui.screen(1,'initial','Loading native world…');assert.deepEqual(info.children,[n['session-loading-heading'],progress,status]);assert.equal(n['session-loading-heading'].textContent,'Initializing Hillview');ui.finish(1);
});
test('unknown or stale screen changes cannot create a request or change an active generation',()=>{
 const {nodes:n,ui}=fixture(),art=n['session-loading-native-art'];assert.equal(ui.screen(null,'native-assets','stale'),false);ui.begin(9);assert.equal(ui.screen(8,'native-assets','stale'),false);assert.equal(art.getAttribute('src'),null);
 assert.throws(()=>ui.screen(9,'__proto__','Invalid'),/Invalid loading screen/);assert.throws(()=>ui.screen(9,'native-assets','Bad progress',{completed:2,total:1,label:'work'}),/Invalid scoped/);assert.equal(n['session-loading'].getAttribute('data-screen'),'initial');assert.equal(art.getAttribute('src'),null);ui.finish(9);assert.equal(ui.screen(9,'native-assets','Late'),false);assert.equal(art.getAttribute('src'),null);
});
test('native artwork failure leaves the prior approved image and real status available; next generation starts at initial',()=>{
 const {nodes:n,ui}=fixture(),art=n['session-loading-native-art'];ui.begin(1);n['session-loading-art'].dispatchEvent(new Event('load'));ui.screen(1,'native-assets','Checking native asset registry…');art.naturalWidth=0;art.dispatchEvent(new Event('error'));assert.equal(art.hidden,true);assert.equal(n['session-loading-art'].hidden,false);assert.equal(n.status.textContent,'Checking native asset registry…');
 ui.finish(1);ui.begin(2);assert.equal(n['session-loading'].getAttribute('data-screen'),'initial');assert.equal(ui.screen(1,'native-assets','Stale callback'),false);assert.equal(n.status.textContent,'Initializing native renderer…');ui.finish(2);
});

test('measured progress survives stalls and deduplicates counts, failures terminate the generation',async()=>{
 const {doc,nodes}=fixture(),events=[],ui=createLoadingPresentation(doc,e=>events.push(e));
 const record=(completed,id=3)=>ui.stage(id,'Preparing terrain…',{completed,total:3,label:'Cells'},{operation:'cells',phase:'spawn'});
 ui.begin(3);record(1);const at=events.length;
 await new Promise(resolve=>setTimeout(resolve,20));
 record(1);assert.equal(record(0),false);assert.equal(record(2,2),false);assert.equal(events.length,at);
 assert.equal(nodes['loading-progress'].getAttribute('value'),'1');
 assert.throws(()=>ui.settle(3),/Incomplete/);
 ui.settle(3,'failed','Load failed');assert.equal(record(3),false);
 assert.equal(ui.screen(3,'continue','Late'),false);ui.finish(3);
 const last=events.at(-1);assert.equal(last.status,'failed');assert.equal(last.completed,1);
 assert.equal(last.generation,3);assert.equal(last.phase,'spawn');assert.equal(last.operation,'cells');
 assert.ok(events.every(e=>Object.isFrozen(e)&&Number.isFinite(e.timestamp)));
 assert.ok(ui.begin(4));assert.equal(record(3,3),false);assert.equal(ui.latest.total,null);
 ui.settle(4,'skipped');assert.equal(ui.latest.completed,null);
 ui.stage(4,'Waiting…',null,{pending:true});assert.equal(ui.latest.status,'pending');
 ui.finish(4);assert.equal(ui.latest.status,'cancelled');
});
test('Continue preserves the same layer, inert menu and session until a validated frame',async()=>{
 const {doc,nodes:n}=fixture(),events=[],ui=createLoadingPresentation(doc,e=>events.push(e));
 ui.begin(5,{screen:'continue',message:'Reading saved session…'});
 for(const name of ['initial','native-assets','continue','world-streaming']){
  ui.screen(5,name,'Work in '+name);assert.equal(n.menu.inert,true);assert.equal(n['session-loading'].hidden,false);
 }
 let release;const gate=new Promise(r=>release=r);
 const task=submitInitialFrame({isCurrent:()=>ui.current(5),paint:async()=>{},render:()=>gate});
 await Promise.resolve();assert.equal(ui.latest.status,'running');assert.equal(n.menu.inert,true);
 release();await task;ui.settle(5);ui.finish(5);assert.equal(events.at(-1).status,'completed');
 assert.equal(n.menu.inert,false);assert.ok(events.every(e=>e.generation===5));
});
test('Continue reclaims the menu after a preceding panel ends without unmounting',()=>{
 const {ui,nodes:n}=fixture();n.menu.inert=true;ui.begin(7,{screen:'continue'});
 n.menu.inert=false;assert.equal(ui.reclaim(6),false);assert.ok(ui.reclaim(7));
 assert.equal(n.menu.inert,true);assert.equal(n['session-loading'].hidden,false);
 ui.finish(7);assert.equal(n.menu.inert,false);
});
