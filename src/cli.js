#!/usr/bin/env node
import {mersal,startMersal,installMersal} from './mersal.js';
import {writeFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {local,formatLeads} from './sdk.js';
import {setup,open,ensure} from './runtime.js';
const usage=`OpenSiraj MCP · Kashaf + Mersal
  opensiraj mersal
  opensiraj install [engine.tgz] | update [engine.tgz] | doctor | open | mcp | run (Code Mode from stdin)
  opensiraj resume 1 --add 100 --add-mb 30
  opensiraj leads 1 --signals ads,hiring --score company:ge:90
  opensiraj preview --trade "dental clinics" --in Dubai
  opensiraj search --trade dentist --in London [--sells "marketing services"] [--limit 25] [--mb 30] [--phone]
  opensiraj status ID | stop ID | resume ID [--limit 50] [--mb 60]
  opensiraj leads ID [--grades full,ready,call] | evidence COMPANY_ID
  opensiraj export ID --format csv|json --out FILE [--grades full,ready,call]

Repeat --trade and --in for more. Searches use this device and its internet connection to reach map services and public websites.
Local operations prepare the proprietary engine and browser automatically.`;
const string={type:'string'},many={...string,multiple:true};
try {
  const {values:v,positionals:[command,id]}=parseArgs({allowPositionals:true,options:{in:many,trade:many,except:many,limit:string,mb:string,phone:{type:'boolean'},sells:string,grades:string,signals:string,score:many,add:string,'add-mb':string,out:string,format:string,help:{type:'boolean'}}});
  const api=await local();
  const emit=x=>console.log(JSON.stringify(x,null,2));
  const limits={limit:v.limit===undefined?undefined:Number(v.limit),megabytes:v.mb===undefined?undefined:Number(v.mb)};
  const filter={id:Number(id),grades:v.grades?.split(','),signals:v.signals?.split(','),scores:v.score?.map(rule=>{
    const [key,op,n,...extra]=rule.split(':');
    if(extra.length || !n)throw Error('Use --score company:ge:90');
    return {key,op,value:Number(n)};
  })};
  if(!command || v.help) console.log(usage);
  else switch(command){
    case 'run':{
      const {localCode}=await import('./code.js');
      const {catalog}=await import('./catalog.js');
      let code='';
      process.stdin.setEncoding('utf8');
      for await(const chunk of process.stdin){
        code+=chunk;
        if(code.length>24576)throw Error('Code too long');
      }
      emit(await localCode(catalog(api,mersal))(code));break;
    }
    case 'mcp':await import('./server.js');break;
    case 'install':case 'update':console.log('Installed Kashaf', (await setup(id)).binary);console.log('Installed Mersal',await installMersal());break;
    case 'mersal-start':await startMersal();break;
    case 'mersal':emit(await mersal('open'));break;
    case 'open': await open(api);break;
    case 'doctor':emit(await ensure(api));break;
    case 'search':case 'preview':
      if(!v.trade?.length || !v.in?.length)throw Error('Supply --trade and --in');
      emit(await api[command]({trades:v.trade,places:v.in,except:v.except,phone_ok:v.phone,sells:v.sells,signals:filter.signals,...limits}));break;
    case 'status':case 'stop':case 'evidence':emit(await api[command](Number(id)));break;
    case 'resume':emit(await api.resume(Number(id),{...limits,add:v.add&&Number(v.add),add_mb:v['add-mb']&&Number(v['add-mb'])}));break;
    case 'leads':emit(await api.leads({...filter,limit:limits.limit}));break;
    case 'export':{
      if(!v.out) throw Error('Choose a new file with --out');
      const rows=await api.all(filter);
      await writeFile(v.out,formatLeads(rows,v.format||'csv'),{flag:'wx',mode:0o600});
      console.log(rows.length,'leads exported');break;
    }
    default:throw Error(usage);
  }
}catch(e){console.error(e.message);process.exitCode=1;}
