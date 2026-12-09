// Geometry-only Node test double. It does NOT draw pixels or validate texture fidelity.
export function installCanvasDouble(){
 const old=globalThis.document;
 const ctx=Object.fromEntries('fillRect rect clip strokeRect clearRect fillText save restore translate rotate scale beginPath closePath ellipse arc fill stroke moveTo lineTo quadraticCurveTo bezierCurveTo'.split(' ').map(k=>[k,()=>{}]));
 ctx.getImageData=(_x,_y,w,h)=>({data:new Uint8ClampedArray(w*h*4)});ctx.putImageData=()=>{};ctx.createLinearGradient=ctx.createRadialGradient=()=>({addColorStop(){}});
 globalThis.document={createElement(name){if(name!=='canvas')throw Error('Unexpected DOM dependency '+name);return {width:0,height:0,getContext(type){if(type!=='2d')throw Error('Unexpected canvas context');return {...ctx};}};}};
 return ()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old;};
}
