// Reproduce only the reviewed FOOD_ART representation delta from the exact
// original native source. The runtime API still exposes the original base64
// index bytes and palette for every recipe.
import assert from 'node:assert/strict';
const alphabet="0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#";
function to85(raw){if(raw.length%4)throw Error("Invalid Z85 input");let s="";for(let i=0;i<raw.length;i+=4){let n=raw[i]*16777216+raw[i+1]*65536+raw[i+2]*256+raw[i+3],word="";for(let k=0;k<5;k++){word=alphabet[n%85]+word;n=Math.floor(n/85);}s+=word;}return s;}
function from85(s){if(s.length%5)throw Error("Invalid Z85");const out=new Uint8Array(s.length/5*4);let j=0;for(let i=0;i<s.length;i+=5){let n=0;for(let k=0;k<5;k++){const d=alphabet.indexOf(s[i+k]);if(d<0)throw Error("Invalid Z85 char");n=n*85+d;}if(n>0xffffffff)throw Error("Z85 overflow");out[j++]=n>>>24;out[j++]=n>>>16;out[j++]=n>>>8;out[j++]=n;}return out;}
export function packFoodArtSource(source){
 const marker='const FOOD_ART=Object.freeze(',line=source.split('\n').find(x=>x.startsWith(marker));
 assert.ok(line&&source.split(marker).length===2&&line.endsWith(');'));
 const original=JSON.parse(line.slice(marker.length,-2)),packed={};
 assert.equal(Object.keys(original).length,12);
 for(const [id,a] of Object.entries(original)){
  assert.deepEqual(Object.keys(a),['w','h','palette','pixels']);assert.equal(a.w,384);assert.equal(a.h,269);
  const raw=Buffer.from(a.pixels,'base64');assert.equal(raw.length,a.w*a.h);
  const pixels=to85(raw);assert.deepEqual(Buffer.from(from85(pixels)),raw);
  assert.equal(raw.toString('base64'),a.pixels);
  packed[id]={w:a.w,h:a.h,palette:a.palette,pixels};
 }
 const replacement="// Original indexed RGB artwork, lossless Z85 encoding of the exact index bytes.\n// Materialize each original public record on first access; no canvas or decode\n// work at module initialization. Original palette and dimensions are unchanged.\nconst artAlphabet='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#';\nfunction artPixels85(encoded,bytes){\n if(bytes!==384*269||encoded.length!==bytes/4*5)throw Error('Invalid food art length');\n const out=new Uint8Array(bytes);let j=0;\n for(let i=0;i<encoded.length;i+=5){\n  let n=0;for(let k=0;k<5;k++){const d=artAlphabet.indexOf(encoded[i+k]);if(d<0)throw Error('Invalid food art digit');n=n*85+d;}\n  if(n>0xffffffff)throw Error('Invalid food art word');\n  out[j++]=n>>>24;out[j++]=n>>>16;out[j++]=n>>>8;out[j++]=n;\n }\n let binary='';for(let i=0;i<out.length;i+=8192)binary+=String.fromCharCode(...out.subarray(i,i+8192));\n return btoa(binary);\n}\nconst FOOD_ART={};\nfor(const [id,a] of Object.entries(PACKED_ART_PLACEHOLDER)){\n let record;\n Object.defineProperty(FOOD_ART,id,{enumerable:true,get(){\n  if(!record)record={w:a.w,h:a.h,palette:a.palette,pixels:artPixels85(a.pixels,a.w*a.h)};\n  return record;\n }});\n}\nObject.freeze(FOOD_ART);".replace('PACKED_ART_PLACEHOLDER',()=>JSON.stringify(packed));
 return source.replace(line,()=>replacement);
}
