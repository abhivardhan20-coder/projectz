/* Verify the archived exact donor and pre-existing native extraction. */
import fs from 'node:fs/promises';import {createHash} from 'node:crypto';
const root=new URL('../../',import.meta.url),raw=await fs.readFile(new URL("authoring/apartment-kit/source/residential_apartment_building_aaa_v1.6.html",root)),native=await fs.readFile(new URL('game/src/assets/architecture/apartment.mjs',root),'utf8');
const hash=b=>createHash('sha256').update(b).digest('hex');
if(raw.length!==221345||hash(raw)!=='e842c7c15a522cb4227b9a370201be28dbd70e6e586b78a6cbc3499d6b24d536')throw Error('Original apartment source checksum');
const h=raw.toString('utf8'),body=h.slice(h.indexOf('const VERSION='),h.indexOf('window.ApartmentBuildingFactory=')).trimEnd(),actual=native.slice(native.indexOf('const VERSION='),native.indexOf('export {ApartmentBuildingFactory')).trimEnd();
if(body!==actual||hash(native)!=='17bdd62f14ca823c62474f9d1adb9dcf60746bf5a43aa417fa592c1ea4c190b9')throw Error('Native factory no longer matches exact donor');
console.log('Apartment Kit source and native factory extraction verified');
