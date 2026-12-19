import express from 'express';
import {randomBytes,createHash} from 'node:crypto';
import {readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {sanitize,classify,normalizeModel,headersFor,modelPath,chatRequest,chunk,usageMetrics,resetTime} from './providers/core.js';
const root=path.dirname(fileURLToPath(import.meta.url));
const providers={};
for(const f of await readdir(path.join(root,'providers'))) if(f!=='core.js'&&f.endsWith('.js')) {const p=(await import(`./providers/${f}`)).default;providers[p.id]=p;}
const sessions=new Map(),pending=new Map();
const token=()=>randomBytes(32).toString('base64url');
const app=express();app.disable('x-powered-by');
const port=Number(process.env.PORT||3000);
if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Invalid PORT');
const localOrigins=[`http://localhost:${port}`,`http://127.0.0.1:${port}`,`http://[::1]:${port}`];
const allowed=new Set([`localhost:${port}`,`127.0.0.1:${port}`,`[::1]:${port}`]);
app.use((req,res,next)=>{
  if(!allowed.has(req.headers.host)) return res.status(403).json({error:'Localhost Host required'});
  if(req.headers.origin && !localOrigins.includes(req.headers.origin)) return res.status(403).json({error:'Cross-origin request refused'});
  res.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':req.path==='/puter.html'?'SAMEORIGIN':'DENY'});next();
});
app.use(express.json({limit:'2mb'}));
app.post('/api/session',(req,res)=>{if(!req.is('application/json'))return res.sendStatus(415);const id=token();sessions.set(id,{connections:{},updated:Date.now(),stats:{total:0,successful:0,failed:0,stopped:0,knownCost:0,unknownCostRequests:0,reportedInputTokens:0,reportedOutputTokens:0,reportedTotalTokens:0,reportedReasoningTokens:0,reportedCachedTokens:0,unknownUsageRequests:0}});res.json({token:id});});
app.use('/api',(req,res,next)=>{const s=sessions.get(req.get('X-Session'));if(!s)return res.status(401).json({error:'Refresh the page to begin a memory-only session'});s.updated=Date.now();req.session=s;next();});
app.get('/api/providers',(req,res)=>res.json(Object.values(providers).sort((a,b)=>{const order=['openrouter','zai','cloudflare','groq','gemini'];const rank=id=>order.includes(id)?order.indexOf(id):99;return rank(a.id)-rank(b.id);}).map(p=>({...p,connected:!!req.session.connections[p.id],connectionStatus:req.session.connections[p.id]?.status??'Disconnected'}))));
function credentials(p,b) {
  const base=(p.id==='custom'||p.id==='ollama'?b.base||p.base:p.base).replace(/\/$/,'');
  const u=new URL(base);
  if(u.username||u.password||u.search||u.hash)throw new Error('Base URL cannot contain credentials, query or fragment');
  if(p.id==='ollama' && (!['localhost','127.0.0.1','[::1]'].includes(u.hostname)||u.protocol!=='http:'))throw new Error('Ollama Local must use HTTP loopback');
  if(p.id==='custom' && u.protocol!=='https:' && !(u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)))throw new Error('Custom URL requires HTTPS or HTTP loopback');
  if(!['ollama','custom','kilo'].includes(p.id)&&!b.key)throw new Error('API Key required');
  if(p.id==='cloudflare'&&!/^[a-f0-9]{32}$/i.test(b.accountId||''))throw new Error('Cloudflare Account ID must be 32 hexadecimal characters');
  return {key:b.key||'',accountId:b.accountId||'',adminKey:b.adminKey||'',base,models:[],status:'Credentials stored; not verified',accountUsage:null};
}
function get(req) {const p=providers[req.params.id];if(!p)throw new Error('Unknown provider');const c=req.session.connections[p.id];if(!c)throw new Error('Connect this provider first');return {p,c};}
function secrets(c){return [c.key,c.clientSecret,c.refreshToken,c.adminKey,c.profileToken];}
async function readOnly(p,c,relative,overrideHeaders) {
  const url=c.base+relative,headers=overrideHeaders??headersFor(p,c),start=performance.now();
  const debug={requestURL:url,requestMethod:'GET',requestHeaders:headers,requestBody:null};
  try {const r=await fetch(url,{headers,signal:AbortSignal.timeout(30000),redirect:'error'});const raw=await r.text();let data;try{data=JSON.parse(raw);}catch{data=raw;}
    Object.assign(debug,{responseHeaders:Object.fromEntries(r.headers),rawResponse:data,rawError:r.ok?null:data});
    return {ok:r.ok,status:r.status,duration:Math.round(performance.now()-start),data,debug:sanitize(debug,secrets(c)),error:r.ok?null:classify(r.status,data)};
  }catch(e){return {ok:false,status:null,error:{type:e.name==='TimeoutError'?'Timeout':'Network Error',message:sanitize(e.message,secrets(c))},debug:sanitize(debug,secrets(c))};}
}
async function models(p,c) {
  if(p.staticModels) {c.models=p.staticModels.map(id=>normalizeModel(p,{id,pricing:p.staticPricing?.[id]},p.modelNote));return {ok:true,status:null,models:c.models,note:p.modelNote,verified:false};}
  let next=modelPath(p,c),all=[],last,debug=[];
  for(let page=0;page<50&&next;page++){
    last=await readOnly(p,c,next);debug.push(last.debug);if(!last.ok)return last;
    const d=last.data;const list=Array.isArray(d)?d:d.data??d.models??d.result;
    if(!Array.isArray(list))return {...last,ok:false,error:{type:'Unknown',message:'Model response is not a list'}};
    all.push(...list);
    next=null;
    if(p.id==='gemini'&&d.nextPageToken)next='/models?pageToken='+encodeURIComponent(d.nextPageToken);
    if(p.id==='anthropic'&&d.has_more&&d.last_id)next='/models?after_id='+encodeURIComponent(d.last_id);
    if(p.id==='cloudflare'&&d.result_info?.page<d.result_info?.total_pages)next=modelPath(p,c).replace('page=1','page='+(d.result_info.page+1));
  }
  if(p.id==='gemini')all=all.filter(m=>m.supportedGenerationMethods?.includes('generateContent'));
  if(p.id==='cloudflare')all=all.filter(m=>m.task?.name==='Text Generation'||m.task?.id==='text-generation');
  c.models=all.map(m=>normalizeModel(p,m));
  return {...last,models:c.models,debug,verified:!['openrouter','vercel','pollinations','kilo','nvidia'].includes(p.id),note:'Catalog visibility is not proof of account entitlement or free quota. Inference is the final test.'};
}
app.post('/api/providers/:id/connect',(req,res)=>{const p=providers[req.params.id];if(!p||p.id==='puter')return res.status(400).json({error:'Use official browser SDK for Puter'});req.session.connections[p.id]=credentials(p,req.body);res.json({status:'Credentials stored in RAM; use Test Connection (metadata only)'});});
app.delete('/api/providers/:id',(req,res)=>{delete req.session.connections[req.params.id];for(const [k,v]of pending)if(v.s===req.session&&v.id===req.params.id)pending.delete(k);res.json({status:'Disconnected; local credentials deleted. Revoke OAuth grants at provider if needed.'});});
app.post('/api/providers/:id/models',async(req,res)=>{const {p,c}=get(req);const result=await models(p,c);if(result.ok)c.status=result.verified?'Metadata authentication succeeded':'Catalog loaded; credentials not verified';res.json(result);});
app.post('/api/providers/:id/test',async(req,res)=>{const {p,c}=get(req);let r;
  if(p.id==='openrouter')r=await readOnly(p,c,'/key');
  else if(p.staticModels) return res.json({ok:false,status:null,error:{type:'Unverified',message:'No documented non-inference credential check implemented. Static catalog does not verify credentials. Send a chat explicitly to test.'}});
  else r=await models(p,c);
  if(r.ok)c.status=r.verified===false?'Catalog accessible; key validity not proven':'Metadata connection succeeded';res.json({...r,note:'No inference request was sent. Public catalogs cannot validate an API key.'});
});
app.post('/api/providers/:id/usage',async(req,res)=>{
 const {p,c}=get(req);let r;
 const start=new Date();start.setUTCHours(0,0,0,0);
 if(['openai','anthropic','mistral'].includes(p.id)) {
  if(!c.adminKey)return res.json({ok:true,status:null,account:null,note:'Requires separate optional Admin Usage API Key. Standard inference key cannot read organization billing. Reconnect with the admin key to check usage.'});
  const h=p.id==='openai'?{Authorization:`Bearer ${c.adminKey}`}:{'x-api-key':c.adminKey};
  let rel;
  if(p.id==='openai')rel='/organization/usage/completions?start_time='+Math.floor(start.getTime()/1000);
  if(p.id==='anthropic'){rel='/organizations/analytics/usage?starting_at='+encodeURIComponent(start.toISOString());h['anthropic-version']='2026-10-21';h['anthropic-beta']='analytics-usage-cost-2026-08-24';}
  if(p.id==='mistral')rel='/admin/usage';
  r=await readOnly(p,c,rel,h);
 }else if(p.id==='cerebras'){
  if(!c.accountId)return res.json({ok:true,account:null,note:'Requires Organization ID in Account ID; organization operational metrics are not a remaining free balance.'});
  r=await readOnly(p,{...c,base:'https://cloud.cerebras.ai'},'/api/v1/metrics/organizations/'+encodeURIComponent(c.accountId));
 }else if(p.usagePath){
  r=await readOnly(p,c,p.usagePath,p.id==='kilo'&&c.profileToken?{Authorization:`Bearer ${c.profileToken}`} : undefined);
 }else return res.json({ok:true,status:null,account:null,note:'N/A: no documented account/billing API implemented for this key. See provider dashboard. Local session totals are separate.'});
 if(r.ok){c.accountUsage=r.data;c.accountUsageAt=new Date().toISOString();}
 res.json({...r,account:r.ok?r.data:null,asOf:c.accountUsageAt??null,note:'Official account snapshot. Report may be paginated/delayed. Original units and scope apply. This is separate from local counters.'});
});
app.post('/api/providers/:id/generation',async(req,res)=>{const {p,c}=get(req);if(!['openrouter','vercel'].includes(p.id))return res.status(400).json({error:'Generation lookup unsupported'});if(typeof req.body.generationId!=='string'||req.body.generationId.length>300)return res.status(400).json({error:'Invalid generation ID'});res.json(await readOnly(p,c,'/generation?id='+encodeURIComponent(req.body.generationId)));});
app.get('/api/stats',(req,res)=>res.json(req.session.stats));
app.post('/api/chat',async(req,res)=>{
  req.params.id=req.body.provider;const {p,c}=get(req);const b=req.body;
  if(p.id==='puter')return res.status(400).json({error:'Use browser SDK'});
  if(!Array.isArray(b.messages)||!b.messages.length||b.messages.some(m=>!['user','assistant','system'].includes(m.role)||typeof m.content!=='string'))return res.status(400).json({error:'Invalid messages'});
  if(typeof b.model!=='string'||!b.model)return res.status(400).json({error:'Select a model'});
  if((b.temperature!==null&&(!Number.isFinite(b.temperature)||b.temperature<0||b.temperature>2))||!Number.isInteger(b.maxTokens)||b.maxTokens<1||b.maxTokens>131072)return res.status(400).json({error:'Invalid temperature or maximum output tokens'});
  const model=c.models.find(m=>m.id===b.model);
  if(b.freeOnly!==false && (!model||model.free!=='Free'||!model.freeEvidence))return res.status(403).json({error:'Free Only blocked: zero-price inference cannot be verified for this model/account. Free trial credit is not zero-price inference.'});
  if(model?.text===false)return res.status(400).json({error:'Selected catalog model does not support text output'});
  if(model?.raw?.temperature===false)b.temperature=null;
  const request=chatRequest(p,c,b),start=performance.now();
  const ac=new AbortController(),timer=setTimeout(()=>ac.abort(new DOMException('Request timeout','TimeoutError')),180000);
  res.on('close',()=>{if(!res.writableEnded)ac.abort();});
  const stats=req.session.stats;stats.total++;
  res.set({'Content-Type':'application/x-ndjson; charset=utf-8','X-Accel-Buffering':'no'});res.flushHeaders();
  const send=o=>{if(!res.destroyed)res.write(JSON.stringify(sanitize(o,secrets(c)))+'\n');};
  let generationId=null;
  let status=null,first=null,text='',usage={},raw='',headers={},failure=null,finished=false,streamed=false;
  const consume=j=>{if(j.id)generationId=j.id;const part=chunk(p,j);if(part.usage)usage={...usage,...part.usage};if(part.text){if(first===null)first=Math.round(performance.now()-start);text+=part.text;send({type:'delta',text:part.text});}};
  try{
    const r=await fetch(request.url,{method:'POST',headers:request.headers,body:JSON.stringify(request.body),signal:ac.signal,redirect:'error'});status=r.status;headers=Object.fromEntries(r.headers);
    send({type:'headers',status});
    if(!r.ok){raw=await r.text();throw Object.assign(new Error(raw),{providerError:raw});}
    if(b.stream && r.body && (/event-stream|ndjson/.test(r.headers.get('content-type')||'')||p.id==='ollama')){
      streamed=true;
      const reader=r.body.getReader(),decoder=new TextDecoder();let buffer='';
      const line=l=>{l=l.trim();if(!l||l.startsWith(':')||l.startsWith('event:')||l.startsWith('id:')||l==='data: [DONE]')return;if(l.startsWith('data:'))l=l.slice(5).trim();if(l==='[DONE]')return;consume(JSON.parse(l));};
      while(true){const {value,done}=await reader.read();if(done)break;const s=decoder.decode(value,{stream:true});raw+=s;buffer+=s;let i;while((i=buffer.indexOf('\n'))!==-1){line(buffer.slice(0,i));buffer=buffer.slice(i+1);}}
      buffer+=decoder.decode();if(buffer.trim())line(buffer);
    }else{raw=await r.text();consume(JSON.parse(raw));}
    if(!text)throw Object.assign(new Error('Provider returned no text. Inspect raw response (safety block, reasoning-only output or incompatible endpoint).'),{providerError:raw});
    stats.successful++;finished=true;c.status='Tested Successfully (real inference)';
  }catch(e){
    const stopped=ac.signal.aborted&&ac.signal.reason?.name!=='TimeoutError';
    failure={...classify(status,e.providerError??e.message),type:stopped?'Stopped':ac.signal.reason?.name==='TimeoutError'?'Timeout':status===null?'Network Error':classify(status,e.providerError??e.message).type,message:e.providerError??e.message};
    if(stopped)stats.stopped++;else stats.failed++;
    send({type:'error',status,error:failure});
  }finally{
    clearTimeout(timer);
    const metrics={provider:p.name,model:b.model,generationId,httpStatus:status,durationMs:Math.round(performance.now()-start),ttftMs:streamed?first:null,...usageMetrics(usage,headers),freeTier:p.freeTier};
    if(p.id==='kilo'&&Number.isFinite(usage.cost_microdollars)){metrics.requestCost=usage.cost_microdollars/1000000;metrics.costCurrency='USD';}
    if(p.id==='openrouter'&&metrics.requestCost!=null)metrics.costCurrency='USD';
    if(p.id==='groq'){metrics.requestsPerDay=headers['x-ratelimit-limit-requests']??null;metrics.tokensPerMinute=headers['x-ratelimit-limit-tokens']??null;}
    metrics.tokenResetAt=resetTime(headers['x-ratelimit-reset-tokens']);
    for(const [field,total]of [['inputTokens','reportedInputTokens'],['outputTokens','reportedOutputTokens'],['totalTokens','reportedTotalTokens'],['reasoningTokens','reportedReasoningTokens'],['cachedTokens','reportedCachedTokens']])if(Number.isFinite(metrics[field]))stats[total]+=metrics[field];
    if(metrics.inputTokens===null||metrics.outputTokens===null)stats.unknownUsageRequests++;
    metrics.totalRequests=stats.total;metrics.successfulRequests=stats.successful;metrics.failedRequests=stats.failed;
    metrics.accountSnapshot=c.accountUsage??null;metrics.accountSnapshotAt=c.accountUsageAt??null;
    if(p.id==='vercel')metrics.remainingCredits=c.accountUsage?.balance??null;
    if(p.id==='pollinations')metrics.remainingCredits=c.accountUsage?.balance??null;
    if(p.id==='siliconflow')metrics.remainingCredits=c.accountUsage?.data?.totalBalance??null;
    metrics.remainingCreditsNote=metrics.remainingCredits!=null?'Last explicit Check Usage snapshot, not live after this request':'N/A';
    metrics.resetAt=resetTime(metrics.rateLimitReset);metrics.retryAt=resetTime(metrics.retryAfter);
    if(metrics.costCurrency==='USD' && metrics.requestCost!=null && Number.isFinite(Number(metrics.requestCost))){stats.knownCost+=Number(metrics.requestCost);}else stats.unknownCostRequests++;
    metrics.totalSessionCost=stats.unknownCostRequests?null:stats.knownCost;metrics.knownReportedSessionCost=stats.knownCost;metrics.sessionCostNote=stats.unknownCostRequests?'Partial: some request costs are N/A':'Reported costs';
    const debug={requestURL:request.url,requestMethod:request.method,requestHeaders:request.headers,requestBody:request.body,responseHeaders:headers,rawResponse:raw,rawUsage:usage,rawError:failure,rateLimitHeaders:Object.fromEntries(Object.entries(headers).filter(([k])=>/rate.?limit|retry-after/.test(k)))};
    send({type:'done',ok:finished,text,metrics,stats,debug,accountUsage:c.accountUsage});res.end();
  }
});
// OAuth secrets and pending verifiers stay server-side in RAM. Callback has one-use state.
app.post('/api/providers/:id/oauth',async(req,res)=>{
 const id=req.params.id;if(!['openrouter','gemini','kilo','pollinations'].includes(id))return res.sendStatus(400);
 const state=token(),verifier=token(),challenge=createHash('sha256').update(verifier).digest('base64url');
 const redirect=`http://localhost:${port}/oauth/${id}/callback`,config={s:req.session,id,verifier,redirect,created:Date.now(),clientId:req.body.clientId,clientSecret:req.body.clientSecret,accountId:req.body.accountId};
 let url;
 if(id==='pollinations'){url=new URL('https://enter.pollinations.ai/authorize');for(const[k,v]of Object.entries({redirect_uri:redirect,response_type:'code',scope:'usage',state,models:'text',expiry:'1',budget:'1',...(config.clientId?{client_id:config.clientId}:{})}))url.searchParams.set(k,v);}
 if(id==='openrouter'){url=new URL('https://openrouter.ai/auth');url.searchParams.set('callback_url',redirect+'?state='+state);}
 if(id==='gemini'){
   if(!config.clientId)return res.status(400).json({error:'Google OAuth Client ID required. Register a Web OAuth client, enable Generative Language API, add test users, and register redirect '+redirect});
   url=new URL('https://accounts.google.com/o/oauth2/v2/auth');for(const[k,v]of Object.entries({client_id:config.clientId,redirect_uri:redirect,response_type:'code',scope:'https://www.googleapis.com/auth/cloud-platform',state,access_type:'online',prompt:'consent'}))url.searchParams.set(k,v);
 }
 if(id==='kilo'){
   if(!config.clientId?.startsWith('https://'))return res.status(400).json({error:'Kilo requires a public HTTPS Client ID Metadata Document URL (or assigned partner client ID). See PROVIDERS.md.'});
   url=new URL('https://uts.kiloapps.io/authorize');for(const[k,v]of Object.entries({client_id:config.clientId,redirect_uri:redirect,response_type:'code',scope:'kilo-gateway:inference kilo-gateway:profile.read',resource:'https://ai-gateway.kilo.ai',state}))url.searchParams.set(k,v);
 }
 url.searchParams.set('code_challenge',challenge);url.searchParams.set('code_challenge_method','S256');pending.set(state,config);res.json({url:url.href});
});
app.get('/oauth/:id/callback',async(req,res)=>{
 const v=pending.get(req.query.state);pending.delete(req.query.state);
 if(!v||v.id!==req.params.id||Date.now()-v.created>600000)return res.status(400).send('OAuth state invalid or expired. Close this window and try again.');
 if(req.query.error||!req.query.code)return res.status(400).send('Provider declined authorization. Close this window.');
 if(v.id==='kilo'&&req.query.iss!=='https://uts.kiloapps.io')return res.status(400).send('OAuth issuer mismatch');
 try{
  let endpoint,body,headers={'Content-Type':'application/x-www-form-urlencoded'};
  if(v.id==='openrouter'){endpoint='https://openrouter.ai/api/v1/auth/keys';headers={'Content-Type':'application/json'};body=JSON.stringify({code:req.query.code,code_verifier:v.verifier,code_challenge_method:'S256'});}
  else {endpoint=v.id==='gemini'?'https://oauth2.googleapis.com/token':v.id==='pollinations'?'https://enter.pollinations.ai/api/oauth/token':'https://uts.kiloapps.io/token';body=new URLSearchParams({grant_type:'authorization_code',code:req.query.code,...(v.clientId?{client_id:v.clientId}:{}),redirect_uri:v.redirect,code_verifier:v.verifier});if(v.clientSecret)body.set('client_secret',v.clientSecret);if(v.id==='kilo')body.set('resource','https://ai-gateway.kilo.ai');}
  const r=await fetch(endpoint,{method:'POST',headers,body,signal:AbortSignal.timeout(30000),redirect:'error'}),d=await r.json();
  if(!r.ok||!(d.key||d.access_token))throw new Error('OAuth token exchange failed: HTTP '+r.status);
  const p=providers[v.id];v.s.connections[v.id]={key:d.key??d.issued_tokens?.find(x=>x.scope==='kilo-gateway:inference')?.access_token??d.access_token,profileToken:d.issued_tokens?.find(x=>x.scope==='kilo-gateway:profile.read')?.access_token,oauth:true,base:p.base,accountId:v.accountId||'',models:[],status:'OAuth connected; inference unverified',expiresAt:d.expires_in?Date.now()+d.expires_in*1000:null};
  res.type('html').send('<!doctype html><meta charset="utf-8"><p>OAuth connected. You can close this window.</p><script>if(opener)opener.postMessage({type:"oauth-connected"},'+JSON.stringify('http://localhost:'+port)+');window.close()</script>');
 }catch{res.status(502).send('OAuth exchange failed. Check client registration/redirect URI and try again. No credentials were logged.');}
});
app.use('/vendor/marked',express.static(path.join(root,'node_modules/marked/lib')));
app.use('/vendor/dompurify',express.static(path.join(root,'node_modules/dompurify/dist')));
app.use(express.static(path.join(root,'public')));
app.use((err,req,res,next)=>{if(res.headersSent)return res.end();res.status(400).json({error:sanitize(err.message,Object.values(req.session?.connections??{}).flatMap(secrets))});});
setInterval(()=>{for(const[k,v]of sessions)if(Date.now()-v.updated>7200000)sessions.delete(k);for(const[k,v]of pending)if(Date.now()-v.created>600000)pending.delete(k);},60000).unref();
app.listen(port,'127.0.0.1',(err)=>{if(err){console.error(`Cannot start on localhost:${port}: ${err.code}. Choose PORT explicitly; an existing service was not stopped.`);process.exitCode=1;return;}console.log(`ai-provider-test: http://localhost:${port} (loopback only)`);});
