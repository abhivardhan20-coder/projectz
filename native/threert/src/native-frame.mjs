// Fail closed against the pinned native path bridge, not browser canvas dimensions.
export const FULL_HD=Object.freeze({width:1920,height:1080});
export function requireHardware(info){
 if(info?.hwrt!==true||typeof info.adapter!=="string"||!info.adapter.trim()||/swiftshader|llvmpipe|software|uninitialized/i.test(info.adapter))throw Error("Physical hardware ray tracing is unavailable");
 return {adapter:info.adapter,backend:String(info.backend??"unknown"),hwrt:true};
}

export function verifyFrame(width,height,frame,status,previous=0){
 if(width!==FULL_HD.width||height!==FULL_HD.height)throw Error("Native 1920x1080 frame required");
 if(!Number.isSafeInteger(frame?.frame)||frame.frame!==previous+1||!Number.isSafeInteger(frame.triangles)||frame.triangles<=0)throw Error("Missing or nonsequential native geometry frame");
 if(frame.scale!==1||status?.quality?.renderScale!==1||status.quality.dynamic!==false||status?.frameGeneration?.active!=="off")throw Error("Native trace scale or frame generation violated");
 return {frame:frame.frame,width,height,scale:frame.scale,triangles:frame.triangles,gpuMs:Number.isFinite(frame.gpuMs)?frame.gpuMs:null,reconstruction:status.reconstruction?.active??null};
}

export function wrapPathEngine(engine,hardware,onFrame){
 const adapter=requireHardware(hardware);
 if(typeof engine?.renderFrame!=="function"||typeof engine?.renderingStatus!=="function"||typeof engine?.setRendering!=="function")throw Error("Native ThreeRT engine bridge unavailable");
 if(typeof onFrame!=="function")throw Error("Frame evidence callback required");
 let previous=0;
 return {...engine,renderFrame(width,height,dt){
  if(width!==FULL_HD.width||height!==FULL_HD.height)throw Error("Native 1920x1080 frame required");
  const raw=engine.renderFrame(width,height,dt);
  const record=verifyFrame(width,height,JSON.parse(raw),JSON.parse(engine.renderingStatus()),previous);
  previous=record.frame;onFrame({...record,...adapter});return raw;
 }};
}
