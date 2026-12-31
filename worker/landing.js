import {launch,version,download,setupGuide} from '../src/catalog.js';
import logo from '../ui/favicon.svg';

export function landing(nonce,available){
  const vscode='vscode:mcp/install?'+encodeURIComponent(JSON.stringify({name:'opensiraj',...launch}));
  const cursor='cursor://anysphere.cursor-deeplink/mcp/install?name=opensiraj&config='+encodeURIComponent(btoa(JSON.stringify(launch)));
  const bundle=new URL('opensiraj-'+version+'.mcpb',download).href;
  const repo='https://github.com/negm17111995/opensiraj';
  return `<!DOCTYPE html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>OpenSiraj MCP</title>
<style nonce="${nonce}">
*{box-sizing:border-box}body{background:#faf9f6;color:#131313;font:17px/1.5 system-ui,sans-serif;margin:0 auto;padding:0 6vw;max-width:1100px}
header,footer,.links,.line,.brand,nav{display:flex;align-items:center;gap:14px}
header,footer{justify-content:space-between;min-height:84px;border-bottom:1px solid #d4d2ce;font-size:14px}
.brand{font-size:20px;letter-spacing:-.8px;font-weight:800;gap:9px}svg{width:33px;height:33px;border-radius:8px}
a{color:inherit;text-underline-offset:4px}header a,footer a{text-decoration:none}
h1{font-size:clamp(32px,9.6vw,92px);letter-spacing:-.04em;line-height:1;margin:14px 0 20px}
h1 span{font-weight:400;color:#635f5c}
p{max-width:625px;color:#514f4b;margin:0 0 22px}main{padding:clamp(36px,7vw,80px) 0 32px}
small{font:13px/1.5 ui-monospace,monospace;letter-spacing:.045em}
h2{font-size:22px;letter-spacing:-.03em;margin:0 0 8px}
section{padding:28px 0;border-top:1px solid #d4d2ce}
.line{border:1px solid #cfcdc8;padding:7px 7px 7px 16px;background:white;border-radius:12px;justify-content:space-between;max-width:590px;direction:ltr}
.line+p{margin-top:14px;font-size:15px}code,pre{font:15px/1.5 ui-monospace,monospace;overflow-wrap:anywhere}
button,.links a{display:inline-block;cursor:pointer;padding:12px 20px;background:#171717;border:1px solid #171717;color:white;text-decoration:none;border-radius:7px;font:600 15px/1.3 system-ui;white-space:nowrap}
.links{flex-wrap:wrap;gap:10px}.links a{padding:14px 23px}.links button,nav button{background:transparent;color:inherit}nav button{font-size:14px;border:0;padding:7px}
button:hover,.links a:hover{background:#42413e;color:white}
details{margin-top:17px}summary{cursor:pointer;font-size:15px}pre{white-space:pre-wrap;padding:18px;background:#ededeb;direction:ltr;border-radius:9px}
footer{border-top:1px solid #d4d2ce;border-bottom:0;color:#514f4b;flex-wrap:wrap}html[dir=rtl] :is(h1,h2,.brand){letter-spacing:0}
@media(max-width:510px){nav{gap:5px}header{min-height:70px}code{font-size:12px}.line{padding-inline:10px 6px;gap:5px}.links>*{width:100%;text-align:center}.line button{padding:12px;font-size:14px}.brand{font-size:17px}}
</style>
<header><div class="brand" dir="ltr">${logo}OpenSiraj</div><nav><button id="language" lang="ar">العربية</button>${available?'<a href="'+repo+'">GitHub ↗</a>':''}</nav></header>
<main>
<small>CLOUDFLARE CODE MODE · v${version}</small>
<h1 dir="ltr">OpenSiraj <span>MCP</span></h1>
<p data-ar="ابدأ بأداة كشّاف. اطلب من مساعدك العثور على شركات، ومراجعة مصادر بيانات أصحاب القرار، وتصدير النتائج إلى CSV أو JSON.">Start with Kashaf. Ask your agent to find businesses, check the evidence behind decision makers and export a shortlist to CSV or JSON.</p>
<div class="line"><code>https://opensiraj.com/mcp</code><button data-copy="url" data-ar="نسخ الرابط">Copy URL</button></div>
${available?`<p data-ar="أضف الرابط إلى مساعدك لاكتشاف الأدوات. لتنفيذ البحث، يحتاج المساعد إذنك بتشغيل أمر على جهازك أو اتصالًا محليًا من الخيارات أدناه.">Add the URL to discover tools. To run a search, your agent needs permission to run a local command or a desktop connection below.</p>
`:`<p data-ar="أضف الرابط إلى مساعدك لاكتشاف أدوات OpenSiraj. البحث يحتاج نسخة محلية من كشّاف. التحميل العام مغلق حاليًا.">Add the URL to your agent to explore OpenSiraj tools. Business searches require the local client. Public downloads are closed.</p>`}
</main>
${available?`<section>
<h2 data-ar="وصّل OpenSiraj بجهازك">Connect your desktop</h2>
<p data-ar="بعد موافقتك، يجهز كشاف المحرك المغلق ومتصفحًا عند الحاجة مع أول طلب محلي. يستخدم البحث اتصالك بالإنترنت للتواصل مع خدمات الخرائط والأدلة ومواقع الشركات.">After you approve, the first local action installs the proprietary engine and a browser if needed. Searches use your internet connection to reach map services, directories and business websites.</p>
<div class="links"><a href="${vscode}">VS Code ↗</a><a href="${cursor}">Cursor ↗</a><a href="${bundle}">Claude Desktop ↓</a><button data-copy="config" data-ar="نسخ إعدادات MCP">Copy MCP config</button></div>
<details><summary data-ar="متطلبات التشغيل وإعدادات البرامج الأخرى">Requirements and other MCP hosts</summary>
<p data-ar="يدعم macOS وLinux بمعالجات x64 وARM64، وWindows بمعالج x64. يلزم Node.js 22.13 أو أحدث. بعض البرامج توفره. تحتاج روابط npx إلى Node وnpm على الجهاز.">macOS and Linux on x64 or ARM64, Windows on x64. Node.js 22.13 or newer is required. Some bundle hosts provide it. The npx links need Node and npm installed locally.</p>
<pre id="config">${JSON.stringify(setupGuide.localMcp,null,2)}</pre></details>
</section>
<section>
<h2 data-ar="جرّب طلبك الأول">Try a first request</h2>
<p data-ar="عاين عيادات الأسنان في الإسكندرية بمصر واعرض عليّ المنطقة قبل البحث. بعد موافقتي ابحث عن خمسة أصحاب قرار في حدود ٢٠ ميجابايت، واعرض دليل كل اسم.">Preview dental clinics in Alexandria, Egypt. Show me the area first. After I confirm, look for five decision makers within 20 MB and show the source for each name.</p>
</section>
<footer><a href="${repo}/releases/tag/v${version}" data-ar="تحميلات الإصدار ↗">Release downloads ↗</a><a href="${repo}#readme" data-ar="التوثيق والخصوصية ↗">Documentation and privacy ↗</a></footer>
`:`
<section>
<h2 data-ar="أدوات OpenSiraj">OpenSiraj tools</h2>
<p data-ar="كشّاف يبحث عن الشركات حسب النشاط والمنطقة، ويعرض مصادر بيانات التواصل، ويصدّر النتائج بصيغتي CSV وJSON.">Kashaf finds businesses by activity and place, shows contact evidence and exports results in CSV and JSON.</p>
</section>
<section>
<h2 data-ar="جرّب الاتصال">Test your connection</h2>
<p data-ar="اطلب من المساعد عرض أدوات OpenSiraj والإجراءات المتاحة في كشّاف.">Ask your agent to list OpenSiraj tools and show what Kashaf can do.</p>
<pre>async () =&gt; codemode.list_tools({})</pre>
</section>
<footer><span>OpenSiraj MCP</span><span>v${version}</span></footer>`}
<script nonce="${nonce}">
const lang=document.querySelector('#language');
document.querySelectorAll('[data-ar]').forEach(el=>el.dataset.en=el.textContent);
function switchLanguage(){
  const ar=document.documentElement.lang==='en';
  document.documentElement.lang=ar?'ar':'en';
  document.documentElement.dir=ar?'rtl':'ltr';
  lang.lang=ar?'en':'ar';lang.textContent=ar?'English':'العربية';
  document.querySelectorAll('[data-ar]').forEach(el=>{el.textContent=ar?el.dataset.ar:el.dataset.en});
}
lang.onclick=switchLanguage;
if(navigator.language.startsWith('ar'))switchLanguage();
document.querySelectorAll('[data-copy]').forEach(el=>el.onclick=async()=>{
 const text=el.dataset.copy==='url'?'https://opensiraj.com/mcp':document.querySelector('#config').textContent;
 const ar=document.documentElement.lang==='ar';const old=ar?el.dataset.ar:el.dataset.en;
 try{await navigator.clipboard.writeText(text);el.textContent=ar?'تم النسخ':'Copied';setTimeout(()=>{if(ar===(document.documentElement.lang==='ar'))el.textContent=old},1500)}
 catch{window.prompt(ar?'انسخ النص':'Copy this text',text)}
});
</script></html>`;
}
