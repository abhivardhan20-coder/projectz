/* Deterministically derive a gameplay texture profile from the supplied R04 factory.
 * The source file and its original catalog hash remain unchanged.
 * Quarter-resolution atlas; normalized UV padding and all authored geometry/poses retained.
 */
export function deriveCrocodile(source){
 const replace=(a,b)=>{if(!source.includes(a))throw Error('Unexpected original R04 source');source=source.replace(a,b);};
 replace('ATLAS_W=2048,ATLAS_H=2048,TILES=[[0,0,1024],[1024,0,512],[1536,0,512],[1024,512,512],[1536,512,512],[0,1024,512],[512,1024,512]]','ATLAS_W=512,ATLAS_H=512,TILES=[[0,0,256],[256,0,128],[384,0,128],[256,128,128],[384,128,128],[0,256,128],[128,256,128]]');
 replace('(x+6+clamp(u)*(n-12))/ATLAS_W,(y+6+clamp(v)*(n-12))/ATLAS_H','(x+1.5+clamp(u)*(n-3))/ATLAS_W,(y+1.5+clamp(v)*(n-3))/ATLAS_H');
 replace('sample(tile,clamp((x-6)/(n-12)),clamp((y-6)/(n-12)))','sample(tile,clamp((x-1.5)/(n-3)),clamp((y-1.5)/(n-3)))');
 return '/* Generated gameplay derivative of original crocodile.mjs. Only atlas resolution and UV padding changed. */\n'+source;
}
