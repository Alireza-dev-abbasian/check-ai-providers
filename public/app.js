'use strict';
const $=id=>document.getElementById(id),NA=x=>x===null||x===undefined?'N/A':String(x);
let sessionToken,providers=[],catalog={},connected={},history=[],busy=false,controller,compareController;
let localStats={total:0,successful:0,failed:0,stopped:0,knownCost:0,unknownCostRequests:0,reportedInputTokens:0,reportedOutputTokens:0,reportedTotalTokens:0,reportedReasoningTokens:0,reportedCachedTokens:0,unknownUsageRequests:0},serverStats={...localStats},puterStats={...localStats};
const selected=new Map(),accountUsage={};
const text=(tag,value,parent)=>{const e=document.createElement(tag);e.textContent=value;if(parent)parent.append(e);return e;};
function notice(v){$('notice').textContent=typeof v==='string'?v:JSON.stringify(v,null,2);}
async function api(url,data,method){const r=await fetch(url,{method:method??(data===undefined?'GET':'POST'),headers:{'Content-Type':'application/json','X-Session':sessionToken},...(data===undefined?{}:{body:JSON.stringify(data)})});const j=await r.json();if(!r.ok)throw new Error(typeof j.error==='string'?j.error:JSON.stringify(j.error));return j;}
function debug(title,data){const d=document.createElement('details');text('summary',title,d);text('pre',JSON.stringify(data,null,2),d);$('requests').prepend(d);}
function result(target,r){target.replaceChildren();target.className='provider-result';text('p',r.models?`${r.models.length.toLocaleString('fa-IR')} مدل دریافت شد؛ از بخش گفت‌وگو یک مدل انتخاب کنید.`:r.error?'خطا: '+(typeof r.error==='string'?r.error:JSON.stringify(r.error)):r.account?'اطلاعات مصرف حساب دریافت شد.':r.status&&typeof r.status==='string'?r.status:r.ok?'درخواست انجام شد.':'نتیجه درخواست را در جزئیات ببینید.',target);const d=document.createElement('details');text('summary','جزئیات پاسخ سرویس',d);text('pre',JSON.stringify(r,null,2),d);target.append(d);if(r.debug)debug('Metadata request',r.debug);}
function updateStats(){for(const k of Object.keys(localStats))localStats[k]=(serverStats[k]??0)+(puterStats[k]??0);$('session').textContent=JSON.stringify({...localStats,tokenCoverage:'Reported token subtotals only; missing token counts remain unknown',costCurrency:'USD (only costs explicitly reported in USD)',costCoverage:localStats.unknownCostRequests?'Partial: other request costs N/A':'Reported',totalSessionCost:localStats.unknownCostRequests?null:localStats.knownCost,accountUsage:'Separate: Check Usage per provider'},null,2);renderSessionSummary();}
function renderSessionSummary(){const host=$('sessionSummary');if(!host)return;host.replaceChildren();for(const[label,value]of [['درخواست‌های این نشست',localStats.total],['درخواست موفق',localStats.successful],['توکن گزارش‌شده',localStats.reportedTotalTokens],['هزینه کل نشست',localStats.unknownCostRequests?'N/A':localStats.knownCost+' USD']]){const card=document.createElement('div');card.className='stat';text('span',label,card);text('strong',typeof value==='number'?value.toLocaleString('fa-IR'):value,card);host.append(card);}}
function renderProviders(){
 const host=$('providers');host.replaceChildren();
 for(const p of providers){
  const card=document.createElement('details');card.className='provider-card';card.open=p.id==='openrouter';const heading=document.createElement('summary');text('span',p.name,heading);const badge=text('span','متصل نشده',heading);badge.className='provider-state';badge.dataset.providerStatus=p.id;card.append(heading);const f=document.createElement('fieldset');text('legend',p.name,f);
  for(const [label,url]of [['وب‌سایت رسمی',p.website],['ساخت کلید API',p.keys],['مستندات',p.docs]])if(url){const a=text('a',label,f);a.href=url;a.target='_blank';a.rel='noopener noreferrer';f.append(' | ');}
  text('p','وضعیت استفاده رایگان: '+p.freeTier,f);
  const out=document.createElement('div');
  const fields={};
  if(p.id==='puter'){
   text('p','اتصال رسمی Puter داخل کادر زیر؛ SDK در حافظه محدود شده است. Free Only آن را مسدود می‌کند چون قیمت صفر قابل تضمین نیست.',f);
   const frame=document.createElement('iframe');frame.src='/puter.html';frame.id='puterFrame';frame.title='Official Puter SDK connection';f.append(frame);
  }else{
   for(const [name,label,type,value]of [['key','API Key','password',''],...(['cloudflare','gemini','cerebras'].includes(p.id)?[['accountId',p.id==='cloudflare'?'شناسه حساب Cloudflare':p.id==='gemini'?'شناسه پروژه Google':'شناسه سازمان Cerebras (اختیاری)','text','']]:[]),['base','Base URL','url',p.base],...(['openai','anthropic','mistral'].includes(p.id)?[['adminKey','Optional Admin Usage API Key','password','']]:[]),...(['gemini','kilo','pollinations'].includes(p.id)?[['clientId',p.id==='kilo'?'آدرس عمومی مشخصات برنامه OAuth':p.id==='pollinations'?'App Key برای OAuth (اختیاری)':'Google OAuth Client ID','text','']]:[]),...(p.id==='gemini'?[['clientSecret','Google OAuth Client Secret','password','']]:[])]){
    const l=text('label',label+' ',f),i=document.createElement('input');i.type=type;i.value=value;i.autocomplete='off';i.dir='ltr';if(name==='base'&&!['custom','ollama'].includes(p.id))i.readOnly=true;l.append(i);fields[name]=i;
   }
   const connect=text('button','۱. ذخیره اتصال',f);connect.className='primary';connect.onclick=async()=>{try{const data=Object.fromEntries(Object.entries(fields).map(([k,i])=>[k,i.value.trim()]));const r=await api(`/api/providers/${p.id}/connect`,data);fields.key.value='';if(fields.adminKey)fields.adminKey.value='';connected[p.id]=r.status;notice(r.status);refreshSelectors();}catch(e){notice(e.message);}};
   if(p.oauth){const oauth=text('button','ورود با حساب سرویس (OAuth)',f);oauth.onclick=async()=>{const popup=window.open('about:blank','provider-oauth','width=650,height=760');try{const r=await api(`/api/providers/${p.id}/oauth`,{clientId:fields.clientId?.value,clientSecret:fields.clientSecret?.value,accountId:fields.accountId?.value});if(fields.clientSecret)fields.clientSecret.value='';if(popup)popup.location=r.url;else notice('Popup blocked; allow popups and retry.');}catch(e){popup?.close();notice(e.message);}};}
  }
  for(const [label,action]of [['بررسی اتصال','test'],['۲. دریافت مدل‌ها','models'],['بررسی مصرف حساب','usage'],['قطع اتصال','disconnect']]){
   const b=text('button',label,f);b.onclick=async()=>{
    b.disabled=true;
    try{
     let r;
     if(p.id==='puter'){
      r=await puterCall(action);
      if(action==='models'){catalog.puter=r.models;renderModels();refreshSelectors();}
      if(action==='disconnect'){delete connected.puter;catalog.puter=[];renderModels();refreshSelectors();}
     }else if(action==='disconnect'){
      r=await api(`/api/providers/${p.id}`,undefined,'DELETE');delete connected[p.id];catalog[p.id]=[];for(const[k,v]of selected)if(v.provider===p.id)selected.delete(k);renderModels();refreshSelectors();
     }else{
      r=await api(`/api/providers/${p.id}/${action}`,{});
      if(r.models){catalog[p.id]=r.models;renderModels();refreshSelectors();}
      if(action==='test'&&r.ok){connected[p.id]=r.verified===false?'Catalog accessible; key unverified':'Metadata checked';refreshSelectors();}
      if(action==='usage'){accountUsage[p.id]=r.account??null;updateQuota();}
     }
     result(out,r);
    }catch(e){notice(e.message);result(out,{error:e.message});}finally{b.disabled=false;}
   };
  }
  f.append(out);card.append(f);host.append(card);
 }
}
function refreshSelectors(){for(const badge of document.querySelectorAll('[data-provider-status]')){const active=!!connected[badge.dataset.providerStatus];badge.textContent=active?'اتصال ذخیره شده':'متصل نشده';badge.classList.toggle('connected',active);}const old=$('provider').value;$('provider').replaceChildren();for(const p of providers)if(connected[p.id]){const o=text('option',p.name,$('provider'));o.value=p.id;}if([...$('provider').options].some(o=>o.value===old))$('provider').value=old;refreshModels();}
function refreshModels(){const id=$('provider').value,old=$('model').value;$('model').replaceChildren();for(const m of catalog[id]??[]){const o=text('option',`${m.id} [${m.free}]`,$('model'));o.value=m.id;if(m.text===false)o.disabled=true;}if([...$('model').options].some(o=>o.value===old))$('model').value=old;$('connectionStatus').textContent=connected[id]?'اتصال '+(providers.find(p=>p.id===id)?.name??id)+' ذخیره شده است؛ پاسخ واقعی، دسترسی مدل را تأیید می‌کند.':'هنوز سرویسی متصل نیست؛ از بخش ۱ شروع کنید.';updateQuota();}
function updateQuota(){const id=$('provider').value;$('remainingQuota').textContent='آخرین بررسی سهمیه حساب: '+(accountUsage[id]?JSON.stringify(accountUsage[id]):'N/A');}
function table(headers,parent){const t=document.createElement('table'),h=document.createElement('tr');headers.forEach(v=>text('th',v,h));t.append(h);parent.append(t);return t;}
function renderModels(){
 $('models').replaceChildren();if(!Object.values(catalog).some(list=>list.length)){text('p','هنوز مدلی دریافت نشده است. در کارت سرویس، «دریافت مدل‌ها» را بزنید.',$('models')).className='empty-hint';return;}const t=table(['Compare','Provider','Name','Model ID','Free / Paid / Unknown','Free evidence / allocation','Context','Max Output','Input Price','Output Price','Price Unit','Text','Vision','Streaming','Tools','Source'],$('models'));
 for(const [id,list]of Object.entries(catalog))for(const m of list){if($('freeModels').checked&&m.free!=='Free')continue;if(!`${m.name} ${m.id} ${id}`.toLowerCase().includes($('search').value.toLowerCase()))continue;
  const tr=document.createElement('tr'),td=document.createElement('td'),cb=document.createElement('input');cb.type='checkbox';cb.disabled=m.text===false;const key=id+'\n'+m.id;cb.checked=selected.has(key);cb.onchange=()=>cb.checked?selected.set(key,{provider:id,model:m.id}):selected.delete(key);td.append(cb);tr.append(td);
  [m.provider,m.name,m.id,m.free,(m.freeEvidence??'Unverified')+'; '+m.freeTier,m.contextLength,m.maxOutputTokens,m.inputPrice,m.outputPrice,m.priceUnit,m.text,m.vision,m.streaming,m.tools,m.source].forEach(v=>text('td',NA(v),tr));t.append(tr);
 }
}
function clearChat(){if(busy)return;history=[];$('messages').replaceChildren();$('message').value='';}
function changeModel(){if(!busy&&!$('carry').checked)clearChat();$('manualModel').value='';}
$('provider').onchange=()=>{changeModel();refreshModels();};$('model').onchange=changeModel;
$('search').oninput=renderModels;$('freeModels').onchange=renderModels;$('clearChat').onclick=clearChat;$('newChat').onclick=clearChat;
function article(role,model){const a=document.createElement('article');a.className=role==='User'?'user-message':'assistant-message';text('strong',(role==='User'?'شما':'پاسخ مدل')+(model?' — '+model:''),a);const body=document.createElement('div');body.dir='auto';a.append(body);$('messages').append(a);return {a,body};}
function markdown(el,s){el.innerHTML=DOMPurify.sanitize(marked.parse(s),{FORBID_TAGS:['img','iframe','video','audio','style'],FORBID_ATTR:['style']});for(const a of el.querySelectorAll('a')){a.rel='noopener noreferrer';a.target='_blank';}}
function showMetrics(parent,m){
 const d=document.createElement('details');text('summary','مصرف، زمان پاسخ و سهمیه این درخواست',d);const dl=document.createElement('dl');
 for(const[k,v]of Object.entries(m??{})){text('dt',k,dl);text('dd',v&&typeof v==='object'?JSON.stringify(v):NA(v),dl);}
 for(const[k,v]of [['Quota Reset',m?.resetAt],['Retry At',m?.retryAt],['Token Reset',m?.tokenResetAt]])if(v){text('dt',k,dl);const dd=document.createElement('dd');dd.dataset.reset=v;dl.append(dd);}
 d.append(dl);parent.append(d);if(m?.generationId&&['OpenRouter','Vercel AI Gateway'].includes(m.provider)){const b=text('button','Check reported generation cost (metadata only)',parent);b.onclick=async()=>{try{const id=providers.find(p=>p.name===m.provider).id;const r=await api(`/api/providers/${id}/generation`,{generationId:m.generationId});text('pre',JSON.stringify(r.data??r,null,2),parent);debug('Official generation lookup',r.debug);}catch(e){notice(e.message);}};}tick();
}
function tick(){for(const e of document.querySelectorAll('[data-reset]')){const ms=new Date(e.dataset.reset)-Date.now();e.textContent=new Intl.DateTimeFormat('fa-IR',{dateStyle:'full',timeStyle:'long',timeZone:'Asia/Tehran'}).format(new Date(e.dataset.reset))+' | Countdown: '+(ms<=0?'0':Math.ceil(ms/1000)+'s');}}
setInterval(tick,1000);
function payload(provider,model,messages){return {provider,model,messages,freeOnly:$('freeOnly').checked,stream:$('stream').checked,temperature:$('temperature').value===''?null:Number($('temperature').value),maxTokens:Number($('maxTokens').value)};}
async function generate(b,signal,onText){
 if(b.provider==='puter')return puterGenerate(b,signal,onText);
 const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json','X-Session':sessionToken},body:JSON.stringify(b),signal});
 if(!r.ok){const j=await r.json();debug('Request rejected / HTTP '+r.status,{requestURL:'/api/chat',requestMethod:'POST',requestBody:b,responseHeaders:Object.fromEntries(r.headers),rawError:j});throw new Error('HTTP '+r.status+': '+(j.error||JSON.stringify(j)));}
 const reader=r.body.getReader(),decoder=new TextDecoder();let buffer='',answer='',doneResult=null;
 const line=s=>{if(!s.trim())return;const j=JSON.parse(s);if(j.type==='delta'){answer+=j.text;onText(answer);}if(j.type==='error')notice(j.error);if(j.type==='done'){doneResult=j;if(j.stats){serverStats=j.stats;updateStats();}debug(`${b.provider} / ${b.model} / HTTP ${NA(j.metrics?.httpStatus)}`,j.debug);}};
 while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});let i;while((i=buffer.indexOf('\n'))!==-1){line(buffer.slice(0,i));buffer=buffer.slice(i+1);}}
 buffer+=decoder.decode();if(buffer.trim())line(buffer);if(!doneResult)throw new Error('Connection ended without a final usage report');return doneResult;
}
function lock(on){busy=on;for(const id of ['send','regenerate','provider','model','manualModel','clearChat','newChat','compare'])$(id).disabled=on;$('stop').disabled=!on;}
async function send(regenerate=false){
 if(busy)return;const provider=$('provider').value,model=$('manualModel').value.trim()||$('model').value;
 if(!provider||!model)return notice('ابتدا Provider را متصل و مدل را انتخاب کنید.');
 let messages=history.map(m=>({role:m.role,content:m.content}));
 if(regenerate){if(messages.at(-1)?.role==='assistant')messages.pop();if(messages.at(-1)?.role!=='user')return notice('پیامی برای Regenerate وجود ندارد.');}
 else{const prompt=$('message').value.trim();if(!prompt)return;messages.push({role:'user',content:prompt});article('User').body.textContent=prompt;$('message').value='';}
 const sys=$('system').value;if(sys)messages.unshift({role:'system',content:sys});
 controller=new AbortController();lock(true);let answer='';const view=article('Assistant',provider+' / '+model);
 try{
  const r=await generate(payload(provider,model,messages),controller.signal,s=>{answer=s;markdown(view.body,s);});
  showMetrics(view.a,r.metrics);if(r.ok){history=messages.filter(m=>m.role!=='system');history.push({role:'assistant',content:r.text||answer});}
  else{history=messages.filter(m=>m.role!=='system');text('pre','Provider Error: '+JSON.stringify(r.debug?.rawError??r.error),view.a);}
 }catch(e){text('pre',e.name==='AbortError'?'Stopped. هزینه یا مصرف نهایی ممکن است توسط سرویس گزارش نشود.':e.message,view.a);history=messages.filter(m=>m.role!=='system');}
 finally{if(answer){const copy=text('button','Copy',view.a);copy.onclick=()=>navigator.clipboard.writeText(answer).catch(e=>notice(e.message));}lock(false);try{serverStats=await api('/api/stats');updateStats();}catch{} }
}
$('send').onclick=()=>send();$('regenerate').onclick=()=>send(true);$('stop').onclick=()=>controller?.abort();
$('message').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send();}};
$('freeOnly').onchange=()=>{if(!$('freeOnly').checked)notice('Free Only خاموش شد: درخواست‌ها ممکن است هزینه داشته باشند.');};
$('compare').onclick=async()=>{
 if(busy)return;const entries=[...selected.values()];if(!entries.length)return notice('حداقل یک مدل انتخاب کنید.');
 const prompt=$('comparePrompt').value;if(!prompt.trim())return;
 lock(true);compareController=new AbortController();controller=compareController;$('stopCompare').disabled=false;$('comparison').replaceChildren();
 const t=table(['Provider','Model','Response','Status','Latency ms','Input Tokens','Output Tokens','Total Tokens','Cost','Remaining Quota'],$('comparison'));
 // Sequential, one user-authorized request per selected model. Abort stops the remaining batch.
 for(const v of entries){if(compareController.signal.aborted)break;const tr=document.createElement('tr');const cells=Array.from({length:10},()=>text('td','N/A',tr));t.append(tr);cells[0].textContent=v.provider;cells[1].textContent=v.model;cells[3].textContent='Sending';
  try{const r=await generate(payload(v.provider,v.model,[{role:'user',content:prompt}]),compareController.signal,s=>cells[2].textContent=s);const m=r.metrics??{};[r.ok?'Success':'Error',m.durationMs,m.inputTokens,m.outputTokens,m.totalTokens,m.requestCost,m.remainingRequests].forEach((x,i)=>cells[i+3].textContent=NA(x));if(!r.ok)cells[2].textContent+='\n'+JSON.stringify(r.debug?.rawError??r.error);}
  catch(e){cells[3].textContent=e.name==='AbortError'?'Stopped':'Error';cells[2].textContent=e.message;}
 }
 $('stopCompare').disabled=true;lock(false);serverStats=await api('/api/stats');updateStats();
};
$('stopCompare').onclick=()=>compareController?.abort();
// Puter bridge: SDK isolated in a frame with in-memory browser storage and one-network-call inference budget.
const puterPending=new Map();let sequence=0;
function puterCall(action,data={},signal,onText){return new Promise((resolve,reject)=>{
 const frame=$('puterFrame');if(!frame)return reject(new Error('Puter frame unavailable'));const id=++sequence;
 const abort=()=>{frame.contentWindow.postMessage({id,action:'stop'},location.origin);puterPending.delete(id);reject(new DOMException('Stopped','AbortError'));};
 if(signal?.aborted)return abort();signal?.addEventListener('abort',abort,{once:true});
 puterPending.set(id,{resolve:r=>{signal?.removeEventListener('abort',abort);resolve(r);},reject:e=>{signal?.removeEventListener('abort',abort);reject(e);},onText});frame.contentWindow.postMessage({id,action,data},location.origin);
});}
window.addEventListener('message',async e=>{
 if(e.origin!==location.origin)return;
 if(e.data?.type==='oauth-connected'){providers=await api('/api/providers');for(const p of providers)if(p.connected)connected[p.id]=p.connectionStatus;refreshSelectors();notice('OAuth connected. Load Models to continue.');return;}
 if(e.source!==$('puterFrame')?.contentWindow)return;
 if(e.data?.type==='puter-connected'){connected.puter='Official SDK connected';refreshSelectors();return;}
 if(e.data?.type==='puter-disconnected'){delete connected.puter;refreshSelectors();return;}
 const item=puterPending.get(e.data?.id);if(!item)return;if(e.data.type==='delta'){item.onText?.(e.data.text);return;}puterPending.delete(e.data.id);if(e.data.error)item.reject(new Error(JSON.stringify(e.data.error)));else item.resolve(e.data.result);
});
async function puterGenerate(b,signal,onText){
 if(b.freeOnly)throw new Error('Free Only blocks Puter: zero-cost account inference cannot be verified.');
 puterStats.total++;
 try{const r=await puterCall('chat',b,signal,onText);puterStats.successful++;for(const[field,total]of [['inputTokens','reportedInputTokens'],['outputTokens','reportedOutputTokens'],['totalTokens','reportedTotalTokens'],['reasoningTokens','reportedReasoningTokens'],['cachedTokens','reportedCachedTokens']])if(Number.isFinite(r.metrics?.[field]))puterStats[total]+=r.metrics[field];if(r.metrics?.inputTokens==null||r.metrics?.outputTokens==null)puterStats.unknownUsageRequests++;puterStats.unknownCostRequests++;updateStats();debug('Puter official SDK (HTTP fields unavailable)',r.debug);return r;}
 catch(e){debug('Puter SDK error',{rawError:e.message,httpStatus:null});if(e.name==='AbortError')puterStats.stopped++;else puterStats.failed++;puterStats.unknownUsageRequests++;puterStats.unknownCostRequests++;updateStats();throw e;}
}
(async()=>{try{const r=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});sessionToken=(await r.json()).token;providers=await api('/api/providers');renderProviders();refreshSelectors();renderModels();updateStats();}catch(e){notice(e.message);}})();
