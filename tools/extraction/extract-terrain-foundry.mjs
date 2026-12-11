/* Deterministic source extraction; archived viewer is never executed. */
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../../',import.meta.url);
const coreHeader="/* Generated from archived Terrain Foundry HTML: pure field, height and seam code. */\n",coreExports="\nexport {WORLD_CONFIG,MATS,TYPES,TYPE_MAP,TRANSITIONS,TRAVERSAL,clamp,mix,smooth,fract,mod,hash,noise,fbm,ridge,TAU,makeConfig,localHeight,field,surfaceFromField,TerrainMapBuilder,TerrainHeightGenerator,TerrainTransitionSystem,TerrainCollisionSystem,buildTileGrid};\n",atlasHeader="/* Generated from Terrain Foundry: shared native PBR material/atlas only, no viewer or water/structure ownership. */\nimport * as THREE from '../../vendor/three.mjs';\nimport {MATS,clamp,mix,smooth,fract,mod,hash,TAU} from './terrain-foundry-core.mjs';\n",atlasTail="\n dispose(){this.terrain.dispose();this.generator.dispose();}\n}\nexport {TerrainTextureGenerator,TerrainMaterialLibrary};\n";
function extract(text){
 const coreStart=text.indexOf("const WORLD_CONFIG="),coreEnd=text.indexOf("// END PURE CORE"),atlasStart=text.indexOf("function periodicNoise("),atlasEnd=text.indexOf("// ---- Vegetation and small environmental detail");
 if(coreStart<0||coreEnd<coreStart||atlasStart<coreEnd||atlasEnd<atlasStart)throw Error("Donor markers missing");
 const block=text.slice(atlasStart,atlasEnd).trim(),stop=block.indexOf("\n this.grass=this.windMaterial"),start=block.indexOf("\n useAtlas(size,seed)"),end=block.indexOf("\n windMaterial(rough)",start);
 if(stop<0||start<stop||end<start)throw Error("Material extraction boundary");
 return [coreHeader+text.slice(coreStart,coreEnd).trim()+coreExports,atlasHeader+block.slice(0,stop)+"\n }\n"+block.slice(start+1,end)+atlasTail];
}
const text=await fs.readFile(new URL("authoring/terrain-foundry/source/modular_terrain_tile_kit.html",root),'utf8');
if(createHash('sha256').update(text).digest('hex')!=='6b25f8e87889a1023bbb134fc0db1d4a8394dc2b1ca906281aac326a7e3433ad')throw Error('Donor checksum mismatch');
const outputs=extract(text);
// Production-only texture and shader changes; the archived donor and the
// extracted geometry/physics core remain byte-for-byte reproducible.
const patches=JSON.parse(await fs.readFile(new URL('./terrain-foundry-runtime-patch.json',import.meta.url),'utf8'));
for(const {from,to} of patches){
 if(!from||outputs[1].split(from).length!==2)throw Error('Terrain runtime delta does not match exactly once: '+from?.slice(0,80));
 outputs[1]=outputs[1].replace(from,()=>to);
}
for(const [i,path] of ["game/src/assets/environment/terrain-foundry-core.mjs","game/src/assets/environment/terrain-foundry-atlas.mjs"].entries()){const dest=new URL(path,root);if(process.argv.includes('--check')){if(await fs.readFile(dest,'utf8')!==outputs[i])throw Error('Generated source differs: '+path);}else await fs.writeFile(dest,outputs[i]);}
console.log('Terrain Foundry source and extraction verified');
