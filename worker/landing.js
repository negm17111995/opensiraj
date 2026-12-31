import {launch,version,download,setupGuide} from '../src/catalog.js';
import logo from './logo.svg';
import lamp from './lamp.svg';
import tokens from '../ui/tokens.css';
import styles from './landing.css';

const repo='https://github.com/negm17111995/opensiraj';
const endpoint='https://opensiraj.com/mcp';
const bundle=new URL('opensiraj-'+version+'.mcpb',download).href;
const vscode='vscode:mcp/install?'+encodeURIComponent(JSON.stringify({name:'opensiraj',...launch}));
const cursor='cursor://anysphere.cursor-deeplink/mcp/install?name=opensiraj&config='+encodeURIComponent(btoa(JSON.stringify(launch)));
const open=[setupGuide.open.command,...setupGuide.open.args].join(' ');

const text=(en,ar)=>`<span data-en="${en}" data-ar="${ar}">${en}</span>`;
const language='<button type="button" data-language lang="ar">العربية</button>';
const copy=(id,en,ar,style='button')=>
  `<button class="${style}" type="button" data-copy="${id}">${text(en,ar)}</button>`;

function connect(available){
  if(!available)return `<section class="work day" id="connect"><div class="container brief">
    <h2>${text('Explore the tools.','اكتشف الأدوات.')}</h2>
    <div class="setup"><p class="endpoint" id="url" dir="ltr">${endpoint}</p>
    <p>${text('Public downloads are closed. Searches require an existing desktop installation.','التحميل العام مقفول حاليًا. البحث محتاج نسخة مثبّتة على جهازك.')}</p>
    <div class="action">${copy('url','Copy MCP URL','انسخ رابط MCP')}</div></div></div></section>`;
  const command=(id,value)=>`<pre dir="ltr" id="${id}">${value}</pre>
    <div class="action">${copy(id,'Copy command','انسخ الأمر')}</div>`;
  const instructions=text('Run this in your terminal, then start a new session.','شغّل الأمر ده في التيرمينال، وبعدها افتح جلسة جديدة.');
  const hosts=[
    ['remote',text('MCP URL','رابط MCP'),`<p id="url" class="endpoint" dir="ltr">${endpoint}</p>
      <p>${text('Paste this URL into your agent’s MCP settings. To search, allow the agent to run Kashaf on your computer.','ضيف الرابط في إعدادات MCP عند مساعدك. عشان يبدأ البحث، اسمح له بتشغيل كشّاف على جهازك.')}</p>
      <div class="action">${copy('url','Copy MCP URL','انسخ رابط MCP')}</div>`],
    ['claude','Claude Code',`<p>${instructions}</p>${command('claude-code','claude mcp add --transport http opensiraj '+endpoint)}`],
    ['codex','Codex',`<p>${instructions}</p>${command('codex-cli','codex mcp add opensiraj --url '+endpoint)}`],
    ['desktop','Claude Desktop',`<p>${text('Open the downloaded extension in Claude Desktop. Review the permissions and choose Install.','افتح ملف الإضافة في Claude Desktop. راجع الصلاحيات واختار التثبيت.')}</p>
      <a class="button action" href="${bundle}">${text('Download for Claude','نزّل إضافة Claude')}</a>`],
    ...[['vscode','VS Code',vscode],['cursor','Cursor',cursor]].map(([id,name,link])=>[id,name,
      `<p>${text('Open '+name+' and approve the local MCP configuration.','افتح '+name+' ووافق على إعدادات MCP المحلية.')}</p>
       <a class="button action" href="${link}">${text('Open '+name,'افتح '+name)}</a>`]),
    ['other',text('Other apps','برامج تانية'),`<p>${text('Add this server to the local MCP configuration in your app.','ضيف السيرفر ده لإعدادات MCP المحلية في برنامجك.')}</p>
      <pre id="config" dir="ltr">${JSON.stringify(setupGuide.localMcp,null,2)}</pre>
      <div class="action">${copy('config','Copy MCP config','انسخ الإعدادات')}</div>`]
  ];
  return `<section class="day work" id="connect"><div class="container brief">
    <div>
      <h2>${text('Connect your agent.','وصّل مساعدك.')}</h2>
      <p class="lead">${text('Choose where you want to use OpenSiraj MCP.','اختار هتستخدم OpenSiraj MCP فين.')}</p>
      <fieldset class="choice">
        <legend class="visually-hidden">${text('Choose a connection','اختار طريقة الربط')}</legend>
        <div class="options">${hosts.map(([id,name],i)=>`<label>
          <input type="radio" name="host" value="${id}" aria-controls="panel-${id}"${i===0?' checked':''}>
          <span dir="auto">${name}</span></label>`).join('')}</div>
      </fieldset>
    </div>
    <div>
      <div aria-live="polite">${hosts.map(([id,,panel],i)=>`<div class="setup" id="panel-${id}"${i?' hidden':''}>${panel}</div>`).join('')}</div>
      <p class="note">${text('After you approve, the first local request downloads the Kashaf engine for your computer and a browser if needed. Searches use your connection to reach map services, directories and company websites.','بعد موافقتك، أول طلب محلي بينزّل محرك كشّاف المناسب لجهازك ومتصفح لو محتاجه. البحث بيستخدم الإنترنت عندك للوصول لخدمات الخرائط والأدلة ومواقع الشركات.')}</p>
      <details class="note">
        <summary>${text('System requirements','متطلبات التشغيل')}</summary>
        <p>${text('macOS and Linux on ARM64 or x64, Windows on x64. Local commands require Node.js 22.13 or newer and npm. Some desktop apps provide their own Node runtime. Linux also needs Chromium system libraries.','يدعم Mac وLinux بمعالجات ARM64 وx64، وWindows بمعالج x64. الأوامر المحلية محتاجة Node.js 22.13 أو أحدث وnpm. بعض البرامج بتوفر Node، وعلى Linux هتحتاج مكتبات Chromium.')}</p>
      </details>
    </div>
  </div></section>`;
}

