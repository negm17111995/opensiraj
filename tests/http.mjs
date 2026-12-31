// Explicit smoke test. Does not launch a local process or start an external search.
import assert from 'node:assert/strict';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {launch,version} from '../src/catalog.js';

const url=new URL(process.argv[2] || 'http://127.0.0.1:8787/mcp');
const client=new Client({name:'opensiraj-smoke',version});
try{
  await client.connect(new StreamableHTTPClientTransport(url));
  assert.equal(client.getServerVersion().title,'OpenSiraj MCP');
  assert.deepEqual((await client.listTools()).tools.map(t=>t.name),['search','execute']);
  const request=(name,args)=>client.callTool({name,arguments:args});
  const ask=async(name,args)=>{
    const response=await request(name,args);
    assert.ok(!response.isError,response.content[0].text.slice(0,150));
    return JSON.parse(response.content[0].text);
  };
  const catalog=await ask('search',{});
  assert.equal(catalog.product,'OpenSiraj MCP');
  assert.ok(catalog.available.includes('find_decision_makers'));
  const list=await ask('execute',{code:'async () => codemode.list_tools({})'});
  assert.ok(list.tools.some(t=>t.id==='kashaf'));
  const setup=await ask('execute',{code:'async () => codemode.setup_guide({})'});
  assert.deepEqual(setup.localMcp.mcpServers.opensiraj,launch);
  const code='async () => codemode.preview_search({trades:["عيادات أسنان"],places:["Cairo"]})';
  const plan=await ask('execute',{code});
  assert.equal(plan.state,'local_execution_required');
  assert.equal(plan.executed,false);
  assert.deepEqual(plan.process,{command:launch.command,args:[...launch.args,'run'],stdin:code});
  assert.equal((await request('execute',{code:'async () => globalThis.process'})).isError,true);
  assert.equal((await fetch(url,{method:'POST',headers:{origin:'https://other.example'}})).status,403);
  assert.equal((await fetch(url,{headers:{accept:'text/event-stream'}})).status,405);
  console.log('OpenSiraj MCP handshake, discovery, Code Mode, local handoff and request controls passed.');
}finally{
  await client.close();
}
