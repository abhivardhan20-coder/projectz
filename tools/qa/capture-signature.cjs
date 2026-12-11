// Serializable Playwright evaluate callback. Average RGB in a fixed spatial
// grid to detect missing structures, material changes and broad lighting shifts
// while tolerating JPEG noise and small vegetation/actor changes.
async function captureSignature(url){
 const img=new Image();img.src=url;await img.decode();
 const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
 const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(img,0,0);
 const width=canvas.width,height=canvas.height,columns=16,rows=9;
 if(width<columns||height<rows)throw Error('Invalid visual signature dimensions');
 const data=context.getImageData(0,0,width,height).data,cells=[];
 for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
  const x0=Math.floor(x*width/columns),x1=Math.floor((x+1)*width/columns),y0=Math.floor(y*height/rows),y1=Math.floor((y+1)*height/rows),sum=[0,0,0];
  for(let py=y0;py<y1;py++)for(let px=x0;px<x1;px++){const i=(py*width+px)*4;for(let k=0;k<3;k++)sum[k]+=data[i+k];}
  cells.push(...sum.map(v=>Math.round(v/((x1-x0)*(y1-y0)))));
 }
 return {width,height,columns,rows,cells};
}
module.exports={captureSignature};
