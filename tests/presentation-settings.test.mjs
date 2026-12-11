import test from 'node:test';import assert from 'node:assert/strict';
import {normalizePreferences,readPreferences,persistPreferences,bindMovement,movementCode,movementDefaults,preferenceKey} from '../game/src/host/presentation-settings.mjs';
import {createCameraPresentation} from '../game/src/host/smooth-presentation.mjs';
test('invalid preferences fall back to safe controls, clamp sensitivity and respect system motion preference',()=>{
 const p=normalizePreferences({quality:'ultra',sensitivity:8,bindings:{KeyW:'KeyE',KeyS:'KeyS',KeyA:'KeyA',KeyD:'KeyD'}},true);
 assert.equal(p.quality,'auto');assert.equal(p.sensitivity,2);assert.equal(p.reducedMotion,true);assert.deepEqual(p.bindings,movementDefaults);
 assert.equal(normalizePreferences({sensitivity:NaN,reducedMotion:false},true).reducedMotion,false);
 assert.equal(normalizePreferences({sensitivity:NaN}).sensitivity,1);
});
test('rebindings reject duplicates and fixed interaction keys, and disable the replaced physical key',()=>{
 const p=normalizePreferences();assert.equal(bindMovement(p,'KeyW','KeyE'),null);assert.equal(bindMovement(p,'KeyW','KeyS'),null);
 const next=bindMovement(p,'KeyW','KeyZ');assert.equal(movementCode('KeyZ',next.bindings),'KeyW');assert.equal(movementCode('KeyW',next.bindings),null);
 assert.equal(movementCode('ArrowUp',next.bindings),'ArrowUp');assert.equal(movementCode('KeyE',next.bindings),'KeyE');assert.equal(p.bindings.KeyW,'KeyW');
});
test('preferences survive roundtrip without touching saves or failing with disabled storage',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},p=bindMovement(normalizePreferences({quality:'low',sensitivity:1.5,reducedMotion:true}),'KeyA','KeyX');
 assert.equal(persistPreferences(storage,p),true);assert.deepEqual(readPreferences(storage),p);assert.deepEqual([...map.keys()],[preferenceKey]);
 const denied={getItem(){throw Error('denied');},setItem(){throw Error('quota');}};assert.equal(persistPreferences(denied,p),false);assert.deepEqual(readPreferences(denied,true),normalizePreferences(null,true));
});
test('reduced motion disables vertical camera damping without changing authoritative position',()=>{
 const c=createCameraPresentation(),p=[0,1,0],next=[0,1.2,0];c.reset(p);c.beforeStep(p);
 assert.ok(Math.abs(c.sample(next,1.62,1,1/60,true)[1]-2.82)<1e-9);assert.deepEqual(next,[0,1.2,0]);
});
