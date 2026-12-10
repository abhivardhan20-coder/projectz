/* Only source-native fixture target channels are saved here. Health, item
 * counts and transaction ownership stay in survival-state. R04 retains the
 * source's internal version 3. No legacy candidate is registered as a new item. */
export const MEDICAL_VISUAL_ALIASES=Object.freeze({'PZ-MED-002':'bandage',MED_BandageRoll:'bandage'});
export const MEDICAL_LEGACY_SUGGESTIONS=Object.freeze({'PZ-MED-001':'host:firstaid','PZ-MED-002':'HVR08:bandage','PZ-MED-005':'HVR08:firstaidkit','PZ-MED-007':'host:medbox','PZ-MED-004':'HVR09:bottle_b','PZ-MED-003':'host:adhesiveDressing'});
const channel=(min,max,step,integer=false)=>({min,max,step,integer});
const flag=channel(0,1,1,true),fraction=channel(0,1,.25);
export const MEDICAL_CHANNELS=Object.freeze({
 MED_FirstAidCase:{lid:fraction,latch:fraction,handle:fraction,organizer:flag},
 MED_TraumaBag:{flap:fraction,strap:flag},
 MED_TreatmentCart:{drawer_01:fraction,drawer_02:fraction,drawer_03:fraction,drawer_04:fraction,brake:flag},
 MED_IVStand:{height:channel(1250,2200,50),brake:flag},
 MED_ExaminationBed:{backrest:channel(0,60,10),paper:flag},
 MED_WasteBin:{lid:fraction}
});
export const fixtureAsset=id=>{
 if(/^C01:exam-bed-[0-2]$/.test(id))return 'MED_ExaminationBed';
 if(/^C01:iv-stand-[0-2]$/.test(id))return 'MED_IVStand';
 if(/^C01:(treatment-cart-[0-2]|medicine-storage|sealed-stock-cart)$/.test(id))return 'MED_TreatmentCart';
 if(/^C01:first-aid-[0-2]$/.test(id)||/^C01:reception-kit$/.test(id)||/^(A01|A06|B01|B02|E01|F01|G01):medical-case$/.test(id))return 'MED_FirstAidCase';
 if(id==='C01:trauma-supplies')return 'MED_TraumaBag';
 if(/^C01:(clinical-bin|exam-bin-2)$/.test(id))return 'MED_WasteBin';
 return null;
};
export function validateMedicalFixtures(state){
 const rows=state.world.medicalFixtures;if(rows===undefined)return state;
 if(!rows||Array.isArray(rows)||typeof rows!=='object'||Object.keys(rows).length>32)throw Error('Invalid medical fixtures');
 for(const [id,s] of Object.entries(rows)){
  const type=fixtureAsset(id),schema=MEDICAL_CHANNELS[type];if(!schema||!s||Array.isArray(s)||typeof s!=='object'||Object.keys(s).length!==Object.keys(schema).length)throw Error('Unknown medical fixture '+id);
  for(const [key,c] of Object.entries(schema)){const v=s[key];if(!Number.isFinite(v)||v<c.min||v>c.max||c.integer&&!Number.isInteger(v))throw Error('Invalid medical channel '+id+':'+key);}
  if(type==='MED_FirstAidCase'&&s.lid>0&&s.latch>0)throw Error('Invalid medical latch state '+id);
 }
 return state;
}
export function rememberMedicalFixture(state,id,asset,channels){
 if(fixtureAsset(id)!==asset)throw Error('Unregistered medical fixture '+id);
 const row=Object.fromEntries(Object.keys(MEDICAL_CHANNELS[asset]).map(k=>[k,channels[k]]));
 const before=state.world.medicalFixtures?.[id];const rows=state.world.medicalFixtures??={};rows[id]=row;
 try{validateMedicalFixtures(state);}catch(e){if(before)rows[id]=before;else delete rows[id];throw e;}return row;
}
