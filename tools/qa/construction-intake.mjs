/* Read-only QA join of existing layout, native survey and historical controls. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {districts,roadSection,sites,scale,ownerOf} from '../../game/src/world/layout.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const survey=new Map();
for(const category of ['houses','apartments','civic']){
 const source='authoring/blueprints/forge/world/M69-'+category+'.json';
 for(const row of JSON.parse(read(source)).sites){
  assert.ok(!survey.has(row.id),'Duplicate surveyed site '+row.id);
  survey.set(row.id,{...row,source});
 }
}
assert.equal(survey.size,sites.length);
const records=sites.map(site=>{
 const m=survey.get(site.id);
 assert.ok(m,'Missing site survey '+site.id);
 assert.equal(m.entryDirection,site.entry);
 assert.equal(m.configuredStoreys,site.storeys);
 const metres=site.bounds.map(n=>n*scale);
 const envelope=m.spatial.worldBoundsM;
 for(const [axis,slot] of [[0,0],[2,1]]){
  assert.ok(envelope.min[axis]>=metres[slot]-.011&&envelope.max[axis]<=metres[slot+2]+.011,site.id+' mounted envelope out of technical parcel');
 }
 return {id:site.id,district:site.district,variant:site.variant,face:site.entry,levels:site.storeys,siteOwner:ownerOf(site.id),centreXZ:site.center.map(n=>n*scale),parcel:metres,mountedEnvelope:envelope,roomRecords:m.rooms.length,openingRecords:m.openings.length,furnishingRecords:m.furnishings.length,source:m.source};
});
const screens=read('docs/qa/evidence/phase-03/junction-owner-map-pass-01.csv').trim().split(/\r?\n/).slice(1);
const controls=new Map(screens.map(l=>{const [id,,,x,z]=l.split(',');return [id,{x:Number(x),z:Number(z)}];}));
const actions=[['west','X',controls.get('WM').x,23.55,247.5],['east','X',controls.get('EM').x,23.55,247.5],['central','Z',controls.get('MID').z,34.5,262.5],['south','Z',controls.get('ST').z,34.5,262.5]];
const overlap=(c,h,a,b)=>Math.max(0,Math.min(c+h,b)-Math.max(c-h,a));
const issues=[];
for(const [axis,coordinate,centre,a,b] of actions)for(const r of records){
 const t=coordinate==='X'?0:1,u=1-t,h=roadSection.total/2;
 if(r.parcel[u+2]<=a||r.parcel[u]>=b)continue;
 const parcel=overlap(centre,h,r.parcel[t],r.parcel[t+2]);
 if(parcel<=0)continue;
 const k=t*2,box=r.mountedEnvelope,env=overlap(centre,h,box.min[k],box.max[k]);
 issues.push({axis,coordinate,centre,site:r.id,parcel,mounted:env});
}
if(process.argv.includes('--csv')){
 console.log('axis,coordinate,screen_center_m,site,parcel_overlap_m,mounted_aabb_overlap_along_axis_m,evidence_scope');
 for(const w of issues) console.log([w.axis,w.coordinate,w.centre,w.site,w.parcel.toFixed(2),w.mounted.toFixed(2),'axis-only screen using M69 mounted bounds; not collider or clearance certification'].join(','));
}else console.log(JSON.stringify({scope:'development evidence only; no runtime placement records',districts:districts.length,sites:records,issues},null,2));
