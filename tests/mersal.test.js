import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {relay} from '../mersal/relay.mjs'
test('Opt-outs need POST. No token in read-only GETs. Form key cannot read events.',async t=>{
 const read='a'.repeat(40),write='b'.repeat(40),server=relay({file:':memory:',read,write})
 server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close())
 const base='http://127.0.0.1:'+server.address().port,token='c'.repeat(40),link=base+'/unsub/'+token
 const headers=key=>({authorization:'Bearer '+key,'content-type':'application/json'})
 const list=(key=read,after=0)=>fetch(base+'/events?after='+after,{headers:headers(key)})
 assert.equal((await list(write)).status,401)
 assert.equal((await fetch(link)).status,200)
 assert.deepEqual(await (await list()).json(),[])
 for(const body of [new URLSearchParams('List-Unsubscribe=One-Click'),new FormData()]){
 body.set('List-Unsubscribe','One-Click')
 assert.equal((await fetch(link,{method:'POST',body})).status,200)
 }
 assert.deepEqual(await (await list()).json(),[{id:1,token,kind:'unsubscribe'}])
 for(const key of [read,write])assert.equal((await fetch(base+'/form',{method:'POST',headers:headers(key),body:JSON.stringify({email:'hello@example.test',kind:'unsubscribe',token})})).status,key===write?202:401)
 const more=await (await list(read,1)).json()
 assert.equal(more.length,1);assert.equal(more[0].kind,'form');assert.equal(more[0].token,undefined)
})

import {catalog,discover,setupGuide} from '../src/catalog.js'
import {executorFor,localCode} from '../src/code.js'
test('Code Mode can draft locally and requires explicit desktop handoff remotely',async()=>{
 const seen=[],actions=catalog(null,(op,args)=>{seen.push(op);return {op,args}})
 const code='async () => codemode.draft_campaign({name:"Trip",group:"A",steps:[{subject:"Feedback",body:"Hello {{name}}"}]})'
 const result=await localCode(actions)(code)
 assert.equal(result.op,'draft')
 const names=discover(actions,'mersal').actions.map(x=>x.name)
 assert.equal(names.length,49)
 for(const op of ['approve','send','settings','cleanup','block','remove_invalid_email'])assert.ok(!names.includes(op))
 await assert.rejects(localCode(actions)('async () => codemode.approve({})'))
 const remote=await executorFor(actions,true).execute(code,[{name:'codemode',fns:{setup_guide:()=>setupGuide}}])
 assert.equal(remote.result.executed,false);assert.equal(remote.result.process.stdin,code)
 assert.deepEqual(seen,['draft'])
})

test('filtered imports abort on changed totals and preserve address evidence',async()=>{
 const request={id:2,total:1,group:'Approved',grades:['ready'],confirm:true};
 let people=[{name:'Example',person:'Alex',email:'alex@example.test',marks:[{id:'person',score:86}]}],seen;
 const actions=catalog({status:async()=>({state:'done'}),all:async()=>people},(op,x)=>{seen=x;return {ok:true}});
 const action=actions.import_filtered_group;
 await assert.rejects(action.execute({...request,total:2}));
 assert.equal(seen,undefined);
 assert.equal((await action.execute(request)).ok,true);
 assert.equal(seen.action,'import');
 assert.match(seen.args.csv,/alex@example.test/);
 assert.match(seen.args.csv,/"86"/);
});

test('WhatsApp can be proposed or inspected, never sent or authorized through the agent',async()=>{
 const calls=[]
 const actions=catalog(null,(op,args)=>{calls.push([op,args]);return {op,args}})
 const message={order:7,name:'Travel',body:'Hi {{name}}, can I share our rates?'}
 const draft=actions.prepare_whatsapp_campaign
 assert.equal(draft.mode,'review')
 assert.throws(()=>draft.execute({...message,consent:true}))
 assert.throws(()=>draft.execute({...message,people:['+12025550110']}))
 await draft.execute(message)
 await actions.whatsapp_queue.execute({})
 assert.deepEqual(calls,[['agent_prepare',{action:'whatsapp',args:message}],['wa_status',{}]])
 for(const k of ['wa_sent','wa_open','wa_queue','send_whatsapp'])assert.equal(actions[k],undefined)
})
