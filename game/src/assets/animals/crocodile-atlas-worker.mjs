/* Original full-resolution authored atlas, generated off the render thread. */
import * as T from '../../vendor/three.mjs';
import {createThree} from './crocodile.mjs';
self.onmessage=()=>{
 let asset;
 try{
  asset=createThree(T,{lod:2,clips:false});
  const c=asset.mesh.material.map.image,b=asset.mesh.material.bumpMap.image;
  self.postMessage({width:c.width,height:c.height,color:c.data,bumps:b.data},[c.data.buffer,b.data.buffer]);
 }catch(e){self.postMessage({error:String(e)});}
 finally{asset?.dispose();}
};
