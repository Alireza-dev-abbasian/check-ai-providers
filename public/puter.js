'use strict';
// Isolate third-party SDK storage from the playground. No browser persistent storage is used.
function memoryStorage(){const m=new Map();return {getItem:k=>m.has(String(k))?m.get(String(k)):null,setItem:(k,v)=>m.set(String(k),String(v)),removeItem:k=>m.delete(String(k)),clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size;}};}
let protectedStorage=false;
try{for(const key of ['localStorage','sessionStorage'])Object.defineProperty(window,key,{value:memoryStorage(),configurable:false});Object.defineProperty(window,'indexedDB',{value:undefined,configurable:false});protectedStorage=true;}catch{}
// No SDK console output: some libraries log request objects that may contain tokens.
window.console={log(){},warn(){},error(){},info(){},debug(){},trace(){},group(){},groupEnd(){}};
let networkBudget=null,active=null,ready=false;
function permit(){if(networkBudget===null)return;if(networkBudget<=0)throw new Error('SDK automatic retry/fallback blocked: one network request per explicit operation');networkBudget--;}
const realFetch=window.fetch.bind(window);
window.fetch=(...args)=>{try{permit();return realFetch(...args);}catch(e){return Promise.reject(e);}};
const realSend=XMLHttpRequest.prototype.send;
XMLHttpRequest.prototype.send=function(...args){permit();return realSend.apply(this,args);};
function status(s){document.getElementById('status').textContent=s;}
function clean(v){const blocked=/authorization|cookie|(?:access|refresh|auth)[_-]?token|api[-_]?key|secret|^token$/i;if(Array.isArray(v))return v.map(clean);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,blocked.test(k)?'[REDACTED]':clean(x)]));if(typeof v==='string'){let s=v;if(window.puter?.authToken)s=s.split(window.puter.authToken).join('[REDACTED]');return s.replace(/Bearer\s+\S+/gi,'Bearer [REDACTED]');}return v;}
function reply(id,result,error){parent.postMessage({id,result:clean(result),error:clean(error)},location.origin);}
if(protectedStorage){const script=document.createElement('script');script.src='https://js.puter.com/v2/';script.onload=()=>{ready=true;status('SDK ready; disconnected');};script.onerror=()=>status('Official SDK failed to load');document.head.append(script);}else status('Disabled: browser cannot isolate persistent storage');
document.getElementById('connect').onclick=async()=>{if(!ready)return;networkBudget=null;try{await puter.auth.signIn({attempt_temp_user_creation:false});status('Connected');parent.postMessage({type:'puter-connected'},location.origin);}catch(e){status(JSON.stringify(clean(e)));}finally{networkBudget=0;}};
document.getElementById('disconnect').onclick=async()=>{networkBudget=null;try{if(ready)await puter.auth.signOut();}finally{localStorage.clear();sessionStorage.clear();status('Disconnected');networkBudget=0;parent.postMessage({type:'puter-disconnected'},location.origin);}};
window.addEventListener('message',async e=>{
 if(e.origin!==location.origin||e.source!==parent)return;const {id,action,data}=e.data??{};
 if(action==='stop'){active?.abort();return;}
 if(!ready)return reply(id,null,'SDK not loaded');
 if(active)return reply(id,null,'Another Puter request is active');
 try{
  if(action==='disconnect'){await document.getElementById('disconnect').onclick();return reply(id,{status:'Disconnected'});}
  networkBudget=1;
  if(action==='test'){const user=await puter.auth.getUser();return reply(id,{ok:true,note:'Official SDK getUser; no inference.',user:{username:user.username}});}
  if(action==='models'){
   const raw=await puter.ai.listModels();const list=Array.isArray(raw)?raw:raw.models??[];
   return reply(id,{ok:true,models:list.map(m=>({id:m.id??m.model??m.name,name:m.name??m.id,provider:'Puter.js',free:'Unknown',freeEvidence:null,freeTier:'User-pays account allocation; not guaranteed zero cost',source:'Official SDK listModels (catalog)',contextLength:m.context??m.context_length??null,maxOutputTokens:null,inputPrice:null,outputPrice:null,priceUnit:null,text:null,vision:null,streaming:null,tools:null,raw:m}))});
  }
  if(action==='usage')return reply(id,{ok:true,account:null,note:'N/A: account remaining quota not exposed by this adapter. Check Puter dashboard.'});
  if(action==='chat'){
   if(data.freeOnly!==false)throw new Error('Free Only blocks unverified Puter costs');
   active=new AbortController();let answer='',first=null,raw=null,usage=null;const start=performance.now();
   const options={model:data.model,stream:data.stream,temperature:data.temperature??undefined,max_tokens:data.maxTokens,signal:active.signal};
   const r=await puter.ai.chat(data.messages,false,options);
   if(data.stream&&r?.[Symbol.asyncIterator]){for await(const part of r){raw=part;usage=part.usage??usage;const s=part.text??part.message?.content??'';if(typeof s==='string'&&s){if(first===null)first=Math.round(performance.now()-start);answer+=s;parent.postMessage({id,type:'delta',text:answer},location.origin);}}}
   else{raw=r;usage=r.usage??null;answer=typeof r==='string'?r:r.message?.content??r.text??'';if(typeof answer!=='string')answer=JSON.stringify(answer);if(answer)first=Math.round(performance.now()-start);parent.postMessage({id,type:'delta',text:answer},location.origin);}
   if(!answer)throw new Error('No text returned by official SDK');
   const metrics={provider:'Puter.js',model:data.model,httpStatus:null,durationMs:Math.round(performance.now()-start),ttftMs:data.stream?first:null,inputTokens:usage?.input_tokens??usage?.prompt_tokens??null,outputTokens:usage?.output_tokens??usage?.completion_tokens??null,totalTokens:usage?.total_tokens??null,reasoningTokens:null,cachedTokens:null,requestCost:null,remainingRequests:null,remainingCredits:null,resetAt:null,freeTier:'User-pays; pricing/allowance unknown'};
   return reply(id,{ok:true,text:answer,metrics,debug:{requestURL:'Official SDK (HTTP details N/A)',requestMethod:'N/A',requestHeaders:'N/A: SDK-managed',requestBody:{messages:data.messages,options:{...options,signal:undefined}},responseHeaders:null,rawResponse:raw,rawUsage:usage,rawError:null,rateLimitHeaders:null,note:'Streaming rawResponse contains last SDK chunk. SDK exposes no full HTTP telemetry. Retries/fallback are blocked at network boundary.'}});
  }
 }catch(err){reply(id,null,{message:err.message,...clean(err)});}finally{active=null;networkBudget=0;}
});
