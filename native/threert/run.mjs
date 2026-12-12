// Isolated, explicit native toolchain. No imports from the public browser host.
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const lock=JSON.parse(readFileSync(join(root,'native/threert/upstream-lock.json'),'utf8'));
const upstream=join(root,'.threert-cache','upstream');
const out=join(root,'qa-artifacts','threert');
const command=process.argv[2];
const nodeMajor=Number(process.versions.node.split('.')[0]);
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
function checked(exe,args,cwd=root,{capture=false,timeout}={}){
 const r=spawnSync(exe,args,{cwd,encoding:'utf8',stdio:capture?'pipe':'inherit',timeout,maxBuffer:16*1024*1024});
 if(r.error||r.status!==0)throw Error(exe+' '+args.join(' ')+' failed: '+(r.error?.message??r.status)+(capture?' '+(r.stderr??''):''));
 return (r.stdout??'').trim();
}
function assertPin(){
 const head=checked('git',['rev-parse','HEAD'],upstream,{capture:true});
 if(head!==lock.commit)throw Error('ThreeRT checkout revision mismatch');
 if(checked('git',['status','--porcelain','--untracked-files=no'],upstream,{capture:true}))throw Error('Tracked upstream checkout is dirty');
}
async function build(){
 mkdirSync(upstream,{recursive:true});
 if(!existsSync(join(upstream,'.git')))checked('git',['init'],upstream);
 // Fetch the immutable commit only, not a floating branch.
 checked('git',['fetch','--no-tags','--depth=1',lock.repository,lock.commit],upstream);
 if(checked('git',['status','--porcelain','--untracked-files=no'],upstream,{capture:true}))throw Error('Refusing to overwrite dirty upstream checkout');
 checked('git',['checkout','--detach',lock.commit],upstream);
 assertPin();
 checked('npm',['ci'],upstream);
 checked(process.execPath,['tools/build.ts','--renderer','path'],upstream);
 assertPin();
 const binary=join(upstream,lock.nativeHost),runtime=join(upstream,'out/path/runtime.js');
 const manifest={upstream:lock.commit,platform:process.platform,arch:process.arch,node:process.version,binarySha256:sha(binary),runtimeSha256:sha(runtime)};
 writeFileSync(join(out,'build.json'),JSON.stringify(manifest,null,2)+'\n');
 console.log('Native host compiled; GPU acceptance has NOT been established.');
}
function pngStats(png){
 let min=255,max=0,sum=0;
 for(let i=0;i<png.data.length;i+=4){
  const l=(png.data[i]*77+png.data[i+1]*150+png.data[i+2]*29)>>8;
  min=Math.min(min,l);max=Math.max(max,l);sum+=l;
 }
 const mean=sum/(png.width*png.height);
 if(max-min<45||mean<4)throw Error('Blank or severely underexposed native capture');
 return {min,max,mean};
}
async function probe(){
 assertPin();
 const req=createRequire(join(upstream,'package.json'));
 const binary=join(upstream,lock.nativeHost),runtime=join(upstream,'out/path/runtime.js');
 const buildInfo=JSON.parse(readFileSync(join(out,'build.json'),'utf8'));
 if(buildInfo.upstream!==lock.commit||buildInfo.platform!==process.platform||buildInfo.arch!==process.arch||buildInfo.binarySha256!==sha(binary)||buildInfo.runtimeSha256!==sha(runtime))throw Error('Native build evidence missing or mismatched; rebuild');
 const script=join(out,'hillview-a01.js'),shot=join(out,'hillview-a01.png'),assets=join(out,'empty-assets');
 rmSync(shot,{force:true});
 mkdirSync(assets,{recursive:true});
 await req('esbuild').build({
  entryPoints:[join(root,'native/threert/src/main.mjs')],outfile:script,bundle:true,format:'iife',platform:'browser',target:'es2022',
  alias:{three:join(root,'game/src/vendor/three.mjs'),'@threert/three':join(upstream,'packages/three/src/index.ts')},
  legalComments:'eof'
 });
 const args=['--runtime',runtime,'--script',script,'--assets',assets,'--presets',join(upstream,'presets'),'--size','1920x1080@1','--scale','1','--spp','2','--bounces','3','--frames','12','--timeout','180','--shot',shot];
 const r=spawnSync(binary,args,{cwd:upstream,encoding:'utf8',timeout:240000,maxBuffer:16*1024*1024});
 const log=(r.stdout??'')+'\n'+(r.stderr??'');
 writeFileSync(join(out,'native.log'),log);
 if(r.error||r.status!==0||/PZ_THREERT_ERROR|GPU unavailable/i.test(log))throw Error('Native GPU probe failed (see native.log): '+(r.error?.message??r.status));
 const extract=key=>log.split(/\r?\n/).filter(l=>l.includes(key+' ')).map(l=>JSON.parse(l.slice(l.indexOf(key+' ')+key.length+1)));
 const frames=extract('PZ_THREERT_FRAME'),scenes=extract('PZ_THREERT_SCENE');
 if(frames.length!==12||frames.some((f,i)=>f.frame!==i+1||f.width!==1920||f.height!==1080||f.scale!==1||f.hwrt!==true||!Number.isSafeInteger(f.triangles)||f.triangles<=0))throw Error('Missing verified hardware frame evidence');
 if(scenes.length!==1||scenes[0].site!=='A01'||scenes[0].revision!=='170'||scenes[0].meshCount<=0||scenes[0].dataTextures<=0)throw Error('Canonical r170 scene evidence missing');
 const png=req('pngjs').PNG.sync.read(readFileSync(shot));
 if(png.width!==1920||png.height!==1080)throw Error('Capture is not Full HD');
 const report={status:'asset-probe-passed',scope:'A01 architectural shell only; not playable world or production certification',commit:checked('git',['rev-parse','HEAD'],root,{capture:true}),dirty:!!checked('git',['status','--porcelain','--untracked-files=no'],root,{capture:true}),...buildInfo,scene:scenes[0],frames,output:{width:png.width,height:png.height,sha256:sha(shot),luminance:pngStats(png)},bundleSha256:sha(script),note:'Native bridge reports trace scale 1 and frame dimensions. No direct allocation or real-time FPS certification.'};
 writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
 console.log('A01 hardware path-tracing asset probe passed; see qa-artifacts/threert/report.json.');
}
async function main(){
 if(!['build','probe'].includes(command)||process.argv.length!==3)throw Error('Usage: node native/threert/run.mjs build|probe');
 if(!['darwin','linux'].includes(process.platform))throw Error('Pinned native Three.js host supports macOS/Linux; Windows host is not implemented here');
 if(nodeMajor<24)throw Error('Use isolated Node.js 24+ for native tooling; keep browser Node 22');
 if(lock.repository!=='https://github.com/meshy-dev/ThreeRT.git'||!/^[0-9a-f]{40}$/.test(lock.commit))throw Error('Invalid upstream lock');
 mkdirSync(out,{recursive:true});
 if(command==='build'){rmSync(join(out,'build.json'),{force:true});await build();}
 else{rmSync(join(out,'report.json'),{force:true});await probe();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
