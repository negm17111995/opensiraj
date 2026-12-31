import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {catalog,discover,setupGuide,download,version} from '../src/catalog.js';
import {executorFor,localCode} from '../src/code.js';

test('portable Code Mode discovers every action and executes a dependent order',async()=>{
  const seen=[];
  const actions=catalog({
    search:async opts=>{seen.push(opts);return {id:77}},
    status:async id=>({id,state:'running'})
  });
  assert.equal(discover(actions,'').actions.length,18);
  assert.equal(discover(actions,'دليل').actions.length,18);
  assert.ok(discover(actions,'evidence').actions.some(a=>a.name==='get_lead_evidence'));
  const run=localCode(actions);
  assert.equal((await run('async () => codemode.list_tools({})')).product,'OpenSiraj MCP');
  assert.equal(discover(actions,'kashaf').actions.length,10);
  const result=await run('async () => {const x=await codemode.search_businesses({trades:["عيادات أسنان"],places:["Cairo"]});return await codemode.get_search_status({id:x.id})}');
  assert.deepEqual(result,{id:77,state:'running'});
  assert.equal(seen[0].trades[0],'عيادات أسنان');
  assert.deepEqual(await run('async () => codemode.setup_guide({})'),setupGuide);
});
test('full validation happens before any state change',async()=>{
  let calls=0;
  const run=localCode(catalog({stop:async()=>{calls++;return {id:1}}}));
  const start='async () => {const x=await codemode.stop_search({id:1});return ';
  for(const tail of [
    'process.env','codemode.__proto__({})','codemode.constructor({})','codemode["get_leads"]({id:1})',
    'codemode.get_leads({id:1,limit:150})','codemode.stop_search({id:1})','codemode.get_leads({id:x.id})',
    'codemode.get_leads({id:1,__proto__:{}})','codemode.get_leads({id:1,id:2})','fetch("https://example.org")',
    'codemode.get_leads({id:1,words:"a".repeat(5000)})','codemode.get_leads({id:1,extra:true})'
  ])await assert.rejects(run(start+tail+'}'));
  await assert.rejects(run('async () => { while(true){} }'));
  await assert.rejects(run('a'.repeat(4097)));
  assert.equal(calls,0);
});
test('a remote native request is a transparent handoff and cannot control the command',async()=>{
  const actions=catalog(null);
  const providers=[{name:'codemode',fns:{setup_guide:actions.setup_guide.execute}}];
  const code='async () => codemode.preview_search({trades:["$(echo test)"],places:["Cairo"]})';
  const {result}=await executorFor(actions,true).execute(code,providers);
  assert.equal(result.executed,false);
  assert.equal(result.process.stdin,code);
  assert.deepEqual(result.process.args,['--yes','--ignore-scripts',download,'run']);
  assert.equal(result.process.command,'npx');
  assert.equal(result.steps[0].args.trades[0],'$(echo test)');
});
test('release links, CLI and MCP launchers agree',async()=>{
  const json=async path=>JSON.parse(await readFile(new URL(path,import.meta.url)));
  assert.deepEqual(await json('../examples/mcp.json'),setupGuide.localMcp);
  assert.equal((await json('../package.json')).version,version);
  assert.equal((await json('../src/engines.json')).base+'opensiraj-'+version+'.tgz',download);
});
