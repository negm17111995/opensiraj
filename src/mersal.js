// Reviews are opened and confirmed in Mersal. Never acquire or forward a page key.
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {readFile,writeFile,mkdir,chmod,rename,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';
import {createHash,randomUUID} from 'node:crypto';

const manifest=JSON.parse(await readFile(new URL('./mersal.json',import.meta.url),'utf8'));
// Windows on Arm runs programs made for x64.
const platform=process.platform==='win32'?'win32-x64':process.platform+'-'+process.arch;
const root=fileURLToPath(new URL('../',import.meta.url));
const home=()=>resolve(process.env.MERSAL_HOME||join(homedir(),'.opensiraj','mersal'));
export async function installMersal(){
  if(process.env.MERSAL_ENGINE)return resolve(process.env.MERSAL_ENGINE);
  const a=manifest.assets[platform];
  if(!a)throw Error('Mersal is not packaged for '+platform);
  const dir=join(home(),'bin'), file=join(dir,a.name);
  const check=buf=>buf.length===a.size&&createHash('sha256').update(buf).digest('hex')===a.sha256;
  if(existsSync(file)&&check(await readFile(file)))return file;
  const source=[process.env.MERSAL_BUNDLE_DIR,join(root,'..','engines'),join(root,'..','exports','engines'),join(root,'engines')].filter(Boolean).map(f=>join(f,a.name)).find(f=>existsSync(f));
  let data;
  if(source)data=await readFile(source);
  else {
    const res=await fetch(manifest.base+a.name,{signal:AbortSignal.timeout(120000)});
    if(!res.ok||Number(res.headers.get('content-length'))!==a.size)throw Error('Mersal download failed. Verify the release asset.');
    data=Buffer.from(await res.arrayBuffer());
  }
  if(!check(data))throw Error('Mersal integrity check failed');
  await mkdir(dir,{recursive:true,mode:0o700});
  const tmp=file+'.'+randomUUID();
  try {
    await writeFile(tmp,data,{flag:'wx',mode:0o700});
    await chmod(tmp,0o700);await rename(tmp,file);
  }finally{await rm(tmp,{force:true})}
  return file;
}
let starting;
let origin;
async function health(){
  // It writes the port it answers on into its folder: another program may hold the usual one.
  const kept=process.env.MERSAL_PORT||(await readFile(join(home(),'port'),'utf8').catch(()=>''))||4749;
  const port=Number(kept);
  if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid MERSAL_PORT');
  const at='http://127.0.0.1:'+port;
  const h=await fetch(at+'/health',{redirect:'error',signal:AbortSignal.timeout(3000)}).then(r=>r.json()).catch(()=>null);
  if(h?.product!=='Mersal')return false;
  if(h.version!==manifest.engine)throw Error('Another version of Mersal is open. Quit it, then try again.');
  const page=await fetch(at+'/',{redirect:'error',signal:AbortSignal.timeout(3000)}).then(r=>r.text());
  if(!page.includes('<title>Mersal by OpenSiraj</title>')||!page.includes('lang="en"')) throw Error('Quit the older Mersal app, then try again.');
  origin=at;
  return true;
}
export async function startMersal(){
  if(await health())return;
  const binary=await installMersal();
  // Mersal finds Kashaf by itself. It is told where only when this one keeps its own folder.
  const env={...process.env,MERSAL_HOME:home()};
  env.KASHAF_PORT??='4748';
  const child=spawn(binary,[],{detached:true,windowsHide:true,stdio:'ignore',env});
  let failure;
  child.on('error',e=>failure=e);child.unref();
  for(let i=0;i<120;i++){
    if(failure)throw failure;
    await sleep(250);
    if(await health())return;
    if(child.exitCode!=null||child.signalCode)break;
  }
  throw Error('Mersal could not start. Close any other copy of it, then try again.');
}
export async function mersal(op,args={}){
  if(!['status','draft','inbox','reply','meeting','import','open','agent_read','agent_manage','agent_prepare','wa_status'].includes(op))throw Error('Review this action in Mersal');
  if(!starting)starting=startMersal().finally(()=>{starting=undefined});
  await starting;
  if(op==='open'){
    const exe=process.platform==='win32'?'explorer.exe':process.platform==='darwin'?'open':'xdg-open';
    await new Promise((yes,no)=>{
      const child=spawn(exe,[origin],{windowsHide:true,stdio:'ignore'});
      child.once('error',no);child.once('close',code=>code===0?yes():no(Error('Open '+origin+' in your browser')));
    });
    return {dashboard:origin+'/'};
  }
  if(op==='import'||(args.action==='whatsapp' && args.args?.order)||['orders','cleanup','seek'].includes(args.action)){
    const {local}=await import('./sdk.js');
    const {ensure}=await import('./runtime.js');
    await ensure(await local());
  }
  const r=await fetch(origin+'/api',{method:'POST',redirect:'error',headers:{origin,'content-type':'application/json'},body:JSON.stringify({...args,op}),signal:AbortSignal.timeout(60000)});
  const result=await r.json();
  if(!r.ok)throw Error(result.error||'Mersal operation failed');
  if(op==='agent_prepare'){
    const u=new URL(result.review);
    if(u.origin!==origin || !/^#agent\/[a-f0-9]{40}$/.test(u.hash))throw Error('Unexpected review link.');
    return {...result,review:origin+'/'+u.hash,expires_in_seconds:600,
      next:'Give this link to the user for local review. Do not open it with automation. Check status afterward.'};
  }
  if(result.review)result.review=origin+'/';
  if(result.url)result.url=origin+'/';
  return result;
}
