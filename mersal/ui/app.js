const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const sections={home:'الرئيسية',contacts:'الجمهور',campaigns:'الحملات',inbox:'الردود',calendar:'المواعيد',settings:'الهوية والبريد'}
const terms={draft:'مسودة',paused:'متوقفة',running:'شغّالة',finished:'انتهت',pending:'في انتظار الفحص',syntax:'صيغة غير صالحة',mx:'النطاق يستقبل',nxdomain:'النطاق غير موجود',null_mx:'النطاق يرفض البريد',unknown:'فحص غير حاسم',queued:'في الطابور',sending:'جاري التسليم',accepted:'قبِلها خادم البريد',uncertain:'التسليم غير مؤكد',deferred:'تأجيل من الخادم',rejected:'رفض من الخادم',done:'مكتمل',stopped:'توقفت المتابعة',excluded:'مستبعد',config:'راجع الاتصال',hard_bounce:'صندوق غير موجود',bounce_review:'راجع الارتداد',sender_changed:'مرسل مختلف',unsubscribe:'ألغى الاشتراك',manual:'محظور',removed:'محذوف',automatic:'رد آلي',human:'رد شخصي',pricing:'طلب سعر',meeting:'طلب اجتماع',interested:'مهتم',referral:'إحالة',declined:'رفض',later:'وقت لاحق',form:'نموذج الموقع'}
const pill=k=>`<span class="pill ${['mx','running','accepted','done','interested','pricing','meeting'].includes(k)?'ok':['hard_bounce','uncertain','syntax','rejected','nxdomain','unsubscribe'].includes(k)?'danger':''}">${esc(terms[k]||k)}</span>`
const time=t=>t?new Date(t*1000).toLocaleString('ar-EG-u-nu-latn',{dateStyle:'medium',timeStyle:'short'}):'—'
const unix=x=>Math.floor(+new Date(x)/1000)||0
const when=x=>x?new Date(x*1000-new Date(x*1000).getTimezoneOffset()*60000).toISOString().slice(0,16):''
const field=(name,label,value='',type='text',attr='')=>`<label><span>${label}</span><input dir="auto" name="${name}" value="${esc(value)}" type="${type}" ${attr}></label>`
const area=(name,label,value='',rows=4,attr='')=>`<label class="full"><span>${label}</span><textarea dir="auto" name="${name}" rows="${rows}" ${attr}>${esc(value)}</textarea></label>`
const options=(list,sel)=>list.map(k=>`<option ${sel===k?'selected':''} value="${esc(k)}">${esc(k)}</option>`).join('')
const select=(name,label,list,sel)=>`<label><span>${label}</span><select name="${name}">${options(list,sel)}</select></label>`
const act=(op,label,id='',classes='light small')=>`<button type="button" class="${classes}" data-do="${op}" data-id="${esc(id)}">${label}</button>`
const link=(to,t,cls='')=>`<a class="btn ${cls}" href="#${to}">${t}</a>`
const title=(name,right='')=>`<div class="title"><h1>${esc(name)}</h1>${right}</div>`
const preview=`<aside class="preview"><h3 id="sampleTitle"></h3><iframe title="معاينة الرسالة" sandbox=""></iframe></aside>`
const data=f=>Object.fromEntries(new FormData(f))
let d,contacts,groups,active,page,ref,logo='',timer,pending,toastTimer,reviewStep=0
const dlg=$('dialog')
function toast(s,error=false){
 const el=$('#toast');(dlg.open?dlg:document.body).append(el);el.hidden=false;el.className=error?'error':'';el.textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,5500)
}
function modal(t,html){$('dialog h2').textContent=t;$('#popup').innerHTML=html;dlg.showModal();dlg.scrollTop=0}
async function api(op,args={}){
 const r=await fetch('/api',{method:'POST',headers:{'content-type':'application/json','x-mersal-review':$('meta[name=review]').content},body:JSON.stringify({...args,op})})
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'حصلت مشكلة. راجع البيانات.')
 return result
}
const alertBar=()=>`${d.stats.issue?`<div class="note danger">${esc(d.stats.issue)} · الإرسال متوقف لحين نجاح المزامنة.</div>`:''}${d.stats.paused?`<div class="note">الإرسال متوقف. راجع سجل الردود والتسليم قبل الاستمرار. ${act('resolve','راجعت السجل')}</div>`:''}`
const listCampaigns=()=>active.map(c=>`<div class="row"><div class="grow"><h3>${esc(c.name)}</h3><p>${esc(c.group)} · ${c.jobs.length} مستلم · ${c.steps.length} رسائل · ${time(c.start)}</p></div>${pill(c.state)}${act('review','التفاصيل',c.id)}${c.state==='running'?act('pause','إيقاف',c.id):''}</div>`).join('')
function home(){
 const synced=d.stats.synced, ready=!!contacts.length
 const cta=!ready?['contacts','استورد أول مجموعة']:!synced?['settings','اربط بريدك']:['new','اكتب حملة']
 const art=`<svg viewBox="0 0 530 320" aria-hidden="true"><g transform="rotate(-20 270 164)" fill="none" stroke="white" stroke-linejoin="round">${Array.from({length:13},(_,i)=>`<rect x="${38+i*11}" y="${113-i*3}" width="248" height="164" rx="8" stroke-opacity="${.12+i*.06}"/>`).join('')}<rect fill="#fff" x="181" y="74" width="248" height="164" rx="7"/><path d="M181 88 295 169Q305 176 315 169L429 88M181 224 271 152M429 224 339 152" stroke="black" stroke-width="5"/></g></svg>`
 const metrics=[['جهات الاتصال',contacts.length],['محاولات النهارده',d.stats.today+' <small>/ '+d.stats.limit+'</small>'],['ردود شخصية',d.events.filter(x=>x.score!=null).length],['إلغاء الاشتراك',contacts.filter(c=>c.blocked==='unsubscribe').length]]
 return `<section class="hero"><div><span class="tag" dir="ltr">MERSAL</span><h1>${active.length?'حملاتك النهارده':'ابدأ أول حملة'}</h1><p>${ready?'اختار المجموعة، واكتب الرسالة وحدّد معاد المتابعة.':'اختار مجموعة من كشّاف أو ارفع ملف CSV. هنفحص العناوين وتراجع الرسائل قبل الإرسال.'}</p>${link(cta[0],cta[1]+' ←')}</div>${art}</section>
 <section class="metrics">${metrics.map(([k,v])=>`<div><strong><bdi dir="ltr">${v}</bdi></strong><span>${k}</span></div>`).join('')}</section>
 ${alertBar()}${active.length?`<div class="line"><h2>الحملات</h2>${link('new','+ حملة جديدة')}</div>${listCampaigns()}`:`<h2>تجهيز مرسال</h2>${[['contacts','اختار الجمهور',ready?contacts.length+' جهة اتصال':'من كشّاف أو ملف على جهازك',ready],['settings','اربط بريد الشركة',synced?'آخر مزامنة '+time(synced):'ظبّط اللوجو والتوقيع وحساب الإرسال والاستقبال',synced],['new','اكتب أول رسالة','راجع شكلها وحدّد المتابعات قبل الاعتماد']].map(([go,h,t,done],i)=>`<a class="row" href="#${go}"><span class="num">0${i+1}</span><div class="grow"><h3>${h}</h3><p>${t}</p></div><b>${done?'✓':'←'}</b></a>`).join('')}`}`
}
function audience(){
 return title('الجمهور',link('new','+ حملة جديدة'))+`<div class="grid"><section class="panel"><h2>من كشّاف</h2><p>افتح كشّاف على جهازك، واختار بحث من النتايج المحفوظة.</p><form id="kashaf">
 ${field('group','اسم المجموعة','','text','required placeholder="مثلاً عيادات دبي"')}
 <div class="actions">${act('orders','عرض عمليات البحث','','light')}</div><div id="orders"></div></form></section>
 <section class="panel"><h2>استيراد CSV</h2><p>ملف كشّاف أو ملف بأعمدة <bdi>email, name, company</bdi>.</p><form id="csv" class="formgrid">${field('group','اسم المجموعة','','text','required')}${field('file','الملف','','file','accept=".csv,text/csv" required')}<details class="full"><summary>الفحص والخصوصية</summary><p>هنفحص الصيغة ونبعت اسم النطاق فقط لخدمات DNS عند Google وCloudflare. وجود سجل MX مش إثبات لصندوق البريد. الاستيراد مش موافقة على التواصل.</p></details><div><button>استيراد وفحص</button></div></form></section></div>
 <div class="line"><h2>جهات الاتصال · ${contacts.length}</h2>${act('verify','إعادة الفحص غير الحاسم')}</div><p>بنفحص صيغة البريد وسجلات النطاق عند Google وCloudflare. صلاحية الصندوق نفسه غير مؤكدة.</p>
 <div class="formgrid actions">${select('filter','المجموعة',['الكل',...groups])}${field('search','بحث','','search','placeholder="الاسم أو البريد"')}</div><div class="scroll" id="people"></div>`
}
function people(){
 const g=$('[name=filter]').value,s=$('[name=search]').value.toLowerCase()
 const list=contacts.filter(c=>(g==='الكل'||c.groups.includes(g))&&[c.name,c.company,c.email].join(' ').toLowerCase().includes(s))
 $('#people').innerHTML=`<table><thead><tr><th>الاسم والشركة</th><th>البريد</th><th>الفحص</th><th>المتابعة</th></tr></thead><tbody>${list.slice(0,200).map(c=>`<tr><td>${esc(c.name||'—')}<p>${esc(c.company)}</p></td><td><bdi>${esc(c.email)}</bdi><p>${esc(c.groups.join('، '))}</p></td><td>${pill(c.blocked||c.stop||c.status)}${c.permission&&!c.consent?'<p>محتاج إذن</p>':''}</td><td>${act('contact','مراجعة',c.email)}</td></tr>`).join('')}</tbody></table>${list.length?`<p>عرض ${Math.min(200,list.length)} من ${list.length}</p>`:'<div class="empty">مفيش عناوين هنا لسه.</div>'}`
}
function contact(a){
 const x=d.contacts[a],invalid=['null_mx','nxdomain'].includes(x.status)||x.blocked==='hard_bounce'
 modal(a,`<p>${esc(x.company)} · ${esc(x.name)}</p>${pill(x.status)} <bdi>${esc(x.note)}</bdi><p>آخر فحص ${time(x.checked)}</p><p>${esc(x.consent)}</p><div class="actions">${act('verify','افحص تاني',a)}${!x.blocked?act('block','وقف التواصل',a):pill(x.blocked)}${x.permission&&!x.consent?act('consent','توثيق الإذن',a):''}${x.source&&(invalid||x.blocked)?act('suppress','منع في كشّاف',a):''}${x.source&&invalid&&!x.cleaned?act('remove','حذف البريد من كشّاف',a,'small light danger'):''}</div>`)
}
const starter={subject:'اقتراح لـ{{company}}',body:'أهلًا {{name}}،\n\nعندي اقتراح لـ{{company}} بخصوص [احتياج محدد].\n\nنقدر نساعدكم في [نتيجة واضحة] عن طريق [خطوة عملية].\n\nيناسبك أبعت مثال قصير؟'}
function step(s,i){
 return `<div class="step"><div class="line"><h3>${i?'متابعة '+i:'الرسالة الأولى'}</h3><div>${act('sample','معاينة',i)} ${i?act('delStep','حذف',i):''}</div></div><div class="formgrid">${i?field('days','بعد كام يوم؟',s.days||3,'number','min=1 max=365')+field('at','أو تاريخ محدد',when(s.at),'datetime-local'):''}<div class="full">${field('subject','الموضوع',s.subject,'text','required maxlength=180')}</div>${area('body','نص الرسالة',s.body,6,'required')}</div></div>`
}
function compose(){
 const origin=active.find(c=>c.id===ref)
 return title(origin?'نسخة جديدة':'حملة جديدة',link('campaigns','الحملات','light'))+`<div class="grid"><form id="compose"><div class="formgrid">${field('name','اسم الحملة',origin?.name,'text','required')}${select('group','المجموعة',groups,origin?.group)}${field('start','بداية الإرسال بتوقيت الجهاز',when(origin?.start),'datetime-local')}<div><small>لو سبت المعاد فاضي، الإرسال متاح بعد اعتمادك. بين كل متابعتين يوم على الأقل.</small></div></div>
 ${groups.length?'':`<p class="note">${link('contacts','استورد مجموعة الأول')}</p>`}
 <div class="actions">${act('template','اقتراح قصير','intro')+act('template','دعوة لمكالمة','call')+act('template','English','english')}</div>
 <p>اكتب بنفسك أو اطلب مسودة من الإيجنت. المتغيرات المتاحة</p><code dir="ltr">{{name}} {{company}} {{brand}} {{sender}} {{booking}}</code>
 <div id="steps">${(origin?.steps||[starter]).map(step).join('')}</div>
 <div class="actions">${act('addStep','+ متابعة','','light')}<button>حفظ مسودة</button></div></form>${preview}</div>`
}
function steps(){return $$('.step').map(el=>Object.fromEntries([...el.querySelectorAll('input,textarea')].map(i=>[i.name,i.name==='at'?unix(i.value):i.name==='days'?+i.value:i.value])))}
function settings(){
 const p=d.settings;logo=p.logo;const f=(k,t,ty='text',more='')=>field(k,t,p[k],ty,more)
 return title('الهوية والبريد',act('sync','اختبار الاتصال والمزامنة','','light'))+alertBar()+`<div class="grid"><form id="settings" autocomplete="off">
 <section><h2>هوية رسائلك</h2><div class="formgrid actions">${f('brand','اسم الشركة')}${f('sender','اسم المرسل')}${f('color','لون البراند','color')}${select('font','الخط',['Arial','Tahoma','Georgia','Verdana'],p.font)}<div class="full">${field('logo','اللوجو · PNG أو JPEG لحد 256 كيلوبايت','','file','accept="image/jpeg,image/png"')}${act('clearLogo','حذف اللوجو')}</div>
 ${area('signature','التوقيع',p.signature,3)}${f('address','العنوان البريدي للشركة')}${f('booking','رابط حجز اختياري','url')}</div></section>
 <section><h2>بريد الشركة</h2><p>استخدم كلمة مرور تطبيق. كلمات المرور للجلسة الحالية إلا لو اخترت حفظها في مخزن النظام. لو كلمة مرور الاستقبال هي نفسها سيبها فاضية.</p><div class="formgrid actions">
 ${f('from','البريد الرسمي','email')}${f('login','اسم الدخول لو مختلف')+f('smtp','خادم SMTP')+select('port','المنفذ',['587','465'],String(p.port))+f('imap','خادم IMAP · 993')+f('selector','DKIM selector')}
 ${['smtp_password','imap_password'].map((name,i)=>field(name,i?'كلمة مرور IMAP':'كلمة مرور SMTP','','password',`autocomplete="new-password" placeholder="${d.credentials[i]?'موجودة':''}"`)).join('')}</div>
 <p>${['spf','dkim','dmarc'].map(k=>`<bdi>${k.toUpperCase()} ${d.dns?.[k]===true?'✓':d.dns?.[k]===false?'×':'—'}</bdi>`).join(' · ')} · الفحص لوجود السجلات فقط.</p></section>
 <section><h2>حدود الإرسال</h2><div class="formgrid actions">${f('daily','الحد اليومي للمحاولات','number','min=1 max=1000')+f('gap','الفاصل بالثواني','number','min=60 max=86400')+select('zone','منطقة احتساب اليوم',['UTC',...new Set([p.zone,Intl.DateTimeFormat().resolvedOptions().timeZone,...Intl.supportedValuesOf('timeZone')])],p.zone)}</div></section>
 <details><summary>إلغاء الاشتراك ونموذج الموقع</summary><p>المتاح تلقائيًا هو طلب إلغاء بالبريد. للإلغاء بضغطة مع استقبال طلبات موقعك، شغّل وسيط HTTPS على استضافتك. الرمز السري للقراءة فقط.</p><div class="formgrid">${f('bridge','رابط الوسيط','url')+field('relay_token','رمز الاستقبال','','password',d.credentials[2]?'placeholder="موجود"':'')}</div></details>
 ${d.vault?'<label class="check"><input type="checkbox" name="remember" '+(d.remember?'checked':'')+'> احفظ كلمات المرور في مخزن النظام عشان أكمّل بعد إعادة فتح مرسال.</label>':''}<p class="note">حفظ الإعدادات بيوقف الحملات لحد ما تعتمدها تاني. بعد الحفظ اختبر الاتصال من فوق. سيب مرسال شغّال عشان يتابع ويرسل.</p><div class="actions"><button>حفظ الإعدادات</button>${act('clearPasswords','حفظ من غير كلمات مرور')}</div></form>${preview}</div>`
}
function prefs(){
 const {smtp_password,imap_password,relay_token,remember,...p}=data($('#settings'))
 return {smtp_password,imap_password,relay_token,remember:!!remember,settings:{...p,logo,daily:+p.daily,port:+p.port,gap:+p.gap}}
}
function sample(i=0){
 clearTimeout(pending);pending=setTimeout(async()=>{
 try{
 const settingsPage=page==='settings', s=settingsPage?starter:steps()[i]||steps()[0]
 const c=contacts.find(c=>c.groups.includes($('[name=group]')?.value))
 const v=await api('preview',{settings:settingsPage?prefs().settings:undefined,step:s,email:c?.email})
 if($('main iframe')){$('main iframe').srcdoc=v.html;$('#sampleTitle').textContent=v.subject}
 }catch(err){toast(err.message,true)}
 },180)
}
function campaigns(){
 return title('الحملات',link('new','+ حملة جديدة'))+alertBar()+`<section class="note">${d.stats.today} من ${d.stats.limit} محاولات النهارده · ${esc(d.settings.zone)} · ${d.stats.next_slot>Date.now()/1000?'أقرب وقت متاح '+time(d.stats.next_slot):'فيه مساحة للإرسال'}<p>الطابور بيكمل من آخر رسالة مؤكدة لما مرسال يكون شغّال ومتصّل بالبريد.</p></section>${listCampaigns()||'<p>مفيش حملات حالية.</p>'}`
}
const eventRow=x=>`<div class="row"><div class="grow"><h3><bdi>${esc(x.email)}</bdi></h3><p dir="auto">${esc(x.subject||x.body.slice(0,70))}</p><small>${time(x.time)}</small></div>${pill(x.kind)}${x.score!=null?`<small>أولوية ${x.score}/100</small>`:''}${act('thread','المحادثة',x.id)}</div>`
function inbox(){
 const msgs=d.events.filter(x=>x.kind!=='accepted').reverse()
 return title('الردود',act('sync','مزامنة دلوقتي','','light'))+alertBar()+`<p>آخر مزامنة ${time(d.stats.synced)} · الأولوية تقدير من نص الرد، ومحتوى الرسائل محتاج مراجعتك.</p>
 <div class="actions">${act('suggestAll','جهّز مسودات للردود الجديدة')}${act('sort','رتّب بالأولوية')}</div><div id="messages">${msgs.map(eventRow).join('')||'<p class="empty">أول رد على حملة هيظهر هنا.</p>'}</div><details><summary>سجل التسليم لخادم البريد</summary>${d.events.filter(x=>x.kind==='accepted').reverse().map(eventRow).join('')}</details>`
}
function thread(id){
 const t=d.events.find(x=>x.id===id),c=d.contacts[t.email],history=d.events.filter(x=>x.email===t.email),last=history.at(-1)
 modal(t.email,history.map(x=>`<div class="thread ${x.kind==='accepted'?'out':''}">${pill(x.kind)} <small>${time(x.time)}</small><h3>${esc(x.subject)}</h3><pre dir="auto">${esc(x.body)}</pre></div>`).join('')+(last.score!=null&&!c?.blocked?`<form id="response" data-id="${last.id}">${area('body','مسودة الرد',last.draft,5,'required')+field('start','وقت الإرسال لو حابب تحدّده','','datetime-local')}<div class="actions">${act('suggest','اقترح رد',last.id)}<button>جهّز الرد للمراجعة</button></div></form>`:''))
 dlg.scrollTop=dlg.scrollHeight
}
function calendar(){
 return title('المواعيد')+`<div class="grid"><form class="panel" id="meeting"><h2>اجتماع جديد</h2><div class="formgrid">${field('title','الموضوع','','text','required')+field('start','البداية بتوقيت الجهاز','','datetime-local','required')+field('minutes','المدة بالدقائق',30,'number','min=5 max=480 required')+field('link','رابط اختياري','','url')}</div><p>لو سيبت الرابط فاضي، هنجهّز عنوان عشوائي على Jitsi. شاركه بنفسك بعد مراجعة إعدادات الاجتماع. حفظ الموعد محلي ومش بيبعت دعوات.</p><button>حفظ الموعد</button></form>
 <section><h2>جدولك</h2>${d.meetings.sort((a,b)=>a.start-b.start).map(m=>`<div class="row"><div class="grow"><h3>${esc(m.title)}</h3><p>${time(m.start)} · ${(m.end-m.start)/60} دقيقة</p><a dir="ltr" target="_blank" rel="noreferrer" href="${esc(m.link)}"><small>${esc(m.link)}</small></a><div class="actions">${act('copy','نسخ الرابط',m.id)+act('ics','تقويم ICS',m.id)+act('cancel_meeting','حذف',m.id)}</div></div></div>`).join('')||'<p>مفيش مواعيد محفوظة.</p>'}</section></div>`
}
function ics(m){
 const dt=t=>new Date(t*1000).toISOString().replaceAll(/[-:]/g,'').replace('.000','')
 const text=t=>t.replace(/[\\,;]/g,'\\$&').replace(/[\r\n]/g,'')
 const file=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//OpenSiraj//Mersal//EN','BEGIN:VEVENT','UID:'+m.id+'@mersal.local','DTSTAMP:'+dt(Date.now()/1000),'DTSTART:'+dt(m.start),'DTEND:'+dt(m.end),'SUMMARY:'+text(m.title),'LOCATION:'+text(m.link),'URL:'+m.link,'END:VEVENT','END:VCALENDAR',''].join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([file],{type:'text/calendar'}));a.download='Mersal.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
async function review(id){
 const c=active.find(x=>x.id===id),waiting=c.jobs.filter(j=>j.status==='queued'),editable=['draft','paused'].includes(c.state)
 modal(c.name,`<p>${esc(c.group)} · ${waiting.length} في الطابور · ${time(c.start)}</p>
 <div class="formgrid">${select('sampleEmail','معاينة لمين؟',c.jobs.map(x=>x.email))+select('sampleStep','الرسالة',c.steps.map((_,i)=>String(i+1)))}</div>
 <div class="actions">${c.steps.map((x,i)=>`<small>${i?'متابعة '+i+(x.at?' من '+time(x.at):' بعد '+x.days+' أيام'):'البداية'} · ${esc(x.subject)}</small>`).join('')}</div>
 <h3 id="reviewTitle"></h3><iframe sandbox="" title="المعاينة النهائية" id="reviewFrame"></iframe>
 <details><summary>جميع المستلمين · ${c.jobs.length}</summary>${c.jobs.map(j=>`<div class="row"><div class="grow"><bdi>${esc(j.email)}</bdi><p>${j.status==='queued'?time(j.next):''}</p></div>${pill(j.status)+pill(d.contacts[j.email]?.blocked||d.contacts[j.email]?.status)}${editable&&j.status==='queued'?act('exclude','استبعاد',j.email):''}</div>`).join('')}</details>
 ${editable&&waiting.length?`<form id="approve" data-id="${id}"><p>من <bdi>${esc(d.settings.from||'محتاج تربط بريدك')}</bdi> · ${d.stats.limit} محاولة يوميًا</p><label class="check"><input required type="checkbox"> راجعت المجموعة والنصوص والمواعيد، وعندي صلاحية للتواصل مع كل المستلمين.</label><button>اعتماد وإرسال حسب الجدول</button></form>`:''}
 <div class="actions">${c.state==='running'?act('pause','إيقاف',id):act('archive','أرشفة',id)}${c.reply?'':link('new/'+id,'نسخة للتعديل','light small')}</div>`)
 dlg.dataset.campaign=id
 async function show(){
 const v=await api('preview',{email:$('[name=sampleEmail]').value,step:c.steps[+$('[name=sampleStep]').value-1]})
 if($('#reviewFrame')){$('#reviewFrame').srcdoc=v.html;$('#reviewTitle').textContent=v.subject}
 }
 $('[name=sampleEmail]').onchange=$('[name=sampleStep]').onchange=()=>attempt(show)
 await show()
}
async function refresh(){
 d=await api('state');contacts=Object.values(d.contacts);groups=Object.keys(d.stats.groups);active=d.campaigns.filter(c=>c.state!=='archived')
 $('#local').className='';$('#local').textContent='على جهازك'
}
async function draw(){
 clearTimeout(pending);if(dlg.open)dlg.close()
 ;[page,ref]=(location.hash.slice(1)||'home').split('/')
 if(!Object.hasOwn(sections,page)&&page!=='new')page='home'
 await refresh()
 $('nav').innerHTML=Object.entries(sections).map(([k,v])=>`<a class="${k===(page==='new'?'campaigns':page)?'active':''}" href="#${k}">${v}</a>`).join('')
 $('main').innerHTML=({home,contacts:audience,new:compose,campaigns,inbox,calendar,settings})[page]()
 if(page==='contacts')people()
 if(page==='new'||page==='settings')sample()
 $('nav .active')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
async function attempt(fn,b){
 if(b)b.disabled=true
 try{await fn()}catch(err){toast(err.message,true)}finally{if(b)b.disabled=false}
}
window.addEventListener('hashchange',()=>{window.scrollTo(0,0);attempt(draw)})
document.addEventListener('input',e=>{
 if(e.target.closest('#compose'))sample(Math.max(0,$$('.step').indexOf(e.target.closest('.step'))))
 if(e.target.closest('#settings'))sample()
 if(['filter','search'].includes(e.target.name))people()
})
document.addEventListener('change',e=>{
 if(e.target.name==='logo'&&e.target.files[0]){
 const file=e.target.files[0];if(file.size>262144||!['image/jpeg','image/png'].includes(file.type)){e.target.value='';return toast('اختار PNG أو JPEG لحد 256 كيلوبايت',true)}
 const r=new FileReader();r.onload=()=>{logo=r.result;sample()};r.readAsDataURL(file)
 }
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 const f=e.target,v=data(f),id=f.dataset.id
 attempt(async()=>{
 if(f.id==='csv'||f.id==='kashaf'){
 if(v.file?.size>1500000)throw Error('قسّم الملف لأجزاء أقل من 1.5 ميجا')
 const r=await api('import',{group:v.group,...(v.file?{csv:await v.file.text()}:{order:+v.order})})
 await draw();toast(`اتضاف ${r.added} عنوان جديد من ${r.total}`)
 }else if(f.id==='compose'){
 await api('draft',{name:v.name,group:v.group,start:unix(v.start),steps:steps()});location.hash='campaigns'
 }else if(f.id==='settings'){
 await api('settings',prefs());await draw();toast('اتحفظت الإعدادات. اختبر الاتصال قبل الإرسال.')
 }else if(f.id==='meeting'){await api('meeting',{...v,start:unix(v.start),minutes:+v.minutes});await draw()}
 else if(f.id==='approve'){
 const c=active.find(c=>c.id===id)
 if(!confirm(`تشغيل حملة «${c.name}» لـ ${c.jobs.filter(j=>j.status==='queued').length} مستلم؟ دي رسائل حقيقية.`))return
 await api('approve',{id,revision:c.revision,authorized:true});await draw();toast('تم اعتماد الحملة')
 }else if(f.id==='response'){
 const x=d.events.find(x=>x.id===id)
 await api('reply',{id,body:v.body})
 await api('draft',{name:'رد على '+x.email,group:'الردود',reply:id,start:unix(v.start),steps:[{subject:/^re:/i.test(x.subject)?x.subject:'Re: '+x.subject,body:v.body}]})
 dlg.close();location.hash='campaigns'
 }
 },e.submitter)
})
document.addEventListener('click',e=>{
 if(e.target.closest('a')&&dlg.open)dlg.close()
 const b=e.target.closest('[data-do]');if(!b)return
 const {do:op,id}=b.dataset
 attempt(async()=>{
 const m=d.meetings.find(x=>x.id===id)
 switch(op){
 case 'close':return dlg.close()
 case 'copy':await navigator.clipboard.writeText(m.link);return toast('اتنسخ الرابط')
 case 'ics':return ics(m)
 case 'orders':{
 const rows=await api('orders')
 $('#orders').innerHTML=rows.length?`<label>اختار بحث<select name="order" required>${rows.map(x=>`<option value="${esc(x.id)}">#${esc(x.id)} · ${esc(x.trades.join('، '))} · ${esc(x.places.join('، '))}</option>`).join('')}</select></label><p>هنفحص اسم النطاق بس عند Google وCloudflare.</p><button>استيراد وفحص</button>`:'<p>مفيش عمليات بحث محفوظة.</p>'
 return}
 case 'sync':await api('sync');await draw();return toast('نجحت المزامنة')
 case 'clearPasswords':if(confirm('مسح كلمات مرور الجلسة وحفظ الإعدادات؟')){await api('settings',{settings:prefs().settings,clear:true});await draw()}return
 case 'clearLogo':logo='';$('[name=logo]').value='';return sample()
 case 'contact':return contact(id)
 case 'thread':return thread(id)
 case 'sort':$('#messages').innerHTML=d.events.filter(x=>x.kind!=='accepted').sort((a,b)=>(b.score||0)-(a.score||0)).map(eventRow).join('');return
 case 'suggest':await api('reply',{id});await refresh();return thread(id)
 case 'suggestAll':{
 let count=0;const seen=new Set()
 for(const x of [...d.events].reverse()){if(seen.has(x.email))continue;seen.add(x.email);if(x.score==null||x.draft||d.contacts[x.email]?.blocked)continue;await api('reply',{id:x.id});count++}
 await draw();return toast(`جهّزنا ${count} مسودات للمراجعة`)}
 case 'review':await refresh();return review(id)
 case 'exclude':await api(op,{id:dlg.dataset.campaign,email:id});await refresh();return review(dlg.dataset.campaign)
 case 'verify':await api(op,{email:id});await draw();return toast('الفحص في الطابور')
 case 'consent':{const note=prompt('سجل مصدر الإذن وتاريخه');if(!note)return;await api(op,{email:id,note});break}
 case 'block':if(!confirm('وقف التواصل نهائيًا مع '+id+'؟'))return;await api(op,{email:id});break
 case 'remove':case 'suppress':{
 const answer=prompt((op==='remove'?'الحذف هيشيل العنوان ودليله من الشركة في كشّاف ويسيب سجل المنع.':'ده هيوقف التواصل مع العنوان في كشّاف.')+' اكتب البريد للتأكيد.')
 if(answer!==id)return
 await api('cleanup',{email:id,confirm:answer,remove:op==='remove'});break}
 case 'resolve':if(!confirm('راجعت أخطاء التسليم؟ الرسائل غير المؤكدة مش هتتعاد تلقائيًا.'))return;await api(op,{confirm:true});break
 case 'cancel_meeting':case 'archive':if(!confirm(op==='archive'?'أرشفة الحملة؟':'حذف الموعد المحلي؟'))return;await api(op,{id});break
 case 'pause':await api(op,{id});break
 case 'template':{
 const current=steps();const s=id==='intro'?starter:id==='call'?{subject:'مكالمة قصيرة مع {{company}}',body:'أهلًا {{name}}،\n\nعندي فكرة تخص [موضوع محدد] في {{company}}. ممكن نناقشها في عشر دقايق الأسبوع ده؟'}:{subject:'A question for {{company}}',body:'Hi {{name}},\n\nI noticed [specific detail]. We help [team] with [outcome].\n\nWould a short example be helpful?'}
 if(current[0].body!==starter.body&&!confirm('استبدال نص الرسالة الأولى؟'))return
 $$('.step')[0].outerHTML=step(s,0);return sample()}
 case 'sample':return sample(+id)
 case 'delStep':{const s=steps();s.splice(+id,1);$('#steps').innerHTML=s.map(step).join('');return sample()}
 case 'addStep':{const i=steps().length;if(i>=6)return toast('الحد ٦ رسائل في السلسلة')
 $('#steps').insertAdjacentHTML('beforeend',step({subject:'Re: '+steps()[0].subject,body:'أهلًا {{name}}،\n\nحبيت أتابع بخصوص رسالتي السابقة. هل الموضوع من أولوياتكم حاليًا؟'},i));return sample(i)}
 }
 await draw()
 },b)
})
setInterval(async()=>{
 if(document.hidden||dlg.open||!['contacts','inbox','home','campaigns'].includes(page))return
 try{if(page==='contacts'){await refresh();if(page==='contacts')people()}else if(!document.activeElement.closest('form'))await draw()}catch{$('#local').className='bad';$('#local').textContent='الاتصال مقطوع'}
},20000)
attempt(draw)
