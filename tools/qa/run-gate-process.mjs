import {spawn} from 'node:child_process';

// Keep the browser process tree in its own process group on Unix CI. Timeouts
// are failures even when the child handles TERM and exits successfully.
export function runGateProcess(command,args,{cwd,env,timeoutMs=25*60*1000,graceMs=5000,drainMs=5000,onOutput=()=>{}}={}){
 return new Promise(resolve=>{
  const group=process.platform!=='win32';
  const child=spawn(command,args,{cwd,env,detached:group,stdio:['ignore','pipe','pipe']});
  let timedOut=false,done=false,deadline,escalation,drain;
  const terminationErrors=[];
  const signal=s=>{
   try{if(group&&child.pid)process.kill(-child.pid,s);else child.kill(s);}
   catch(error){if(error.code!=='ESRCH')terminationErrors.push(error.message);}
  };
  const finish=result=>{
   if(done)return;done=true;clearTimeout(deadline);clearTimeout(escalation);clearTimeout(drain);
   resolve({...result,timedOut,terminationErrors});
  };
  child.stdout.on('data',onOutput);child.stderr.on('data',onOutput);
  child.once('error',error=>finish({exitCode:null,error:error.message}));
  child.once('close',(code,reason)=>{if(timedOut)signal('SIGKILL');finish({exitCode:code,signal:reason});});
  deadline=setTimeout(()=>{
   timedOut=true;signal('SIGTERM');
   escalation=setTimeout(()=>{
    signal('SIGKILL');
    drain=setTimeout(()=>{
     // A descendant holding a pipe must not prevent the failure report.
     child.stdout.destroy();child.stderr.destroy();child.unref();
     finish({exitCode:null,error:'Timed out waiting for process shutdown'});
    },drainMs);
   },graceMs);
  },timeoutMs);
 });
}