function examples(){
  const prompts=[
    [text('Find.','دوّر.'),text('Find 100 dental clinics in Dubai. Confirm the area and budget with me first, then show the results in my local Kashaf dashboard.','دوّر على ١٠٠ عيادة أسنان في دبي. أكّد معايا المنطقة والميزانية الأول، وبعدها ورّيني النتايج في لوحة كشّاف على جهازي.')],
    [text('Review.','راجع.'),text('Which clinics list a decision maker? Show the source for each name and tell me which numbers belong to the clinic.','أنهي عيادات عندها اسم صاحب قرار؟ ورّيني مصدر كل اسم وقولّي أنهي أرقام تخص العيادة.')],
    [text('Export.','صدّر.'),text('Export the contacts I approved to CSV. Include the clinic, name, phone number and evidence for each contact.','صدّر جهات الاتصال اللي وافقت عليها في ملف CSV. ضيف العيادة والاسم والتليفون ودليل كل نتيجة.')]
  ];
  return `<section class="day" id="kashaf"><div class="container">
    <h2>${text('Start with Kashaf.','ابدأ بكشّاف.')}</h2>
    <ol class="verbs">${prompts.map(([name,prompt],i)=>`<li>
      <button type="button" class="verb" aria-controls="sample-${i}" aria-expanded="${i===0}">${name}</button>
      <div class="sample" id="sample-${i}"${i?' hidden':''}>
        <p class="sentence" id="prompt-${i}">${prompt}</p>
        ${copy('prompt-'+i,'Copy request','انسخ الطلب','text-action')}
      </div>
    </li>`).join('')}</ol>
  </div></section>`;
}

