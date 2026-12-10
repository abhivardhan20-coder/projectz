import {ATLAS_64_PACKED} from './atlas-64-data.mjs';

const WIDTH=256,HEIGHT=128;

// Pixel PackBits. Runs contain a length and one RGBA pixel; literal packets
// contain their RGBA bytes. Decoding is bounded to the baked canvas size.
export function decodeRuntimeGrassAtlas(){
 const raw=atob(ATLAS_64_PACKED),pixels=new Uint8ClampedArray(WIDTH*HEIGHT*4);
 let source=0,offset=0;
 while(source<raw.length){
  const tag=raw.charCodeAt(source++),length=((tag&127)+1)*4,repeat=tag>=128;
  const body=repeat?4:length;
  if(source+body>raw.length||offset+length>pixels.length)throw Error('Invalid runtime grass atlas packet');
  if(repeat){
   const r=raw.charCodeAt(source),g=raw.charCodeAt(source+1),b=raw.charCodeAt(source+2),a=raw.charCodeAt(source+3);
   for(let end=offset+length;offset<end;){pixels[offset++]=r;pixels[offset++]=g;pixels[offset++]=b;pixels[offset++]=a;}
  }else{
   for(let end=source+body;source<end;)pixels[offset++]=raw.charCodeAt(source++);
   continue;
  }
  source+=body;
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
