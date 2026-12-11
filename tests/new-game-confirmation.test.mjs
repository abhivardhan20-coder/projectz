import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {requestNewSession} from '../game/src/host/new-game-confirmation.mjs';
import {verifyConfirmationReference} from '../tools/build/confirmation-artwork.mjs';
function scenario({exists=true,decision=true,inspectionError=null,verifyError=null,staleAt=null,startError=null}={}){
 const calls=[];let current=true;
 const step=name=>{calls.push(name);if(staleAt===name)current=false;};
 return {calls,run:()=>requestNewSession({inspect:async()=>{step('inspect');if(inspectionError)throw inspectionError;return {exists};},confirm:async()=>{step('confirm');return decision;},verify:async()=>{step('verify');if(verifyError)throw verifyError;},isCurrent:()=>current,start:async()=>{step('start');if(startError)throw startError;}})};
}
test('empty storage bypasses confirmation but verifies unchanged observation',async()=>{const s=scenario({exists:false});assert.equal(await s.run(),true);assert.deepEqual(s.calls,['inspect','verify','start']);});
test('cancel preserves the session and save by not starting or verifying replacement',async()=>{const s=scenario({decision:false});assert.equal(await s.run(),false);assert.deepEqual(s.calls,['inspect','confirm']);});
test('confirmation starts exactly once after rechecking the observed save',async()=>{const s=scenario();assert.equal(await s.run(),true);assert.deepEqual(s.calls,['inspect','confirm','verify','start']);});
test('inspection and concurrent modification failures never start a session',async()=>{for(const kind of ['inspectionError','verifyError']){const error=Error(kind),s=scenario({[kind]:error});await assert.rejects(s.run(),e=>e===error);assert.ok(!s.calls.includes('start'));}});
test('stale inspection, decision and revision verification cannot start a session',async()=>{for(const staleAt of ['inspect','confirm','verify']){const s=scenario({staleAt});assert.equal(await s.run(),false);assert.ok(!s.calls.includes('start'));}});
test('session failure propagates without a retry or save operation',async()=>{const error=Error('startup'),s=scenario({startError:error});await assert.rejects(s.run(),e=>e===error);assert.deepEqual(s.calls,['inspect','confirm','verify','start']);});
const read=async(name,limit)=>{const b=await fs.readFile(new URL('../'+name,import.meta.url));assert.ok(b.length<=limit);return b;};
test('exact source reference validates; tampered parts and shared paths fail',async()=>{
 const record=await verifyConfirmationReference(read);assert.equal(record.bytes,3340423);assert.equal(record.sha256,'42b486891847421ca307d52a34cbf4d9798000ddfe026cb439bca225314ec0bd');
 await assert.rejects(verifyConfirmationReference(async(name,limit)=>{const b=await read(name,limit);if(name.endsWith('part-01'))b[0]^=1;return b;}),/SHA-256/);
 await assert.rejects(verifyConfirmationReference(async(name,limit)=>{const b=await read(name,limit);if(!name.endsWith('provenance.json'))return b;const m=JSON.parse(b);m.runtime.wordmark='unapproved.webp';return Buffer.from(JSON.stringify(m));}),/invalid shared/);
});
