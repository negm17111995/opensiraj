import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import {Kashaf,formatLeads} from '../src/sdk.js';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
const entry=fileURLToPath(new URL('../src/server.js',import.meta.url));
test('quotes CSV and neutralizes spreadsheet formulas while preserving Unicode JSON',()=>{
  const rows=[{name:' =2+3',email:'x@sample.test',person:'Dr. "José"',phone:'+20123',evidence:{mailbox_verified:false}}];
  const csv=formatLeads(rows,'csv');
  assert.match(csv,/"' =2\+3"/);
  assert.match(csv,/"Dr. ""José"""/);
  assert.match(csv,/"'\+20123"/);
  assert.deepEqual(JSON.parse(formatLeads(rows,'json')),rows);
  // Six separate answers about an address, and an empty one where nobody knows.
  const [head,line]=formatLeads([{fit:'First choice',marks:[{id:'valid',score:100},{id:'person',score:null},{id:'purpose',score:85}]}],'csv').trim().split('\r\n').map(l=>l.replaceAll('"','').split(','));
  const said=name=>line[head.indexOf(name)];
  assert.deepEqual(['fit','email_takes_mail','email_exists','email_of_person','email_suits_offer'].map(said),['First choice','100','','','85']);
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
  assert.equal(tools.tools.length,74);
  assert.ok(tools.tools.some(t=>t.name==='configure_mail'));
  const call=(name,args)=>client.callTool({name,arguments:args});
  assert.equal((await call('search_businesses',{places:['Dubai'],trades:['dentist'],limit:-4})).isError,true);
  assert.equal(calls.length,0);
  const ask={places:['Dubai'],trades:['cafés']};
  assert.match((await call('preview_search',ask)).content[0].text,/dentist/);
  const started=await call('search_businesses',ask);
  assert.equal(JSON.parse(started.content[0].text).id,12);
  assert.deepEqual(calls.find(([p])=>p==='/api/orders')[1],{trades:['dentist'],area:{countries:['EG']},want:25,megabytes:30,phone_is_enough:false,signals:[]});
  calls.length=0;
  await call('search_businesses',{...ask,sells:'marketing services'});
  assert.equal(calls.find(([p])=>p==='/api/orders')[1].sells,'marketing services');
  for(const name of ['stop_search','resume_search','get_search_status','get_leads','find_decision_makers'])assert.ok(!(await call(name,{id:12})).isError,name);
  assert.match((await call('export_leads',{id:12,format:'csv'})).content[0].text,/Sample/);
  assert.match((await call('get_lead_evidence',{company_id:7})).content[0].text,/proofs/);
  assert.equal((await call('get_search_status',{id:99})).isError,true);
});

test('additional leads preserve the search and email comparisons keep zero', async()=>{
  const client=new Kashaf();
  client.request=(path,body)=>({path,body});
  assert.equal(client.resume(3,{add:100}).body.add,100);
  assert.throws(()=>client.resume(3,{add:100,limit:200}));
  const {path}=await client.leads({id:3,signals:['ads','hiring'],scores:[{key:'company',op:'ge',value:90},{key:'person',op:'eq',value:0}]});
  const q=new URLSearchParams(path.split('?')[1]);
  assert.equal(q.get('signals'),'ads,hiring');
  assert.equal(q.get('scores'),'company:ge:90,person:eq:0');
  await assert.rejects(client.leads({id:3,scores:[{key:'valid',op:'gt',value:110}]}));
});

test('district lookup never broadens a selected district to its country', async()=>{
  const api=new Kashaf();
  api.request=async path=>path==='resolve'?{trades:[{id:'agency'}],area:{countries:['GB']}}:[{city:{id:-4,country:'GB',name:'Example'}}];
  const districts=[{query:'Example',id:-4}];
  assert.deepEqual((await api.preview({districts})).area,{countries:[],except:[],world:false,cities:[{id:-4,country:'GB',name:'Example'}]});
  await assert.rejects(api.preview({districts:[{query:'Other',id:-8}]}));
});
test('all-page Ready promotion uses the same filters and requires the exact reviewed count',async()=>{
  const client=new Kashaf();
  client.request=(path,body)=>({path,body});
  const q={id:4,grades:[],signals:['ads','hiring'],scores:[{key:'person',op:'gt',value:80}]};
  const found=await client.leads(q);
  await assert.rejects(client.ready(q));
  const promoted=await client.ready({...q,total:17,confirm:true});
  assert.equal(promoted.path,found.path.replace('leads?', 'leads/ready?'));
  assert.deepEqual(promoted.body,{total:17});
});
