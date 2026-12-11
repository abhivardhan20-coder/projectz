/* Public URLs may select supported rendering preferences only. Debug scene
 * captures and gameplay-altering switches are restricted to local QA origins. */
export function gameParameters(location){
 const params=new URLSearchParams(location.search);
 // Legacy renderer=2d is ignored on every origin.
 params.delete('renderer');
 if(!['127.0.0.1','localhost','[::1]'].includes(location.hostname))
  for(const key of new Set(params.keys()))if(!['quality'].includes(key))params.delete(key);
 return params;
}
