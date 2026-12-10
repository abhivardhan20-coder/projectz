import fs from 'node:fs/promises';import {createHash} from 'node:crypto';
const root=new URL('../../',import.meta.url),raw=await fs.readFile(new URL('authoring/shelving-aaa/source/retail_shelving_system_aaa.html',root)),h=raw.toString('utf8');
if(raw.length!==93696||createHash('sha256').update(raw).digest('hex')!=='2756faf04352824a1e54ad02a850fbe187edde247265e96e68db2b00d2f22d00')throw Error('Shelving source checksum mismatch');
const body=h.slice(h.indexOf('const T=THREE, $='),h.indexOf('window.RetailShelvingFactory=')).trimEnd(),header="/* Original supplied factory: retail_shelving_system_aaa.html; rights review pending before public redistribution. */\nimport * as THREE from '../../vendor/three.mjs';\n";
const native=await fs.readFile(new URL('game/src/assets/retail/shelving.mjs',root),'utf8');if(!native.startsWith(header+body)||!native.endsWith('export {RetailShelvingFactory,RetailShelf,ASSETS};\n'))throw Error('Native shelving extraction differs');
console.log('Exact shelving archive and existing native factory verified');
