import {ATLAS_64_PACKED} from './atlas-64-data.mjs';

const WIDTH=256,HEIGHT=128;

// Literal packets: 1..128 bytes. Back references: 3..130 bytes, 16-bit
// backward distance, overlapping copies allowed. Fixed output size; reject
// truncated packets, invalid distances and overflow before touching pixels.
export function decodeRuntimeGrassAtlas(){
 const raw=atob(ATLAS_64_PACKED),pixels=new Uint8ClampedArray(WIDTH*HEIGHT*4);
 let source=0,offset=0;
 while(source<raw.length){
  const tag=raw.charCodeAt(source++),repeat=tag>=128,length=repeat?(tag&127)+3:tag+1;
  if(offset+length>pixels.length)throw Error('Invalid runtime grass atlas packet');
  if(repeat){
   if(source+2>raw.length)throw Error('Truncated runtime grass atlas reference');
   const d=raw.charCodeAt(source++)|(raw.charCodeAt(source++)<<8);
   if(d<1||d>offset)throw Error('Invalid runtime grass atlas reference');
   for(let end=offset+length;offset<end;offset++)pixels[offset]=pixels[offset-d];
  }else{
   if(source+length>raw.length)throw Error('Truncated runtime grass atlas literal');
   for(let end=source+length;source<end;)pixels[offset++]=raw.charCodeAt(source++);
  }
 }
 if(offset!==pixels.length)throw Error('Incomplete runtime grass atlas');
 return pixels;
}

export function buildRuntimeGrassAtlas(){
 const canvas=document.createElement('canvas');canvas.width=WIDTH;canvas.height=HEIGHT;
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(WIDTH,HEIGHT);
 image.data.set(decodeRuntimeGrassAtlas());
 ctx.putImageData(image,0,0);
 return canvas;
}
