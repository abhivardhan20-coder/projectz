/* Menu-only presentation. A separate read-only save probe never mutates the
 * active session's observed revision or replaces Continue's real load. */
export function describeMenuSave(result){
 if(Number.isFinite(result?.state?.player?.health)&&result.state.player.health>0)return {state:'available',message:result.recovered?'Previous valid save available for recovery.':''};
 if(result?.exists)return {state:'unavailable',message:'No valid save or recovery snapshot. Existing records preserved.'};
 return {state:'empty',message:'No saved game yet.'};
}
export function createMenuSaveProbe({inspect,apply,isActive}){
 let version=0;
 function set(value){version++;apply(value);}
 async function refresh(){
  const token=++version;
  let result;
  try{result=describeMenuSave(await inspect());}
  catch{result={state:'unavailable',message:'Save storage unavailable. Continue can retry; existing data is unchanged.'};}
  if(token===version&&isActive())apply(result);
  return result;
 }
 return {refresh,set,invalidate(){version++;}};
}
export function installMenuArtwork(doc){
 const art=doc.getElementById('menu-art'),brand=doc.getElementById('menu-wordmark'),fallback=doc.getElementById('menu-brand-fallback');
 const verify=(img,width,height,onResult)=>{
  const update=()=>onResult(img.naturalWidth===width&&img.naturalHeight===height);
  img.addEventListener('load',update,{once:true});img.addEventListener('error',()=>onResult(false),{once:true});
  if(img.complete)update();else onResult(false);
 };
 verify(art,2048,1152,ok=>art.hidden=!ok);
 verify(brand,1064,280,ok=>{brand.hidden=!ok;fallback.hidden=ok;});
}
