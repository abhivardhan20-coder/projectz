import fs from 'node:fs/promises';import {createHash} from 'node:crypto';
const root=new URL('../../',import.meta.url),raw=await fs.readFile(new URL('authoring/retail-r02/source/supermarket_interior_asset_pack_checkout_R02_1.html',root)),h=raw.toString('utf8');
if(raw.length!==165507||createHash('sha256').update(raw).digest('hex')!=='17ea7cd9782858018c67cc554be81e8f47bf4df6d77266732c6c0bd49c96f321')throw Error('R02.1 source checksum mismatch');
const header='/* Original supplied factory: supermarket_interior_asset_pack_checkout_R02_1.html; rights review pending before public redistribution. */\n';
for(const [name,path] of [['smiSource','checkout.mjs'],['retailSource','checkout-shelving.mjs']]){const m=h.match(new RegExp('const '+name+'=("(?:[^"\\\\]|\\\\.)*")','s'));const body=JSON.parse(m[1]).replace("from 'three'","from '../../vendor/three.mjs'").replace("from './retail_shelving_factory.mjs'","from './checkout-shelving.mjs'");if(await fs.readFile(new URL('game/src/assets/retail/'+path,root),'utf8')!==header+body)throw Error('Native extraction differs: '+path);}
console.log('R02.1 exact source and both existing native modules verified');
