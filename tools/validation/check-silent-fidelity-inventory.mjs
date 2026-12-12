import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,basename,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
// Usage: node tools/validation/check-silent-fidelity-inventory.mjs [checkout] [revision] [report-file]
const root=resolve(process.argv[2]??fileURLToPath(new URL('../../',import.meta.url)));
const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:20e6});
const rev=process.argv[3]??git('rev-parse','HEAD').toString().trim();
assert.match(rev,/^[a-f0-9]{40}$/,'use an exact commit SHA');
assert.equal(git('rev-parse','HEAD').toString().trim(),rev,'run against the pinned checkout');
const output=process.argv[4]?resolve(process.argv[4]):null;
const bytes=p=>readFileSync(join(root,p)),text=p=>bytes(p).toString('utf8'),json=p=>JSON.parse(text(p));
const sha=b=>createHash('sha256').update(b).digest('hex');
const bag=new Set(git('ls-tree','-rz','--name-only',rev).toString().split('\0').filter(Boolean));
const exists=p=>bag.has(p)||[...bag].some(f=>f.startsWith(p+'/'));
const auditFiles=new Map();
const track=p=>{
 if(auditFiles.has(p))return auditFiles.get(p);
 if(!exists(p)){const r={path:p,state:'not-in-pinned-tree'};auditFiles.set(p,r);return r;}
 if(!bag.has(p)){const r={path:p,state:'tracked-directory',trackedDescendants:[...bag].filter(f=>f.startsWith(p+'/'))};auditFiles.set(p,r);return r;}
 const b=bytes(p),proof={path:p,state:'tracked-file',bytes:b.length,sha256:sha(b)};
 auditFiles.set(p,proof);return proof;
};
const verifyHash=(p,expected)=>{const a=track(p);return {...a,expected,digestMatch:a.sha256===expected};};
const jGlob=p=>[...bag].filter(f=>f.startsWith(p));
const tags=s=>[...s.matchAll(/`([^`]+)`/g)].map(m=>m[1]);
const unique=a=>[...new Set(a)];
const flat=v=>Array.isArray(v)?v.flatMap(flat):typeof v==='string'?[v]:v&&typeof v==='object'?Object.values(v).flatMap(flat):[];
const asIndex=(rows,fn=x=>x.id)=>Object.fromEntries(rows.map(v=>[fn(v),v]));
const manifestPath='docs/assets/ASSET_PRODUCTION_MANIFEST.json',packPath='docs/assets/SILENT_CIVILIZATION_FIDELITY_MASTER_PROMPTS.md';
assert.equal(git('show',rev+':'+packPath).toString(),text(packPath),'prompt differs from pinned tree');
const pz=json(manifestPath),native=json('game/data/public-native-registry.json'),registry=json('game/data/assets/registry.json'),forge=json('game/data/assets/production-tracker.json'),oak=json('game/data/assets/oak-kitchen-catalog.json'),factory=json('game/data/factory-sources.json'),aliases=json('game/data/assets/aliases.json'),refs=json('authoring/references/hillview/reference-manifest.json');
const manifests=asIndex(pz.groups,g=>g.name);
const canon={
 'public-native-representations':asIndex(native.assets),
 'catalog-families':asIndex(registry.assets),
 'forge-deliverables':asIndex(forge.families),
 'oak-source-models':asIndex(oak.models,x=>'oak:'+x.id),
 'source-factory-units':asIndex(factory,x=>'factory:'+x.module),
 'catalog-source-packages':asIndex(registry.packages,x=>'package:'+x.name),
 'public-ui-art':asIndex(jGlob('game/data/assets/public-').filter(p=>p.endsWith('-ui.json')).map(p=>({...json(p),file:p}))),
 'identified-slice-and-release-gaps':Object.fromEntries(manifests['identified-slice-and-release-gaps'].rows.map(r=>[r[0],r])),
};
const supplements={coniferSupport:[],shrubSupport:[],unlistedUiReferences:[]};
const variantCheck={}, wave=asIndex(registry.hillviewWave2.collections,c=>c.key);
for(const c of registry.hillviewWave2.collections){
 const model=await import(pathToFileURL(join(root,c.module)));
 const actual=asIndex(model.models),support=asIndex(model.Geometry?.SUPPORT??[]);
 canon['wave2:'+c.key]=asIndex(c.models,x=>x.registryId);
 variantCheck[c.key]={
  module:track(c.module),source:c.sourcePath?verifyHash(c.sourcePath,c.sourceSha256):{filename:c.sourceFile,state:'no-exact-source-path-in-hillview-wave-registry',expected:c.sourceSha256},
  baseCount:c.models.length,moduleBaseCount:Object.keys(actual).length,
  mismatch:c.models.filter(x=>!actual[x.id]).map(x=>x.id),
  extraBase:Object.keys(actual).filter(id=>!c.models.some(m=>m.id===id)),
  supplementalSupportCount:Object.keys(support).length,
 };
 if(c.key==='conifer-r02')for(const m of c.supportModels)supplements.coniferSupport.push({id:m.registryId,sourceId:m.id,partFamily:m.family,module:c.module,exportMatched:!!support[m.id],scope:'authoring support submodels, not live placements'});
 if(c.key==='shrubs-r02')for(const m of Object.values(support))supplements.shrubSupport.push({sourceId:m.id,name:m.name,module:c.module,scope:'runtime library support submodels; no independent canonical registry ID'});
}
const oakModule='game/src/assets/interiors/oak-kitchen/source.generated.mjs';
const ash=await import(pathToFileURL(join(root,'game/src/vendor/three.mjs')));
const oakLib=(await import(pathToFileURL(join(root,'game/src/assets/interiors/oak-kitchen/index.mjs')))).createOakKitchenLibrary(ash);
const oakActual=asIndex(oakLib.catalog);oakLib.dispose();
const pkgByName=asIndex(registry.packages,p=>p.name);
const rawOak=jGlob('authoring/oak-kitchen/source/').sort(),oakCombined=Buffer.concat(rawOak.map(bytes));
const actualDonor={
 'chicken-r08-three.html':verifyHash('authoring/wildlife/chicken-r08/source/chicken-r08-three(1).html',pkgByName['chicken-r08-three.html'].sha256),
 'oak-kitchen-showcase.html':{parts:rawOak.map(track),sourceSha256:sha(oakCombined),digestMatch:sha(oakCombined)===oak.sourceSHA256,generated:verifyHash(oakModule,oak.generatedModuleSHA256)},
};
for(const p of jGlob('authoring/ui/').filter(p=>p.endsWith('/provenance.json'))){
 const j=json(p);if(j.id&&!canon['public-ui-art'][j.id])supplements.unlistedUiReferences.push({id:j.id,provenance:p,scope:'authoring reference; not implied as separate public runtime art'});
}
const common=[], referenceRows=[],rows=[],groupDeclared={},groups={},parseIssues=[],pinMismatches=[], pathMismatches=[],canonicalExceptions=[],historicalFactoryDeltas=[];
let group=null,reference=null,fetch=[],status='',isRegister=false,member=null;
for(const [i,line] of text(packPath).split(/\r?\n/).entries()){
 const l=i+1;
 if(line.startsWith('### ')){
  fetch=[];status='';reference=null;member=null;
  const rf=line.match(/^### (PZ_(?:PLAN|REF_\d+)) — (.*)/);
  if(rf){reference={id:rf[1],title:rf[2],line:l,linkedPaths:[],ids:[]};referenceRows.push(reference);continue;}
  const g=line.match(/^### (.*?) \((\d+) records\)$/);
  if(g){group=g[1];groupDeclared[group]=Number(g[2]);groups[group]={};continue;}
  parseIssues.push({line:l,raw:line});
 }
 if(line.startsWith('## Asset family')){isRegister=true;reference=null;continue;}
 if(!isRegister){
  const links=[...line.matchAll(/\[`([^`]+)`\]\(([^)]+)\)/g)].map(x=>({path:x[1],link:x[2]}));
  if(reference){reference.linkedPaths.push(...links); const ids=line.match(/Associated assets: (.*?)\. Known deviations:/); if(ids)reference.ids=ids[1].split(', ').filter(x=>x!=='none');}
  else if(links.length)common.push(...links);
  continue;
 }
 if(line.startsWith('**Master prompt:**'))status=line.match(/Recorded status: (.*?)\.$/)?.[1]??'';
 if(line.startsWith('Fetch:'))fetch=tags(line);
 if(line.startsWith('Governing data:'))groups[group].governing=tags(line).map(track);
 if(!line.startsWith('IDs to review individually:'))continue;
 const ids=[...line.matchAll(/`([^`]+)`/g)];
 if(!ids.length)parseIssues.push({line:l,raw:line});
 for(const [i,idM] of ids.entries()){
  const id=idM[1],start=idM.index+idM[0].length,end=i<ids.length-1?ids[i+1].index:line.length;
  const info=line.slice(start,end).match(/^ \((.*)\)(?:; |\.)$/)?.[1];
  if(info===undefined)parseIssues.push({line:l,id,raw:line.slice(start,end)});
  rows.push({group,id,line:l,name:info,expectedStatus:status,fetch:[...fetch]});
 }
}
const counts={};const canonicalSets=[];
function knownFiles(v){return unique(flat(v).filter(x=>typeof x==='string'&&exists(x)));}
for(const row of rows){
 const g=row.group;
 counts[g]=(counts[g]??0)+1;
 row.artisticVerification='not-run';
 row.placementCertification='not-run';
 row.pathReceipts=row.fetch.map(track);
 const can=canon[g]?.[row.id];row.canonicalMembership=!!can;row.pathsFromCanon=[];
 if(!can){canonicalExceptions.push({id:row.id,g,reason:'absent from canonical governing list'});continue;}
 if(g==='public-native-representations'){
  const pre='public/assets/native/',d=pre+can.manifest;
  row.pathsFromCanon=[d,pre+can.geometryBuffer,...can.images.map(p=>pre+p)].map(track);
  row.descriptorHash=verifyHash(d,can.descriptorSHA256);
  const desc=json(d);row.descriptorExactId=desc.id===can.id;
  if(!row.descriptorHash.digestMatch||!row.descriptorExactId)canonicalExceptions.push({id:row.id,g,reason:'public descriptor digest or native ID mismatch',actualId:desc.id});
 }else if(g==='catalog-families'){
  row.pathsFromCanon=can.kind==='procedural-factory'?[can.module,can.legacyModule].map(track):can.representations.map(p=>track('public/assets/native/'+canon['public-native-representations'][p.id].manifest));
  row.sourcePackage=can.sourcePackage;
 }else if(g.startsWith('wave2:')){
  const c=wave[g.slice(6)];
  row.sourceId=can.id;row.pathsFromCanon=[c.module,c.sourcePath].filter(Boolean).map(track);
  row.moduleExactId=!variantCheck[c.key].mismatch.includes(can.id);
 }else if(g==='forge-deliverables'){
  row.pathsFromCanon=knownFiles(can.artifacts).map(track);
  row.trackerStatus=can.status;row.trackerLimitation=can.knownLimitations;
 }else if(g==='oak-source-models'){
  row.moduleExactId=!!oakActual[can.id];row.pathsFromCanon=[...rawOak,oakModule].map(track);
 }else if(g==='source-factory-units'){
  const body=aliases.modules[can.module]??can.module;
  row.canonicalBody=verifyHash(body,can.sha256);row.pathsFromCanon=unique([can.module,body,...knownFiles(can.source)]).map(track);
  if(!row.canonicalBody.digestMatch){
   const witness=(pkgByName[can.source]?.sources??[]).find(x=>x.path===body&&x.checkpointSha256===can.sha256&&x.chosenSha256===row.canonicalBody.sha256);
   const d={id:row.id,g,module:body,checkpoint:can.sha256,actual:row.canonicalBody.sha256};
   if(witness){historicalFactoryDeltas.push({...d,governingPackage:can.source,state:'current chosenSha256 verified; original checkpoint intentionally historical'});}
   else canonicalExceptions.push({...d,reason:'original source/factory digest not equal to current owner bytes and no exact canonical delta receipt'});
  }
 }else if(g==='catalog-source-packages'){
  row.pathsFromCanon=(can.sources??[]).filter(x=>x.path).map(x=>verifyHash(x.path,x.chosenSha256??x.checkpointSha256));
  if(actualDonor[can.name])row.verifiedArchive=actualDonor[can.name];
  row.scope='package provenance entity, not a separately placed asset';
 }else if(g==='public-ui-art'){
  const entries=can.runtime?.path?[can.runtime]:Object.values(can.runtime??{});
  row.pathsFromCanon=[...entries,...(can.source?.parts??[can.source])].filter(x=>x?.path).map(x=>verifyHash(x.path,x.sha256));
  if(can.source?.parts)row.sourceReassembly={expected:can.source.sha256,actual:sha(Buffer.concat(can.source.parts.map(p=>bytes(p.path))))};
  row.unlistedRuntimePaths=entries.map(x=>x?.path).filter(x=>x&&!row.fetch.includes(x));
 }else if(g==='identified-slice-and-release-gaps'){
  row.scope='gap specification only; not an asset implementation';
 }
 for(const item of [...row.pathReceipts,...row.pathsFromCanon]){
  if(item.state==='not-in-pinned-tree')pathMismatches.push({id:row.id,g,path:item.path});
  if(item.digestMatch===false)canonicalExceptions.push({id:row.id,g,reason:'canonical source/descriptor hash mismatch',item});
 }
}
const rowIds=rows.map(x=>x.id),refIndex=asIndex([refs.blueprint,...refs.images]),siteVariants=new Set([...text('game/src/world/layout.mjs').matchAll(/,\s*'([A-Z0-9_]+)',\d+\]/g)].map(x=>x[1]));
for(const r of referenceRows){
 const c=refIndex[r.id];
 r.reference=verifyHash(c.repositoryPath,c.sha256);r.associated=Object.fromEntries(c.associatedAssetIds.map(x=>[x,siteVariants.has(x)?'canonical-world-variant':Object.entries(canon).find(([,val])=>val[x])?.[0]??'not-found']));
 r.sourceLinks=r.linkedPaths.map(({path,link})=>{
  const current=track(path);
  const prefix='https://github.com/abhivardhan20-coder/projectz/blob/';
  const u=link.startsWith(prefix)?link.slice(prefix.length).split('/'):null;
  const checks={link,pin:u?.[0],linkedPath:u?decodeURIComponent(u.slice(1).join('/')):null,...current};
  if(checks.linkedPath!==path||!checks.pin||!exists(path))pinMismatches.push({id:r.id,...checks});
  if(checks.pin&&bag.has(path)){try{checks.pinnedBlobExists=git('cat-file','-t',checks.pin+':'+path).toString().trim()==='blob';}catch{checks.pinnedBlobExists=false;pinMismatches.push({id:r.id,...checks});}}
  return checks;
 });
 if(r.reference.digestMatch!==true)pathMismatches.push({id:r.id,path:r.reference.path,reason:'reference png checksum'});
 r.exactImplementationMatches=c.implementationFiles.every(p=>r.linkedPaths.some(x=>x.path===p));
}
for(const g of pz.groups){
 const listed=rows.filter(r=>r.group===g.name).map(r=>r.id),current=Object.keys(canon[g.name]),design=g.rows.map(r=>r[0]);
 canonicalSets.push({group:g.name,count:listed.length,canonicalCount:current.length,manifestCount:design.length,
  missingFromPrompt:unique([...current,...design]).filter(x=>!listed.includes(x)),extraInPrompt:listed.filter(x=>!current.includes(x)||!design.includes(x))});
}
const runtimeGaps={
 F32:{status:'unaccepted-specification',possibleOwners:['game/src/assets/vehicles/sedan-geometry.mjs','game/src/assets/equipment/workshop.mjs'],note:'Related parts/tool sources are not an accepted F32 product.'},
 H40:{status:'related-native-rigs-exist-qualification-remaining',possibleOwners:['game/src/assets/characters/clothing/clothing-r01/index.mjs','game/src/assets/characters/adventurer-r02/character-factory.mjs']},
 H41:{status:'native-authoring-and-QA-candidate-exists',possibleOwners:['game/src/assets/characters/adventurer-r02/index.mjs','authoring/characters/adventurer-r02/provenance.json']},
 H42:{status:'playable-native-survivor-exists-visual-and-equip-parity-not-implied',possibleOwners:['game/src/host/shoulder.mjs','game/src/world/civilian.mjs','game/src/world/wearable-world.mjs']},
 H45:{status:'partial-native-animation-owners-not-complete-library',possibleOwners:['game/src/assets/characters/adventurer-r02/animation-controller.mjs','authoring/characters/adventurer-r02/animation-manifest.json','game/src/host/shoulder.mjs']},
 J54:{status:'path-free-forge-row-but-native-chicken-package-and-farm-exist',possibleOwners:['public/assets/native/CHICKEN_R08_LOD0.json','authoring/wildlife/chicken-r08/source/chicken-r08-three(1).html','game/src/world/district-extensions.mjs']},
 'gap:survivor-clothing-equip':{status:'runtime-dressing-exists-but-authoritative-equip-acceptance-unproven',possibleOwners:['game/src/host/shoulder.mjs','game/src/world/wearable-world.mjs']},
 'package:bath-atelier-assets.zip':{status:'original-full-donor-archive-not-in-tracked-tree; native-conversions-are-present',possibleOwners:['game/data/public-native-registry.json']},
 'package:chicken-r08-three.html':{status:'resolved-original-by-byte-signature',possibleOwners:[actualDonor['chicken-r08-three.html'].path]},
 'package:oak-kitchen-showcase.html':{status:'resolved-split-original-and-source-host; QA-only',possibleOwners:[...rawOak,oakModule]},
};
const allIssues={parseIssues,pathMismatches,canonicalExceptions,pinMismatches,duplicateIds:unique(rowIds.filter((v,i)=>rowIds.indexOf(v)!==i)),badGroupCounts:Object.entries(groupDeclared).filter(([k,n])=>counts[k]!==n),variantIds:rows.filter(r=>r.moduleExactId===false).map(r=>r.id),unknownAssociated:referenceRows.flatMap(r=>Object.entries(r.associated).filter(([,role])=>role==='not-found').map(([ref])=>({ref,reference:r.id})))};
const report={revision:rev,packPath,packSHA256:track(packPath).sha256,manifestPath,packSize:track(packPath).bytes,scope:'independent exact registry/file/source identity audit only; no visual, live placement, rights, FPS or release signoff',summary:{records:rows.length,distinctIds:unique(rowIds).length,recordGroups:Object.keys(counts).length,referencePrompts:referenceRows.length,primaryWave2Records:rows.filter(r=>r.group.startsWith('wave2:')).length,historicalFactoryDeltas,uniqueExplicitFetchPaths:unique(rows.flatMap(r=>r.fetch)).length,uniqueReferenceLinkedPaths:unique(referenceRows.flatMap(r=>r.linkedPaths.map(x=>x.path))).length,recordsWithoutExplicitFetchPaths:rows.filter(r=>!r.fetch.length).length,canonicalSets,counts,allIssues,sourceArchivesResolved:actualDonor,supplementCounts:Object.fromEntries(Object.entries(supplements).map(([k,r])=>[k,r.length]))},groupGoverning:groups,records:rows,referenceRows,supplements,variantCheck,relatedOwnerCandidates:runtimeGaps};
if(output)writeFileSync(output,JSON.stringify(report,null,2)+'\n');
for(const [k,issues] of Object.entries(allIssues))assert.deepEqual(issues,[],'Fidelity audit: '+k);
for(const row of canonicalSets)assert.ok(row.count===row.manifestCount&&row.canonicalCount===row.count&&row.extraInPrompt.length===0&&row.missingFromPrompt.length===0,'Inventory drift: '+row.group);
console.log(JSON.stringify({...report.summary,sourceArchivesResolved:Object.fromEntries(Object.entries(actualDonor).map(([k,v])=>[k,v.digestMatch]))},null,2));
