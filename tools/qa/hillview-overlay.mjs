// Immutable drawing under a live, independently toggleable survey overlay.
// Run from the repository root after forge-world --check.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {size,scale,sites,roads,validateLayout} from '../../game/src/world/layout.mjs';
const get=name=>JSON.parse(readFileSync(name));
const read=name=>get('authoring/blueprints/forge/world/'+name+'.json');
const m=read('M68-hillview-world'),ref=get('authoring/references/hillview/reference-manifest.json').blueprint;
const survey=['houses','apartments','civic'].flatMap(key=>read('M69-'+key).sites);
assert.equal(createHash('sha256').update(readFileSync(ref.repositoryPath)).digest('hex'),ref.sha256);
assert.ok(validateLayout().ok);
assert.deepEqual([size,scale,sites.length,survey.length,roads.length],[100,3,14,14,17]);
assert.deepEqual([ref.width,ref.height],m.blueprintSource.raster);
const [l,t,r,b]=m.blueprintSource.mapFrame;
const x=v=>+(l+v*(r-l)/(size*scale)).toFixed(2),z=v=>+(t+v*(b-t)/(size*scale)).toFixed(2);
const box=([a,c,d,e])=>'<path d="M'+x(a)+' '+z(c)+'H'+x(d)+'V'+z(e)+'H'+x(a)+'Z"/>';
const line=(a,c,d,e)=>'<path d="M'+x(a)+' '+z(c)+'L'+x(d)+' '+z(e)+'"/>';
let parcels='',footprints='',doors='',table='';
for(const s of sites){
 const a=survey.find(a=>a.id===s.id).spatial,envelope=s.bounds.map(n=>n*scale);
 const {min:p,max:q}=a.worldBoundsM,{position:u,direction:v}=a.entryWorld;
 const [X,Z]=({E:[1,0],W:[-1,0],S:[0,1],N:[0,-1]})[s.entry];
 assert.ok(Math.abs(v[0]-X)<.001&&Math.abs(v[2]-Z)<.001);
 for(const [i,j] of [[0,0],[2,1]]){
  assert.ok(p[i]>=envelope[j]-.01&&q[i]<=envelope[j+2]+.01,s.id);
  assert.ok(u[i]>=p[i]-.01&&u[i]<=q[i]+.01,s.id);
 }
 parcels+=box(envelope);footprints+=box([p[0],p[2],q[0],q[2]]);
 doors+='<circle r="2" fill="#ffd049" cx="'+x(u[0])+'" cy="'+z(u[2])+'"/>'+line(u[0],u[2],u[0]+X*4,u[2]+Z*4);
 table+='<tr><th>'+s.id+'</th><td>'+[p[0],q[0]].join(' – ')+'</td><td>'+[p[2],q[2]].join(' – ')+'</td><td>'+u[0]+', '+u[2]+' · '+s.entry+'</td></tr>';
}
const paths=roads.map(r=>line(...[...r.from,...r.to].map(n=>n*scale))).join('');
const layers=[['Parcels','#ededf0',parcels],['Building extents','#37fae3',footprints],['Entrances','#ffd049',doors],['Road axes','#ff85ad',paths]];
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><title>Hillview field survey</title>
<style>body{background:#152124;color:#e9efee;font:16px/1.5 system-ui;margin:3% auto;max-width:1440px;padding:0 2%}main{display:grid;grid-template-columns:3fr 2fr;gap:2em}svg{width:100%}label{margin-right:1.4em;font-weight:600}td,th{border-bottom:1px solid #44575d;padding:.44em;text-align:left;font-size:.9em}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}p{color:#b7caca;max-width:85ch}nav{margin:1em 0}@media(max-width:1040px){main{display:block}}</style>
<h1>Hillview · North-up survey</h1><p>300 × 300 m · East increases X and south increases Z. Each grid unit represents 3 m. Toggle a layer to inspect the original artwork beneath it.</p>
<nav>${layers.map(([label,color],i)=>'<label style="color:'+color+'"><input type="checkbox" checked onchange="document.getElementById(\'layer'+i+'\').style.display=this.checked?\'\':\'none\'">'+label+'</label>').join('')}</nav>
<main><div><svg viewBox="36 61 893 815" xmlns="http://www.w3.org/2000/svg">
<image href="../../${ref.repositoryPath}" width="${ref.width}" height="${ref.height}"/>
${layers.map(([,color,paths],i)=>'<g id="layer'+i+'" fill="none" stroke="'+color+'" stroke-width="'+(i===0?1.2:2.1)+'" '+(i===0?'stroke-dasharray="4 3"':'')+'>'+paths+'</g>').join('')}</svg></div>
<div><h2>Measured geometry in metres</h2><table><thead><tr><th>Site</th><th>East range</th><th>South range</th><th>Entry X, Z</th></tr></thead><tbody>${table}</tbody></table>
<p>All 14 measured bounds fit their assigned parcels. All 14 anchor bearings agree with the source. Envelopes include eaves, exterior fittings and site equipment. Woodland and estuary are terrain regions.</p></div></main>
<h2>Registration limits</h2><p>M68 uses the frame [74, 91, 896, 837] px. Its recorded historical image hash differs from the archived drawing. This overlay uses the archived PNG and the existing frame as a registration hypothesis. The original map is illustrative. The cyan rectangles show actual maximum plan extents and the gold rays show measured approach bearings.</p>
<p>The central intersection is at 49.6, 53 logical units. The printed east loop range is 76–79 and the south range is 73–76. The visible axes and runtime follow 87.5 and 82.5. Clinic and farmhouse artwork fills more of its parcel than the measured structures. No streets or buildings were moved.</p>
<p>Reproduce with <code>node tools/validation/forge-world.mjs --check &amp;&amp; node tools/qa/hillview-overlay.mjs</code>. Open this file from a local checkout to resolve the original drawing.</p></html>\n`;
writeFileSync('docs/qa/hillview-overlay.html',html);
