// Geometry-only Node test double. It does NOT draw pixels or validate texture fidelity.
export function installCanvasDouble(){
 const old=globalThis.document,oldImageData=globalThis.ImageData;
 if(!globalThis.ImageData)globalThis.ImageData=class{constructor(a,b,c){this.data=typeof a==='number'?new Uint8ClampedArray(a*b*4):a;this.width=typeof a==='number'?a:b;this.height=typeof a==='number'?b:c;}};
 const ctx=Object.fromEntries('fillRect drawImage rect roundRect clip strokeRect clearRect fillText save restore translate rotate scale beginPath closePath ellipse arc fill stroke moveTo lineTo quadraticCurveTo bezierCurveTo'.split(' ').map(k=>[k,()=>{}]));
 ctx.getImageData=(_x,_y,w,h)=>({data:new Uint8ClampedArray(w*h*4)});ctx.putImageData=()=>{};ctx.createImageData=(w,h)=>new ImageData(w,h);ctx.measureText=()=>({width:12});ctx.createLinearGradient=ctx.createRadialGradient=()=>({addColorStop(){}});
 globalThis.document={createElement(name){if(name!=='canvas')throw Error('Unexpected DOM dependency '+name);return {width:0,height:0,getContext(type){if(type!=='2d')throw Error('Unexpected canvas context');return {...ctx};}};}};
 return ()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old;if(oldImageData===undefined)delete globalThis.ImageData;else globalThis.ImageData=oldImageData;};
}
