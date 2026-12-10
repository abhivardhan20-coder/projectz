/* The decoder owns image bitmaps until the template is successfully retired.
 * Caller-supplied images in createNativeTemplate remain caller-owned. */
function releaseImages(images){
 const errors=[];for(const image of new Set(images))try{image?.close?.();}catch(error){errors.push(error);}
 if(errors.length)throw new AggregateError(errors,'Native image disposal failed');
}
function failWithCleanup(error,images){
 try{releaseImages(images);}catch(cleanup){throw new AggregateError([error,cleanup],'Native payload rollback failed');}
 throw error;
}
export async function loadOwnedNativePayload(meta,{get,decodeImage,build}){
 // Wait for every decode even when a sibling request fails: late successful
 // decodes must be retired too, not abandoned by a fail-fast Promise.all.
 const jobs=[Promise.resolve().then(async()=> (await get(meta.geometryBuffer)).arrayBuffer()),...meta.images.map(im=>Promise.resolve().then(async()=>decodeImage(await (await get(im.file)).blob())))];
 const [geometry,...decoded]=await Promise.allSettled(jobs),images=decoded.filter(r=>r.status==='fulfilled').map(r=>r.value);
 const errors=[geometry,...decoded].filter(r=>r.status==='rejected').map(r=>r.reason);
 if(errors.length)failWithCleanup(errors.length===1?errors[0]:new AggregateError(errors,'Native payload load failed'),images);
 let template;try{template=build(meta,geometry.value,{images});}catch(error){failWithCleanup(error,images);}
 let released=false;
 return {meta:template.meta,instantiate:()=>template.instantiate(),get active(){return template.active;},dispose(){
  if(!template.dispose())return false;
  if(!released){released=true;releaseImages(images);}return true;
 }};
}
