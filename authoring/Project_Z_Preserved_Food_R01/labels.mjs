import {random,hash} from './definitions.mjs';
// Original fictional packaging. No reference image pixels are used.
export function makeLabelCanvas(d,wear=0,top=false){
 if(typeof document==='undefined'&&typeof OffscreenCanvas==='undefined')return null;
 const canvas=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(1024,512);canvas.width=top?768:1536;canvas.height=top?480:512;const c=canvas.getContext('2d');const W=canvas.width,H=canvas.height,r=random(hash(d.id));
 c.fillStyle=d.paper;c.fillRect(0,0,W,H);c.fillStyle=d.ink;c.fillRect(0,0,W,H*.115);c.fillRect(0,H*.855,W,H*.145);
 for(let i=0;i<9000;i++){const x=r()*W,y=r()*H;c.fillStyle=r()<.5?'rgba(60,41,20,.035)':'rgba(255,255,255,.045)';c.fillRect(x,y,1+r()*3,1+r()*2);}
 const cx=W*.5;const front=top?W*.88:W*.37;const x=cx-front/2; c.fillStyle=d.ink;c.fillRect(x+4,H*.14,front-8,H*.40);c.strokeStyle=d.paper;c.lineWidth=3;c.strokeRect(x+11,H*.155,front-22,H*.37);
 c.fillStyle=d.paper;c.font=`700 ${top?48:43}px Georgia, serif`;c.textAlign='center';c.textBaseline='middle';const words=d.label.split(' ');const lines=words.length>2?[words.slice(0,2).join(' '),words.slice(2).join(' ')]:words;lines.forEach((s,i)=>c.fillText(s,cx,H*.23+i*H*.145,front-30));
 const artY=H*.70; const ellipse=(x,y,rx,ry,col,rot=0)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);c.fill();};
 const artColors={beans:['#8c432c','#ac6133'],soup:['#ce8e36','#d7af59'],tomatoes:['#c5452c','#e26b3d'],tuna:['#b3a293','#ddc2a2'],vegetables:['#778238','#d1893b'],meat:['#aa6c60','#e5b4a0'],fruit:['#e6a329','#f4c34a'],sardines:['#82989a','#d9d1b9'],jam:['#8d203a','#b4445d'],pickles:['#55763a','#99a64c'],sauce:['#a53b22','#d46534'],preserve:['#da8b26','#f2b950']};
 const colors=artColors[d.recipe];ellipse(cx,artY+H*.065,front*.40,H*.065,'#8f704b');ellipse(cx,artY+H*.042,front*.40,H*.06,'#ebd9aa');
 for(let i=0;i<(d.recipe==='sardines'||d.recipe==='pickles'?7:20);i++){let px=cx+(r()-.5)*front*.64,py=artY+(r()-.5)*H*.15;const elongated=['sardines','pickles'].includes(d.recipe);let a=(r()-.5)*1.7;ellipse(px,py,front*(elongated?.095:.049),H*(elongated?.021:.030),colors[i%2],a);ellipse(px-2,py-3,front*.018,H*.007,'rgba(255,245,208,.34)',a);}
 c.fillStyle=d.paper;c.font='bold 15px sans-serif';c.fillText('PANTRY COLLECTION',cx,H*.925,front*.88);
 if(!top){c.textAlign='left';c.fillStyle=d.ink;c.font='700 24px Georgia';c.fillText('PANTRY GOODS',W*.045,H*.23);c.font='17px sans-serif';for(let i=0;i<5;i++){c.fillStyle='rgba(42,38,28,.55)';c.fillRect(W*.045,H*.32+i*25,W*(.12+r()*.10),4);}c.strokeStyle=d.ink;c.strokeRect(W*.045,H*.30,W*.22,H*.30);c.fillStyle='#fff4d7';c.fillRect(W*.79,H*.43,W*.16,H*.29);c.fillStyle='#272821';let bx=W*.805;while(bx<W*.935){let n=2+Math.floor(r()*5);c.fillRect(bx,H*.45,n,H*.21);bx+=n+2+Math.floor(r()*3);}c.font='14px monospace';c.fillText('PANTRY / '+String(d.panel).padStart(2,'0'),W*.79,H*.34);c.fillStyle='rgba(100,72,40,.16)';c.fillRect(0,0,12,H);c.fillRect(W-12,0,12,H);}
 for(let i=0;i<wear*160;i++){c.fillStyle=i%3?'rgba(243,227,187,.63)':'rgba(89,69,43,.28)';const edge=r()<.7;const y=edge?(r()<.5?r()*H*.09:H-r()*H*.09):r()*H;c.fillRect(r()*W,y,2+r()*W*.035,1+r()*6);}
 return canvas;
}
export function makeLabel(T,d,wear,top){const canvas=makeLabelCanvas(d,wear,top);if(!canvas)return new T.MeshStandardMaterial({color:d.paper,roughness:.8});const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return new T.MeshStandardMaterial({map:texture,roughness:.76,metalness:0});}
