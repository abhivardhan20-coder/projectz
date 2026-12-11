/* Bound and validate plain structured data before passing it to subsystem
 * constructors or copying it into authoritative state. No recursive traversal. */
const forbidden=new Set(['__proto__','prototype','constructor']);
export function assertPlainData(value,{maxValues=1000000,maxDepth=64,maxStringBytes=8*1024*1024,onNonfinite}={}){
 const pending=[[value,0]],seen=new WeakSet();let count=0,chars=0;
 while(pending.length){
  const [v,depth,exit]=pending.pop();if(exit){seen.delete(v);continue;}
  if(++count>maxValues||depth>maxDepth)throw Error('Structured data limit exceeded');
  if(v===null||typeof v==='boolean'||v===undefined)continue;
  if(typeof v==='number'){if(!Number.isFinite(v)){if(onNonfinite)onNonfinite();else throw Error('Nonfinite structured data');}continue;}
  if(typeof v==='string'){chars+=v.length*2;if(chars>maxStringBytes)throw Error('Structured data string limit exceeded');continue;}
  if(typeof v!=='object'||seen.has(v))throw Error('Invalid or cyclic structured data');
  seen.add(v);pending.push([v,depth,true]);const array=Array.isArray(v),proto=Object.getPrototypeOf(v);
  if(!array&&proto!==Object.prototype&&proto!==null)throw Error('Invalid structured data object');
  const keys=Object.keys(v);
  if(array&&v.length!==keys.length)throw Error('Invalid sparse structured data array');
  if(keys.length>maxValues-count-pending.length)throw Error('Structured data limit exceeded');
  for(const k of keys){
   if(forbidden.has(k))throw Error('Unsafe structured data key '+k);
   chars+=k.length*2;if(chars>maxStringBytes)throw Error('Structured data string limit exceeded');
   const d=Object.getOwnPropertyDescriptor(v,k);
   if(!Object.hasOwn(d,'value'))throw Error('Invalid structured data accessor');
   pending.push([d.value,depth+1]);
  }
 }
 return value;
}
