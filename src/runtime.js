import { createHash } from 'node:crypto';
import { spawn,execFile } from 'node:child_process';
import { existsSync,createReadStream,createWriteStream } from 'node:fs';
import { readFile,mkdir,mkdtemp,rename,rm,copyFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname,join,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { pipeline } from 'node:stream/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { x } from 'tar';

const root=fileURLToPath(new URL('../',import.meta.url));
const info=JSON.parse(await readFile(new URL('./engines.json',import.meta.url),'utf8'));
// Windows on Arm runs programs made for x64.
const platform=process.platform==='win32'?'win32-x64':process.platform+'-'+process.arch;
const asset=info.assets[platform];
const store=resolve(process.env.KASHAF_HOME || join(homedir(),'.opensiraj','kashaf'));
const target=join(store,info.version+'-'+platform+'-'+(asset?.sha256.slice(0,12) || 'local'));
const exe=process.platform==='win32'?'kashaf.exe':'kashaf';
const relative=join('Contents','MacOS',exe);
const companion=join('Contents','Resources','.extra', process.platform==='win32'?'eye.exe':'eye');
const installed=()=>existsSync(join(target,relative)) && existsSync(join(target,companion));
const run=(program,args,env=process.env)=>new Promise((ok,fail)=>{
  const child=spawn(program,args,{stdio:['ignore',2,2],windowsHide:true,env});
  child.once('error',fail);
  child.once('exit',code=>code===0?ok():fail(Error('Local process exited with code '+code)));
});
export async function checksum(path) {
  const hash=createHash('sha256');
  for await (const data of createReadStream(path)) hash.update(data);
  return hash.digest('hex');
}
// A GitHub checkout can locate its own release assets without a fixed owner or any hosted API.
export function releaseURL(origin) {
  const m=/^(?:https:\/\/github\.com\/|git@github\.com:)([a-z0-9_-]+)\/([a-z0-9_][.a-z0-9_-]*?)(?:\.git)?\/?$/i.exec(origin.trim());
  return m ? 'https://github.com/'+m[1]+'/'+m[2]+'/releases/download/v'+info.version+'/' : null;
}
async function fromCheckout(){
  if(!existsSync(join(root,'.git')))return null;
  const origin=await new Promise(done=>execFile('git',['config','--local','--get','remote.origin.url'],{cwd:root,timeout:3000,windowsHide:true},(err,text)=>done(err?'':text)));
  return releaseURL(origin);
}
export async function install(file) {
  if (!asset) throw Error('No packaged OpenSiraj engine for '+platform+'. Set KASHAF_ENGINE to a compatible local binary.');
  if (installed() && !file) return join(target,relative);
  await mkdir(store,{recursive:true,mode:0o700});
  const dir=await mkdtemp(join(store,'.install-'));
  try {
    const archive=join(dir,'engine.tgz');
    const local=file || [process.env.KASHAF_BUNDLE_DIR && join(process.env.KASHAF_BUNDLE_DIR,asset.name),join(root,'..','engines',asset.name),join(root,'engines',asset.name),join(process.cwd(),asset.name)].find(f=>f && existsSync(f));
    if(local) await copyFile(local,archive);
    else {
      const base=process.env.KASHAF_RELEASE_URL || info.base || await fromCheckout();
      if(!base) throw Error('Download the matching engine from the same release and run opensiraj install '+asset.name);
      const url=new URL(asset.name,base.replace(/\/?$/,'/'));
      if(url.protocol!=='https:') throw Error('Engine downloads require HTTPS');
      console.error('Downloading Kashaf Engine from '+url.hostname);
      const response=await fetch(url,{signal:AbortSignal.timeout(300000)});
      if(!response.ok || !response.body || new URL(response.url).protocol!=='https:') throw Error('Could not retrieve engine');
      await pipeline(response.body,createWriteStream(archive,{flags:'wx'}));
    }
    if(await checksum(archive)!==asset.sha256) throw Error('Engine checksum mismatch. No installation was made.');
    const unpacked=join(dir,'runtime');
    await mkdir(unpacked,{mode:0o700});
    await x({cwd:unpacked,file:archive,strict:true,preservePaths:false,filter:path=>path.startsWith('Contents/')||path==='Contents'||path==='NOTICE.txt'});
    for (const path of [relative,companion,'Contents/Resources/settings.json','Contents/Resources/postgres/bin/'+(process.platform==='win32'?'postgres.exe':'postgres')]) {
      if(!existsSync(join(unpacked,path))) throw Error('Incomplete engine package');
    }
    try { await rename(unpacked,target); } catch(e) {if (!installed()) throw e;}
    return join(target,relative);
  } finally {await rm(dir,{recursive:true,force:true});}
}

// Choose the browser before launching the engine. Never retry a refused search with another browser.
async function browser(binary) {
  if (process.env.EYE_BROWSER) return process.env.EYE_BROWSER;
  const candidates = process.platform==='darwin'
    ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',join(dirname(binary),'../Resources/.extra/runtime/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing')]
    : process.platform==='win32'
    ? [process.env.PROGRAMFILES,process.env['PROGRAMFILES(X86)'],process.env.LOCALAPPDATA].filter(Boolean).map(p=>join(p,'Google/Chrome/Application/chrome.exe'))
    : ['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'];
  const found=candidates.find(p=>existsSync(p));
  if(found)return found;
  const {chromium}=await import('playwright-core');
  const path=chromium.executablePath();
  if(!existsSync(path)){
    console.error('Installing a local Chromium runtime for local browsing.');
    const pkg=createRequire(import.meta.url).resolve('playwright-core/package.json');
    await run(process.execPath,[join(dirname(pkg),'cli.js'),'install','--no-shell','--no-remove','chromium']);
  }
  if(!existsSync(path))throw Error('Chromium unavailable on '+platform);
  return path;
}
export async function setup(file) {
  const binary=process.env.KASHAF_ENGINE && !file ? resolve(process.env.KASHAF_ENGINE) : await install(file);
  if(!existsSync(binary)) throw Error('Engine executable not found');
  const env={...process.env,KASHAF_NODE:process.execPath,KASHAF_MERSAL_CLI:join(root,'src','cli.js'),KASHAF_UI:join(root,'ui'),EYE_BROWSER:await browser(binary)};
  return {binary,env};
}
function compatible(data) {
  if (data.version && data.version!==info.version) throw Error('A different Kashaf version is running. Close the old engine or choose another KASHAF_PORT.');
  return data;
}
let starting;
export async function ensure(client) {
  try {return compatible(await client.capabilities());} catch(err) {
    if(err.cause?.code!=='ECONNREFUSED')throw err;
  }
  if(!starting) starting=(async()=>{
    const {binary,env}=await setup();
    const data=process.env.KASHAF_DATA?['--data',resolve(process.env.KASHAF_DATA)]:[];
    const child=spawn(binary,[...data,'serve','--while-needed','--port',String(client.port)],{env,windowsHide:true,detached:true,stdio:'ignore'});
    let failure;
    child.once('error',e=>failure=e);
    child.unref();
    for(let i=0;i<450;i++){
      if(failure)throw failure;
      await sleep(200);
      try{return compatible(await client.capabilities());}catch(e){
        if(e.cause?.code!=='ECONNREFUSED')throw e;
        if(child.exitCode!=null || child.signalCode)throw Error('Kashaf stopped during startup. Check PostgreSQL, browser prerequisites and the data directory.');
      }
    }
    throw Error('Local engine startup timed out');
  })().finally(()=>{starting=undefined});
  return starting;
}
export async function open(client,fragment='') {
  await ensure(client);
  const dashboard=client.origin+'/'+fragment;
  await run(process.platform==='win32'?'explorer.exe':process.platform==='darwin'?'open':'xdg-open',[dashboard]);
  return {dashboard};
}
