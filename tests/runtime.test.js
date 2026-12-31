import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtemp,writeFile,readdir,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {releaseURL} from '../src/runtime.js';
const manifest=JSON.parse(await readFile(new URL('../src/engines.json',import.meta.url)));
test('separate digest for every supported native runtime',()=>{
  const platforms=['darwin-arm64','darwin-x64','linux-arm64','linux-x64','win32-x64'];
  const hashes=new Set();
  for(const p of platforms){
    const item=manifest.assets[p];
    assert.equal(item.name,'kashaf-engine-'+manifest.version+'-'+p+'.tgz');
    assert.match(item.sha256,/^[a-f0-9]{64}$/);
    hashes.add(item.sha256);
  }
  assert.equal(hashes.size,platforms.length);
});
test('installer refuses a modified engine and leaves no partial installation',async t=>{
  if(!manifest.assets[process.platform+'-'+process.arch])return t.skip('No native release for this runner');
  const dir=await mkdtemp(join(tmpdir(),'kashaf-installer-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const file=join(dir,'broken.tgz'), home=join(dir,'home');
  await writeFile(file,'corrupt input');
  const program=fileURLToPath(new URL('../src/cli.js',import.meta.url));
  await assert.rejects(promisify(execFile)(process.execPath,[program,'install',file],{env:{...process.env,KASHAF_HOME:home}}),/checksum mismatch/);
  assert.deepEqual(await readdir(home),[]);
});

test('only a GitHub checkout can infer a release URL and no user details are forwarded',()=>{
  const url='https://github.com/Example/kashaf/releases/download/v'+manifest.version+'/';
  assert.equal(releaseURL('git@github.com:Example/kashaf.git'),url);
  assert.equal(releaseURL('https://github.com/Example/kashaf'),url);
  assert.equal(releaseURL('https://github.com.example.org/Example/kashaf'),null);
  assert.equal(releaseURL('https://token@github.com/Example/kashaf.git'),null);
});
