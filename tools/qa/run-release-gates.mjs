import fs from 'node:fs/promises';import {createWriteStream} from 'node:fs';
import path from 'node:path';import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';import {finished} from 'node:stream/promises';
const root=fileURLToPath(new URL('../../',import.meta.url)),out=path.join(root,'qa-artifacts');
const reports=Object.fromEntries(['release','graphics-recovery','reliability','gameplay','district-gameplay','stream','ui','profile'].map(n=>[n,path.join(out,n+'.json')]));
const entry=(name,args=[],env={})=>({name,args:['tools/qa/'+name+'.cjs',...args],env});
const gates={
 startup:[entry('graphics-startup'),entry('public-browser-smoke',['dist'],{PZ_SOFTWARE_GL:'1',PZ_SCREENSHOT:path.join(out,'public-smoke.png')})],
 districts:[entry('district-tour',['--utility-only']),entry('district-tour')],
 recovery:[entry('graphics-retirement-browser',[],{PZ_GRAPHICS_REPORT:reports['graphics-recovery']}),entry('release-browser',['candidate'],{PZ_TEST_FAIL_ASSET:'first-native',PZ_REPORT:reports.release})],
 persistence:[entry('reliability-browser',[],{PZ_RELIABILITY_RENDERER:'webgl2',PZ_RELIABILITY_AUTOSAVE:'1',PZ_RELIABILITY_REPORT:reports.reliability}),entry('stream-roundtrip-browser',[],{PZ_STREAM_REPORT:reports.stream})],
 gameplay:[entry('gameplay-lifecycle-browser',[],{PZ_GAMEPLAY_REPORT:reports.gameplay}),entry('district-gameplay',[],{PZ_DISTRICT_REPORT:reports['district-gameplay']})],
 presentation:[entry('presentation-ui-browser',[],{PZ_UI_REPORT:reports.ui}),entry('presentation-tour',[],{PZ_PRESENTATION_OUT:path.join(out,'presentation')}),{name:'compare-presentation-baseline',args:['tools/qa/compare-presentation-baseline.mjs'],env:{}}],
 performance:[entry('engine-profile',['dist'],{PZ_PROFILE_OUTPUT:reports.profile,PZ_PROFILE_FRAMES:'12',PZ_PROFILE_WARMUP:'8',PZ_SOFTWARE_GL:'1',PZ_PROFILE_QUALITY:'low'}),{name:'check-profile-report',args:['tools/qa/check-profile-report.mjs',reports.profile],env:{}}]
};
const group=process.argv[2];
if(!Object.hasOwn(gates,group))throw Error('Unknown release gate '+group);
await fs.mkdir(out,{recursive:true});
const rows=[];
for(const [i,job] of gates[group].entries()){
 const log=path.join(out,group+'-'+i+'-'+job.name+'.log'),stream=createWriteStream(log),started=Date.now();
 console.log('START',job.name,job.args.slice(1).join(' '));
 const result=await new Promise(resolve=>{
  const child=spawn(process.execPath,job.args,{cwd:root,env:{...process.env,...job.env},stdio:['ignore','pipe','pipe']});
  let timedOut=false;const timer=setTimeout(()=>{timedOut=true;child.kill('SIGTERM');},25*60*1000);
  for(const pipe of [child.stdout,child.stderr])pipe.on('data',chunk=>{stream.write(chunk);process.stdout.write(chunk);});
  child.once('error',error=>{clearTimeout(timer);resolve({exitCode:null,error:error.message,timedOut});});
  child.once('close',(code,signal)=>{clearTimeout(timer);resolve({exitCode:code,signal,timedOut});});
 });
 stream.end();await finished(stream);
 const row={name:job.name,args:job.args,elapsedMs:Date.now()-started,...result,passed:result.exitCode===0&&!result.timedOut};
 rows.push(row);console.log(row.passed?'PASS':'FAIL',job.name);
 await fs.writeFile(path.join(out,group+'-gates.json'),JSON.stringify({group,rows},null,2)+'\n');
}
if(rows.some(r=>!r.passed))process.exitCode=1;
