import assert from 'node:assert/strict';
import {infectedSites,ensureInfected,stepInfected} from '../../game/src/gameplay/infected-state.mjs';
import {newGame} from '../../game/src/gameplay/survival-state.mjs';
import {heightAt} from '../../game/src/world/civil-mesh.mjs';
const site=infectedSites[0],y=heightAt(site.x,site.z),cases=[];
for(const [name,blocks] of [['clear',false],['closed',true]]){
 let probes=0;
 const world={stream:{activeBuildings:()=>[],canEnterCell:()=>true},obstructs:p=>{probes++;return blocks&&Math.abs(p[2]-site.z-.55)<.07;}};
 const state=newGame([site.x,y,site.z+1.1]),actor=ensureInfected(state,site);
 Object.assign(actor,{mode:'strike',elapsed:.58,hit:false});
 stepInfected(state,world,site,.1);
 assert.equal(state.player.health,blocks?100:88);assert.equal(actor.hit,true);
 cases.push({name,obstructionProbes:probes,health:state.player.health,bleeding:state.player.bleeding,committed:actor.hit});
}
console.log(JSON.stringify({method:'matched deterministic single-impact operation count, not frame timing',cases},null,2));
