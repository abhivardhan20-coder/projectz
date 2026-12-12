/* Full-HD A01 eye frame. At yaw pi and pitch zero the surveyed centreline
 * has constant camera depth. Project its actual paved height per column. */
function projectLine([x,y,z],axis,heightAt){
 const focal=540/Math.tan(33*Math.PI/180),depth=axis-z;
 return Array.from({length:1280},(_,i)=>{
  const h=heightAt(x+(960-320-i-.5)*depth/focal,axis);
  if(!Number.isFinite(h))throw Error('No pavement at sample '+i);
  return 540+(y-h)*focal/depth;
 });
}
function measureLine(rgba,projection){
 const chroma=(x,y)=>{const i=(y*1920+x)*4;return rgba[i]-rgba[i+2];};
 let gap=0,longest=0,visible=0,contrast=0,jumps=0,previous=null;
 for(const [i,row] of projection.entries()){
  const x=i+320,y=Math.round(row);
  const background=[-7,-6,6,7].reduce((v,k)=>v+chroma(x,y+k),0)/4;
  let peak=-Infinity,offset=0;
  for(let k=-3;k<=3;k++){
   const c=chroma(x,y+k)-background;
   if(c>peak){peak=c;offset=y+k-row;}
  }
  if(peak>=8){
   visible++;gap=0;
   if(previous!==null&&Math.abs(previous-offset)>2)jumps++;
   previous=offset;
  }else{longest=Math.max(longest,++gap);previous=null;}
  contrast+=peak;
 }
 const coverage=visible/projection.length;
 return {coverage,longestGapPx:longest,jumps,meanContrast:contrast/projection.length,
  passed:coverage>=.98&&longest<=8&&jumps<=32&&contrast/projection.length>=12};
}
module.exports={projectLine,measureLine};
