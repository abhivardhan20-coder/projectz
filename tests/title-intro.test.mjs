import test from 'node:test';
import assert from 'node:assert/strict';
import {createTitleIntro} from '../game/src/host/title-intro.mjs';
// Deterministic DOM lifecycle double; real image rendering is checked by
// the existing hosted presentation gate, not inferred from this double.
function fixture({loaded=true,failed=false,systemReduced=false,storedReduced=false}={}){
 const doc=new EventTarget(),nodes=new Map(),scheduled=new Map();let n=0;
 function node(id){const el=new EventTarget(),classes=new Set();Object.assign(el,{id,hidden:false,inert:false,disabled:false,dataset:{},classList:{add:v=>classes.add(v),contains:v=>classes.has(v)},contains(x){return x===this;},focus(){doc.activeElement=this;},remove(){nodes.delete(id);},append(x){this.appended=x;}});nodes.set(id,el);return el;}
 for(const id of ['title-screen','menu','title-art','title-fallback','game-title','status','new','continue','settings'])node(id);
 const title=nodes.get('title-screen'),menu=nodes.get('menu'),art=nodes.get('title-art'),fallback=nodes.get('title-fallback');
 title.dataset.art='pending';Object.assign(art,{complete:loaded||failed,naturalWidth:loaded?2048:0,naturalHeight:loaded?1152:0});fallback.hidden=true;
 nodes.get('status').parentElement=node('startup-state');doc.getElementById=id=>nodes.get(id);doc.createElement=()=>node('reload');
 const win={AbortController,localStorage:{getItem:()=>JSON.stringify({reducedMotion:storedReduced})},matchMedia:()=>({matches:systemReduced}),setTimeout(fn){const id=++n;scheduled.set(id,fn);return id;},clearTimeout:id=>scheduled.delete(id),location:{reload(){}}};
 const intro=createTitleIntro(doc,win);
 const key=(code='Enter',repeat=false)=>{const e=new Event('keydown',{cancelable:true});Object.assign(e,{code,repeat});doc.dispatchEvent(e);return e;};
 const transition=()=>{const e=new Event('transitionend');Object.defineProperty(e,'propertyName',{value:'opacity'});title.dispatchEvent(e);};
 return {doc,nodes,title,menu,art,fallback,intro,scheduled,key,transition};
}
test('loaded image stays until menu ready; transition releases menu and listeners',()=>{
 const x=fixture();assert.equal(x.title.dataset.art,'ready');assert.equal(x.menu.inert,true);assert.equal(x.fallback.hidden,true);
 x.intro.ready();assert.equal(x.title.classList.contains('leaving'),true);assert.equal(x.menu.inert,false);assert.equal(x.scheduled.size,1);
 x.transition();assert.equal(x.nodes.has('title-screen'),false);assert.equal(x.menu.inert,false);assert.equal(x.scheduled.size,0);assert.equal(x.key().defaultPrevented,false);
 x.intro.ready();assert.equal(x.scheduled.size,0);
});
test('skip input is consumed before readiness and can only reveal the ready menu',()=>{
 const x=fixture();assert.equal(x.key().defaultPrevented,true);assert.equal(x.menu.inert,true);assert.equal(x.nodes.has('title-screen'),true);
 x.intro.ready();assert.equal(x.key('Enter',true).defaultPrevented,true);assert.equal(x.menu.inert,false);assert.equal(x.nodes.has('title-screen'),true);
 assert.equal(x.key('Space').defaultPrevented,true);assert.equal(x.menu.inert,false);assert.equal(x.doc.activeElement,x.nodes.get('game-title'));assert.equal(x.scheduled.size,0);
});
test('pointer skip cannot activate the underlying menu',()=>{
 const x=fixture();const click=()=>{const e=new Event('click',{cancelable:true});x.title.dispatchEvent(e);return e;};
 assert.equal(click().defaultPrevented,true);assert.equal(x.menu.inert,true);x.intro.ready();assert.equal(click().defaultPrevented,true);assert.equal(x.menu.inert,false);
});
test('reduced motion and an unfinished image never delay a ready menu',()=>{
 for(const opts of [{systemReduced:true},{storedReduced:true},{loaded:false}]){const x=fixture(opts);x.intro.ready();assert.equal(x.menu.inert,false);assert.equal(x.scheduled.size,0);assert.equal(x.nodes.has('title-screen'),false);}
});
test('artwork failure shows fallback and can complete normally; timeout releases canceled transition',()=>{
 const x=fixture({loaded:false,failed:true});assert.equal(x.title.dataset.art,'failed');assert.equal(x.fallback.hidden,false);assert.equal(x.art.hidden,true);
 x.intro.ready();[...x.scheduled.values()][0]();assert.equal(x.menu.inert,false);assert.equal(x.nodes.has('title-screen'),false);assert.equal(x.scheduled.size,0);
});
test('failed game graph releases title and presents safe reload without enabling session buttons',()=>{
 const x=fixture();x.doc.dispatchEvent(new Event('DOMContentLoaded'));assert.equal(x.menu.inert,false);assert.equal(x.nodes.has('title-screen'),false);
 for(const id of ['new','continue','settings'])assert.equal(x.nodes.get(id).disabled,true);
 assert.match(x.nodes.get('status').textContent,/existing saves are unchanged/);assert.equal(x.nodes.get('reload').textContent,'Reload game');assert.equal(x.scheduled.size,0);
});
test('late intro cleanup cannot release the loading or settings focus trap',()=>{
 const x=fixture();x.intro.ready();assert.equal(x.menu.inert,false);
 x.menu.inert=true;x.transition();assert.equal(x.menu.inert,true);
});

test('a real menu action retires only a ready title and cannot steal newer focus or unlock a panel',()=>{
 const x=fixture();
 assert.equal(x.intro.dismiss(),false);assert.equal(x.menu.inert,true);assert.equal(x.nodes.has('title-screen'),true);
 x.intro.ready();assert.equal(x.title.classList.contains('leaving'),true);
 const target=x.nodes.get('settings');target.focus();x.menu.inert=true;
 assert.equal(x.intro.dismiss(),true);assert.equal(x.nodes.has('title-screen'),false);
 assert.equal(x.menu.inert,true);assert.equal(x.doc.activeElement,target);assert.equal(x.scheduled.size,0);
 assert.equal(x.intro.dismiss(),false);x.transition();assert.equal(x.doc.activeElement,target);
 assert.equal(x.key().defaultPrevented,false);
});
