import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import {Kashaf,formatLeads} from '../src/sdk.js';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
const entry=fileURLToPath(new URL('../src/server.js',import.meta.url));
test('quotes CSV and neutralizes spreadsheet formulas while preserving Unicode JSON',()=>{
  const rows=[{name:' =2+3',email:'x@sample.test',person:'د. "عمر"',phone:'+20123',evidence:{mailbox_verified:false}}];
  const csv=formatLeads(rows,'csv');
  assert.match(csv,/"' =2\+3"/);
  assert.match(csv,/"د. ""عمر"""/);
  assert.match(csv,/"'\+20123"/);
  assert.deepEqual(JSON.parse(formatLeads(rows,'json')),rows);
  assert.throws(()=>formatLeads(rows,'xls'));
});
test('SDK rejects invalid order IDs and budgets before making requests',async()=>{
  const api=new Kashaf();
  assert.throws(()=>api.status('../config'));
  await assert.rejects(api.search({limit:0}));
  await assert.rejects(api.leads({id:1,limit:300}));
  assert.throws(()=>new Kashaf({port:0}));
});
test('MCP handshake, validation and tools against a local test double',async t=>{
  const calls=[];
  const engine=createServer(async(req,res)=>{
    assert.equal(req.headers.origin,'http://'+req.headers.host);
    let raw=''; for await(const chunk of req)raw+=chunk;
    const input=raw?JSON.parse(raw):null;
    const {pathname,searchParams:q}=new URL(req.url,'http://localhost');
    calls.push([pathname,input]);
    const data={
      '/api/capabilities':{product:'Kashaf',protocol:1,extra:true},
      '/api/resolve':{trades:[{id:'dentist'}],area:{countries:['EG']}},
      '/api/orders':{id:12},'/api/orders/12':{state:'done'},
      '/api/orders/12/stop':{},'/api/orders/12/go':{},
      '/api/leads/7':{id:7,proofs:[]},
      '/api/leads':{total:1,leads:[{id:7,name:'Sample',grade:'ready'}]}
    }[pathname];
    if(pathname==='/api/leads') assert.equal(q.get('order'),'12');
    res.writeHead(data?200:404,{'content-type':'application/json'});
    res.end(JSON.stringify(data||{error:'missing order'}));
  });
  await new Promise(resolve=>engine.listen(0,'127.0.0.1',resolve));
  t.after(()=>engine.close());
  const port=engine.address().port;
  const client=new Client({name:'test-client',version:'1.0'});
  t.after(()=>client.close());
  await client.connect(new StdioClientTransport({command:process.execPath,args:[entry],env:{KASHAF_PORT:String(port)}}));
  const tools=await client.listTools();
  assert.equal(tools.tools.length,18);
  const call=(name,args)=>client.callTool({name,arguments:args});
  assert.equal((await call('search_businesses',{places:['Egypt'],trades:['dentist'],limit:-4})).isError,true);
  assert.equal(calls.length,0);
  const ask={places:['Egypt'],trades:['عيادات الأسنان']};
  assert.match((await call('preview_search',ask)).content[0].text,/dentist/);
  const started=await call('search_businesses',ask);
  assert.equal(JSON.parse(started.content[0].text).id,12);
  assert.deepEqual(calls.find(([p])=>p==='/api/orders')[1],{trades:['dentist'],area:{countries:['EG']},want:25,megabytes:30,phone_is_enough:false,signals:[]});
  for(const name of ['stop_search','resume_search','get_search_status','get_leads','find_decision_makers'])assert.ok(!(await call(name,{id:12})).isError,name);
  assert.match((await call('export_leads',{id:12,format:'csv'})).content[0].text,/Sample/);
  assert.match((await call('get_lead_evidence',{company_id:7})).content[0].text,/proofs/);
  assert.equal((await call('get_search_status',{id:99})).isError,true);
});
