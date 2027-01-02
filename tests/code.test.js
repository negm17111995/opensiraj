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
  assert.equal(discover(actions,'').actions.length,76);
  assert.equal(discover(actions,'nothing-like-it').actions.length,76);
  assert.ok(discover(actions,'evidence').actions.some(a=>a.name==='get_lead_evidence'));
  const run=localCode(actions);
  assert.equal((await run('async () => codemode.list_tools({})')).product,'OpenSiraj MCP');
  assert.equal(discover(actions,'kashaf').actions.length,25);
  const result=await run('async () => {const x=await codemode.search_businesses({trades:["cafés"],places:["London"]});return await codemode.get_search_status({id:x.id})}');
  assert.deepEqual(result,{id:77,state:'running'});
  assert.equal(seen[0].trades[0],'cafés');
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
  await assert.rejects(run('a'.repeat(24577)));
  assert.equal(calls,0);
});
test('a remote native request is a transparent handoff and cannot control the command',async()=>{
  const actions=catalog(null);
  const providers=[{name:'codemode',fns:{setup_guide:actions.setup_guide.execute}}];
  const code='async () => codemode.preview_search({trades:["$(echo test)"],places:["Dubai"]})';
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

test('a draft ID can feed a read but cannot authorize delivery or transfer message contents', async()=>{
  const draft='a'.repeat(40);
  const seen=[];
  const actions=catalog(null,(op,input)=>{
    seen.push([op,input]);
    if(op==='draft')return {draft};
    assert.equal(input.args.id,draft);
    return {campaigns:[{id:draft,state:'draft'}]};
  });
  const run=localCode(actions);
  const start='async () => { const x=await codemode.draft_campaign({name:"Sample", group:"Selected", steps:[{subject:"Hello",body:"Question?"}]}); return ';
  assert.equal((await run(start+'codemode.campaign_details({id:x.draft})}')).state,'draft');
  for(const end of ['codemode.campaign_details({id:x.body})','codemode.archive_campaign({id:x.draft})','codemode.campaign_details({id:x.id})'])
    await assert.rejects(run(start+end+'}'));
  assert.equal(seen.length,2);
});
test('mail setup and launching require human review. No secret or approval arguments',async()=>{
  const seen=[],id='a'.repeat(40);
  const run=localCode(catalog(null,(op,x)=>{seen.push(op);return {op,...x,executed:false}}));
  const call=(name,args)=>run('async () => codemode.'+name+'('+JSON.stringify(args)+')');
  const r=await call('configure_mail',{from:'demo@example.test',port:587,daily:50,gap:120,selector:'mail',brand:'Example'});
  assert.equal(r.op,'agent_prepare');
  assert.equal(r.executed,false);
  assert.equal((await call('request_campaign_launch',{id,revision:id})).action,'approve');
  for(const arg of [{daily:0},{port:25},{gap:1},{smtp_password:'invalid'},{reoon_key:'invalid'},{relay_token:'invalid'},{op:'approve'}])
    await assert.rejects(call('configure_mail',arg));
  await assert.rejects(call('request_campaign_launch',{id,revision:id,authorized:true}));
  await assert.rejects(run('async () => {const r=await codemode.configure_mail({});return codemode.list_tools({})}'));
  assert.deepEqual(seen,['agent_prepare','agent_prepare']);
});
test('remote requests for changes only return a fixed GitHub handoff',async()=>{
  const actions=catalog(null);
  const code='async () => codemode.configure_mail({daily:20})';
  const {result}=await executorFor(actions,true).execute(code,[{name:'codemode',fns:{setup_guide:actions.setup_guide.execute}}]);
  assert.equal(result.executed,false);
  assert.equal(result.process.stdin,code);
  assert.equal(result.process.args.at(-2),download);
  assert.equal(result.process.args.at(-1),'run');
});
