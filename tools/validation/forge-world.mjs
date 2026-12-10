/* npm-free authoring and audit entry point. Outputs reproduce from the same native checkout. */
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {collectWorld,collectFloorPlans,collectScale,sourceRoot,verifyCoordinateRoundTrip} from './forge-world-source.mjs';
import {worldSheet,floorSheet,scaleSheet} from './forge-world-views.mjs';
const dir=new URL('authoring/blueprints/forge/world/',sourceRoot);
const json=x=>JSON.stringify(x)+'\n';
const groups={
 houses:{title:'Hillview houses · floor plan survey',include:id=>id.startsWith('A')||id==='G01-HOUSE'},
 apartments:{title:'Hillview apartments · floor plan survey',include:id=>id.startsWith('B')},
 civic:{title:'Hillview civic, service and farm · plans',include:id=>['C01','D01','E01','F01','G01'].includes(id)}
};
async function sourceDigests(){
 const paths=['game/src/world/layout.mjs','game/src/world/civil-mesh.mjs','game/src/world/terrain-regions.mjs','game/src/world/native-sites.mjs','game/src/world/district-extensions.mjs','game/src/world/district-b-exterior.mjs','game/src/world/apartment-hillview.mjs','game/src/world/market-hillview.mjs','game/src/world/utility-hillview.mjs','game/data/public-native-registry.json'];
 return Object.fromEntries(await Promise.all(paths.map(async p=>[p,createHash('sha256').update(await readFile(new URL(p,sourceRoot))).digest('hex')])));
}
export async function createWorldArtifacts(){
 verifyCoordinateRoundTrip();
 const world={...collectWorld(),sourceSHA256:await sourceDigests()},floors=await collectFloorPlans(),scale=await collectScale(floors);
 const artifacts={
  'M68-hillview-world.json':json(world),'M68-hillview-world.svg':worldSheet(world,floors),
  'M70-scale-reference.json':json(scale),'M70-scale-reference.svg':scaleSheet(scale)
 };
 for(const [key,{title,include}] of Object.entries(groups)){
  const subset=floors.sites.filter(x=>include(x.id));
  artifacts[`M69-${key}.json`]=json({...floors,sites:subset});
  artifacts[`M69-${key}.svg`]=floorSheet(subset,title);
 }
 return {artifacts,world,floors,scale};
}
export async function verifySourceRaster(file,source=collectWorld().blueprintSource){
 const data=await readFile(file);
 if(data.length<24||data.toString('hex',0,8)!=='89504e470d0a1a0a'||data.toString('ascii',12,16)!=='IHDR')throw Error('Not a PNG blueprint');
 const size=[data.readUInt32BE(16),data.readUInt32BE(20)];
 const sha=createHash('sha256').update(data).digest('hex');
 if(sha!==source.imageSHA256||size.some((v,i)=>v!==source.raster[i]))throw Error('Blueprint raster differs from the pinned runtime reference');
 return {sha,size,bytes:data.length};
}
async function main(){
 const index=process.argv.indexOf('--verify-raster');
 if(index>=0){if(!process.argv[index+1])throw Error('Provide the original blueprint PNG path');console.log('Pinned original raster:',await verifySourceRaster(process.argv[index+1]));}
 const check=process.argv.includes('--check'),{artifacts,world,floors,scale}=await createWorldArtifacts();
 if(!check)await mkdir(dir,{recursive:true});
 for(const [name,out] of Object.entries(artifacts)){
  const url=new URL(name,dir);
  if(check){
   if(await readFile(url,'utf8')!==out)throw Error(name+' differs; regenerate before publishing');
  }else await writeFile(url,out);
 }
 console.log(`${check?'Verified':'Generated'} ${Object.keys(artifacts).length} artifacts: ${world.parcels.length} sites, ${floors.sites.reduce((n,x)=>n+x.configuredStoreys,0)} decks/site plans, ${scale.samples.length} scale specimens and ${scale.registryAssetCount} public registry envelopes.`);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
