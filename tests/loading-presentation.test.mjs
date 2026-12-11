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
 const names=['session-loading','menu','status','loading-progress','session-loading-heading','session-loading-art','session-loading-wordmark','session-loading-brand-fallback','session-loading-progress-slot','session-loading-status-slot','home'];
 const nodes=Object.fromEntries(names.map(id=>[id,new Element(id)])),doc=new EventTarget();doc.getElementById=id=>nodes[id];
 const art=nodes['session-loading-art'],brand=nodes['session-loading-wordmark'];Object.assign(art,{naturalWidth:2048,naturalHeight:1152});Object.assign(brand,{naturalWidth:500,naturalHeight:182});nodes.home.append(nodes.status,nodes['loading-progress']);nodes['session-loading'].hidden=true;nodes['loading-progress'].hidden=true;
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
