// MIT. Run on your own host behind an HTTPS reverse proxy. No email credentials here.
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {timingSafeEqual} from 'node:crypto'
import {pathToFileURL} from 'node:url'
function authorized(req, secret) {
 const provided=Buffer.from(req.headers.authorization||'')
 const expected=Buffer.from('Bearer '+secret)
 return provided.length===expected.length && timingSafeEqual(provided,expected)
}
export function relay({file,read,write}){
 if(!file||!read||read.length<32||!write||write.length<32||write===read)throw Error('Set separate random read and form secrets of at least 32 characters')
 const db=new DatabaseSync(file)
 db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT,kind TEXT NOT NULL,payload TEXT NOT NULL,token TEXT UNIQUE)')
 const insert=db.prepare('INSERT OR IGNORE INTO events(kind,payload,token) VALUES(?,?,?)')
 const events=db.prepare('SELECT id,kind,payload FROM events WHERE id>? ORDER BY id ASC LIMIT 100')
 const server=createServer(async(req,res)=>{
 const end=(status,body='',type='text/plain')=>{
 res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'",'Referrer-Policy':'no-referrer'});res.end(body)
 }
 try{
 const url=new URL(req.url,'http://localhost'), path=url.pathname
 if(path==='/events'&&req.method==='GET'){
 if(!authorized(req,read))return end(401)
 const after=Number(url.searchParams.get('after'))
 if(!Number.isSafeInteger(after)||after<0)return end(400)
 return end(200,JSON.stringify(events.all(after).map(e=>({id:e.id,kind:e.kind,...JSON.parse(e.payload)}))),'application/json')
 }
 const match=/^\/unsub\/([0-9a-f]{40})$/.exec(path)
 if(match&&req.method==='GET')return end(200,'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Unsubscribe · OpenSiraj</title><h1>Unsubscribe</h1><form method="post"><input type="hidden" name="List-Unsubscribe" value="One-Click"><button>إلغاء الاشتراك · Unsubscribe</button></form>','text/html')
 if(req.method!=='POST'||(!match&&path!=='/form'))return end(404)
 if(!match&&!authorized(req,write))return end(401)
 let n=0;const chunks=[]
 for await(const chunk of req){if((n+=chunk.length)>12000)return end(413);chunks.push(chunk)}
 const body=Buffer.concat(chunks)
 const type=req.headers['content-type']||''
 if(match){
 if(!/^(application\/x-www-form-urlencoded|multipart\/form-data)(;|$)/i.test(type))return end(415)
 const data=await new Response(body,{headers:{'content-type':type}}).formData()
 if(data.get('List-Unsubscribe')!=='One-Click')return end(400)
 insert.run('unsubscribe',JSON.stringify({token:match[1]}),match[1])
 return end(200,'تم استلام طلب الإلغاء. Unsubscribe request recorded.')
 }
 if(!type.startsWith('application/json'))return end(415)
 const data=JSON.parse(body.toString('utf8'))
 const take=(field,max)=>typeof data[field]==='string'?data[field].trim().slice(0,max):''
 const email=take('email',255).toLowerCase()
 if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return end(400)
 insert.run('form',JSON.stringify({email,name:take('name',100),company:take('company',160),message:take('message',2000)}),null)
 end(202)
 }catch{if(!res.headersSent)end(400)}
 })
 server.on('close',()=>db.close())
 return server
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 process.umask(0o077)
 relay({file:process.env.MERSAL_RELAY_FILE||'mersal-relay.sqlite',read:process.env.MERSAL_RELAY_TOKEN,write:process.env.MERSAL_FORM_TOKEN}).listen(Number(process.env.PORT||8754),'127.0.0.1')
}
