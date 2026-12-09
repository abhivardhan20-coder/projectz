import {random,hash} from './definitions.mjs';
import {ringSweep,diskProfile} from './geometry.mjs';
const recipes={
 beans:{base:0x8b4928,pieces:[[0x9c5030,.005,.003,.0036],[0xb87746,.005,.003,.0036]],count:46},
 soup:{base:0xc39542,pieces:[[0xcc6c2c,.003,.002,.003],[0x8c923e,.0025,.0025,.0025]],count:21},
 tomatoes:{base:0xad3424,pieces:[[0xcd472e,.009,.006,.006],[0xe3663c,.006,.005,.005]],count:24},
 tuna:{base:0xbe9c83,pieces:[[0xd3b19b,.009,.002,.005],[0xba927d,.007,.002,.004]],count:30},
 vegetables:{base:0x697b3b,pieces:[[0x779a3d,.003,.003,.003],[0xd98a39,.004,.003,.004]],count:44},
 meat:{base:0xba8274,pieces:[],count:0},
 fruit:{base:0xcc973c,pieces:[[0xe8b344,.009,.006,.006],[0xf2c55a,.008,.005,.007]],count:20},
 sardines:{base:0xb9a568,pieces:[[0x8c9b9d,.008,.005,.027],[0xb5b7a7,.008,.005,.027]],count:5},
 jam:{base:0x742337,pieces:[[0x4d1725,.001,.001,.001],[0xb34a5b,.001,.001,.001]],count:22},
 pickles:{base:0x809746,pieces:[[0x61793a,.009,.034,.009],[0x8b9d4b,.010,.031,.010]],count:8},
 sauce:{base:0xa93c22,pieces:[],count:0},
 preserve:{base:0xc68b38,pieces:[[0xeaad3e,.012,.013,.010],[0xefc05b,.013,.011,.012]],count:23},
};
export function buildContents(ctx,d,state,lod){const {T,root,mesh,geometry,material,privateMesh}=ctx;const group=new T.Group();group.name='contents';root.add(group);const q=state.quantity.value;if(q<=0||(d.family==='can'||d.family==='tin')&&state.closurePose==='closed')return group;
 const [w,h,z]=d.dimensions,glass=['jar','bottle','clamp'].includes(d.family),rounded=['tin','clamp'].includes(d.family),bottom=glass?.007:.003,top=(glass?h-(d.family==='bottle'?.026:.022):h-.005),height=(top-bottom)*q,y=bottom+height;const recipe=recipes[d.recipe];const segments=d.lodSegments[lod];const rx=w/2-d.wall-.002,rz=z/2-d.wall-.002;
 const stale=state.condition==='spoiled'?.23:state.condition==='aged'?.10:0;
 const tint=c=>new T.Color(c).lerp(new T.Color(0x594f34),stale);
 // Fill profile is clipped inside each bottle's shoulders, never a solid exterior shell.
 const profile=[[0,bottom,0],[rx*.83,bottom,rz*.83]];const levels=d.family==='bottle'?[[.012,.96],[h*.65,.96],[h*.70,.92],[h*.755,.75],[h*.81,.51],[h*.86,.36],[top,.36]]:glass?[[.012,.96],[top*.86,.96],[top,.78]]:[[top,.965]];
 let prev=[bottom,.83];for(const next of levels){if(next[0]<=bottom)continue;if(y<=next[0]){const t=Math.max(0,Math.min(1,(y-prev[0])/(next[0]-prev[0])));const v=prev[1]+(next[1]-prev[1])*t;profile.push([rx*v,y,rz*v]);break;}profile.push([rx*next[1],next[0],rz*next[1]]);prev=next;}
 if(profile.at(-1)[1]<y)profile.push([rx*.75,y,rz*.75]);profile.push([0,y,0]);
 const brine=['pickles','preserve','fruit','sardines'].includes(d.recipe);const fillMaterial=material('foodfill:'+d.recipe+':'+state.condition,()=>new T.MeshStandardMaterial({color:tint(recipe.base),roughness:brine?.29:.44,transparent:brine&&glass,opacity:brine&&glass?.30:1,depthWrite:!(brine&&glass)}));
 privateMesh(group,ringSweep(T,profile,segments,{rounded}),fillMaterial,'bulk_fill');
 if(q<.025||!recipe.count)return group;
 const count=Math.max(1,Math.floor(recipe.count*Math.min(1,q*2)*[1,.48,.15][lod]));const r=random(hash(d.id)^state.damage.seed),dummy=new T.Object3D();
 const geometryKind=d.recipe==='vegetables'?'cube':'sphere';
 for(let k=0;k<recipe.pieces.length;k++){const [col,sx,sy,sz]=recipe.pieces[k],isCube=geometryKind==='cube'&&k===1;const g=geometry('food:'+isCube+':'+lod,()=>isCube?new T.BoxGeometry(2,2,2):new T.SphereGeometry(1,[10,7,5][lod],[6,4,3][lod]));const m=material('piece:'+d.recipe+':'+k+':'+state.condition,()=>new T.MeshStandardMaterial({color:tint(col),roughness:.39}));const n=Math.ceil((count-k)/recipe.pieces.length);if(n<1)continue;const inst=new T.InstancedMesh(g,m,n);inst.name='food_pieces_'+k;for(let i=0;i<n;i++){let x,zz,yy,scale=.85+r()*.25;const idx=i*recipe.pieces.length+k;
 if(d.recipe==='sardines'){x=(idx-(count-1)/2)*Math.min(.015,w/(count+1));zz=0;yy=Math.min(y+sy,h-.006);dummy.rotation.set(0,0,0);}
 else if(d.recipe==='pickles'){const angle=idx*2.39996,rad=Math.min(rx*.55,.022);x=Math.sin(angle)*rad;zz=Math.cos(angle)*rad;yy=bottom+Math.min(height*.52,sy*scale);scale=Math.min(scale,height/(2*sy));dummy.rotation.set((r()-.5)*.2,r()*6.28,(r()-.5)*.2);}
 else{const angle=r()*Math.PI*2,rad=Math.sqrt(r())*.68;x=Math.sin(angle)*(rx-sx)*rad;zz=Math.cos(angle)*(rz-sz)*rad;yy=glass&&d.recipe==='preserve'?bottom+sy+r()*Math.max(0,height-2*sy):Math.max(bottom+sy,Math.min(y+sy*.16,top-sy));dummy.rotation.set((r()-.5)*.65,r()*6.28,(r()-.5)*.65);scale=Math.min(scale,Math.max(.1,height/(2*sy)));}
 dummy.position.set(x,yy,zz);dummy.scale.set(sx*scale,sy*scale,sz*scale);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);const shade=.85+r()*.22;inst.setColorAt(i,new T.Color(shade,shade,shade));}inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere?.();group.add(inst);}
 return group;}