export function landing(nonce,available){
  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>OpenSiraj MCP</title>
<meta name="theme-color" content="#000000">
<meta name="description" content="Connect OpenSiraj MCP to your agent. Find businesses with Kashaf and review results on your own computer.">
<link rel="canonical" href="${endpoint}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<style nonce="${nonce}">${tokens}\n${styles}</style>
</head>
<body>
<a class="skip" href="#connect">${text('Skip to setup','روح للإعدادات')}</a>
<div class="hero">
  <div class="stage night">
    ${lamp}
    <header class="flip container bar">
      <a data-home href="/" aria-label="Open Siraj">${logo}</a>
      <nav>
        <a href="#connect">${text('Connect','الربط')}</a>
        <a href="#kashaf">${text('Kashaf','كشّاف')}</a>
        ${available?`<a href="${repo}">GitHub</a>`:''}
        ${language}
      </nav>
    </header>
    <div class="flip container pitch">
      <h1><span lang="en">Open Siraj </span><span lang="en">MCP for </span><span lang="en">your agent.</span><span lang="ar">سراج جوّه </span><span lang="ar">مساعدك.</span></h1>
      <p class="lead">${text('Find businesses with Kashaf and see the results on your computer.','دوّر على عملاء مع OpenSiraj MCP.')}</p>
      <a class="button" href="#connect">${text('Get connected','وصّل مساعدك')}</a>
    </div>
  </div>
</div>
<main>
  ${connect(available)}
  ${examples()}
  <section class="night close" id="dashboard">${lamp}<div class="container">
    <div class="end">
      <h2>${text('See your results.','شوف النتايج.')}</h2>
      <p class="lead">${text('Ask your agent to open Kashaf on this computer. Once it’s running, you can follow the search and review leads here.','اطلب من مساعدك يشغّل كشّاف على الجهاز ده. لما يشتغل، افتح اللوحة المحلية وتابع البحث وراجع بيانات العملاء.')}</p>
      <div class="actions">
        <a href="http://127.0.0.1:4748/" target="_blank" rel="noopener noreferrer" class="button">${text('Open dashboard','افتح لوحة كشّاف')}</a>
        <bdi dir="ltr">127.0.0.1:4748</bdi>
      </div>
      ${available?`<details class="launcher">
        <summary>${text('Start Kashaf from your terminal','شغّل كشّاف من التيرمينال')}</summary>
        <pre dir="ltr" id="open-client">${open}</pre>
        ${copy('open-client','Copy launch command','انسخ أمر التشغيل','text-action')}
      </details>`:''}
    </div>
    <footer class="foot">
      <a data-home href="/" aria-label="Open Siraj">${logo}</a>
      <p dir="ltr">© 2026 Open Siraj</p>
      <nav>${available?`<a href="${repo}/releases/tag/v${version}">${text('Downloads','التحميلات')}</a>
      <a data-docs href="${repo}#readme">${text('Docs','الدليل')}</a>`:''}${language}</nav>
    </footer>
  </div></section>
</main>
<script nonce="${nonce}">
const root = document.documentElement;
const all = selector => document.querySelectorAll(selector);
const byId = id => document.getElementById(id);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.hero');
const stage = hero.querySelector('.stage');
const lamp = stage.querySelector('.lamp');
const mark = lamp.querySelector('g');
let growth = 1, scheduled = false;

function illuminate() {
  scheduled = false;
  if (!root.classList.contains('lit')) return;
  const travel = (hero.offsetHeight - stage.offsetHeight) * .86;
  const progress = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / Math.max(1,travel)));
  const scale = growth ** (progress * progress * (3 - 2 * progress));
  mark.setAttribute('transform','translate(1850 1810) scale('+scale+') translate(-1850 -1810)');
}
function measure() {
  mark.removeAttribute('transform');
  root.classList.toggle('lit', !motion.matches);
  const r = lamp.getBoundingClientRect(), s = stage.getBoundingClientRect();
  if (motion.matches || !r.width || stage.scrollHeight > stage.clientHeight+1) {
    root.classList.remove('lit');
    return;
  }
  const unit = r.width / 4096;
  const x = r.left - s.left + 1850*unit, y = r.top - s.top + 1810*unit;
  growth = 1.12 * Math.hypot(Math.max(x,s.width-x),Math.max(y,s.height-y)) / (330*unit);
  illuminate();
}
function language(ar) {
  const lang=ar?'ar':'en';
  root.lang=lang;
  root.dir=ar?'rtl':'ltr';
  all('[data-en]').forEach(el=>el.textContent=el.dataset[lang]);
  all('[data-language]').forEach(el=>{
    el.textContent=ar?'English':'العربية';
    el.lang=ar?'en':'ar';
  });
  all('[data-home]').forEach(el=>el.href=ar?'/ar/':'/');
  all('[data-docs]').forEach(el=>el.href=ar?'${repo}/blob/main/README.ar.md':'${repo}#readme');
  measure();
}
let lang;
try { lang=localStorage.getItem('opensiraj.mcp.language'); } catch {}
language(lang?lang==='ar':navigator.language.startsWith('ar'));
all('[data-language]').forEach(button=>button.onclick=()=>{
  language(root.lang!=='ar');
  try { localStorage.setItem('opensiraj.mcp.language',root.lang); } catch {}
});
all('[name="host"]').forEach(input=>input.onchange=()=>{
  all('.setup').forEach(panel=>panel.hidden=panel.id!=='panel-'+input.value);
});
all('.verb').forEach(button=>button.onclick=()=>{
  const expanded=button.getAttribute('aria-expanded')==='true';
  const original=button.getBoundingClientRect().top;
  all('.verb').forEach(item=>{
    const show=item===button && !expanded;
    item.setAttribute('aria-expanded',String(show));
    byId(item.getAttribute('aria-controls')).hidden=!show;
  });
  if(matchMedia('(max-width: 60rem)').matches)scrollBy(0,button.getBoundingClientRect().top-original);
});
all('[data-copy]').forEach(button=>{
  let timer;
  button.onclick=async()=>{
    const value=byId(button.dataset.copy).textContent.trim();
    const label=button.querySelector('span');
    try {
      await navigator.clipboard.writeText(value);
      label.textContent=root.lang==='ar'?'تم النسخ':'Copied';
      clearTimeout(timer);
      timer=setTimeout(()=>label.textContent=label.dataset[root.lang],1600);
    }catch { prompt(root.lang==='ar'?'انسخ النص':'Copy this text',value); }
  };
});
addEventListener('scroll',()=>{
  if(!scheduled){scheduled=true; requestAnimationFrame(illuminate)}
},{passive:true});
addEventListener('resize',measure);
motion.addEventListener('change',measure);
document.fonts.ready.then(measure);
</script>
</body></html>`;
}
