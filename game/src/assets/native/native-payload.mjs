/* The decoder owns image bitmaps until the template is successfully retired.
 * Caller-supplied images in createNativeTemplate remain caller-owned. */
function releaseImages(images){
 const errors=[];for(const image of images)try{image?.close?.();images.delete(image);}catch(error){errors.push(error);}
 if(errors.length)throw new AggregateError(errors,'Native image disposal failed');
}
function failWithCleanup(error,images){
 try{releaseImages(new Set(images));}catch(cleanup){throw new AggregateError([error,cleanup],'Native payload rollback failed');}
 throw error;
}
export async function loadOwnedNativePayload(meta,{get,decodeImage,build}){
 // Wait for every decode even when a sibling request fails: late successful
 // decodes must be retired too, not abandoned by a fail-fast Promise.all.
 // The same file can appear at several descriptor image indices (with
 // independent texture/sampler state). Share only immutable decoded images
 // within this load; retain the original descriptor order for construction.
 const files=[...new Set(meta.images.map(im=>im.file))];
 const jobs=[Promise.resolve().then(async()=> (await get(meta.geometryBuffer)).arrayBuffer()),...files.map(file=>Promise.resolve().then(async()=>decodeImage(await (await get(file)).blob())))];
 const [geometry,...decoded]=await Promise.allSettled(jobs),successful=decoded.filter(r=>r.status==='fulfilled').map(r=>r.value);
 const errors=[geometry,...decoded].filter(r=>r.status==='rejected').map(r=>r.reason);
 if(errors.length)failWithCleanup(errors.length===1?errors[0]:new AggregateError(errors,'Native payload load failed'),successful);
 const byFile=new Map(files.map((file,i)=>[file,decoded[i].value]));
 const images=meta.images.map(im=>byFile.get(im.file));
 let template;try{template=build(meta,geometry.value,{images});}catch(error){failWithCleanup(error,images);}
 const owned=new Set(images);
 return {meta:template.meta,instantiate:()=>template.instantiate(),get active(){return template.active;},dispose(){
  if(!template.dispose())return false;
  releaseImages(owned);return true;
 }};
}
