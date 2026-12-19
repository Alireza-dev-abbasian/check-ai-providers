// Shared protocol plumbing only. Provider metadata lives in individual files.
export function sanitize(value, secrets = []) {
  const secretKey = /authorization|cookie|api[-_]?key|access[-_]?token|refresh[-_]?token|client[-_]?secret|code_verifier|^key$|^code$/i;
  if (typeof value === 'string') {
    let s = value;
    for (const secret of secrets.filter(x => typeof x === 'string' && x.length)) s = s.split(secret).join('[REDACTED]');
    s=s.replace(/("(?:authorization|cookie|api[-_]?key|access[-_]?token|refresh[-_]?token|client[-_]?secret)"\s*:\s*)"[^"]*"/gi, '$1"[REDACTED]"');
    return s.replace(/(Bearer\s+)[^\s",]+/gi, '$1[REDACTED]').replace(/([?&](?:key|api_key|access_token|code)=)[^&\s]+/gi, '$1[REDACTED]');
  }
  if (Array.isArray(value)) return value.map(v => sanitize(v, secrets));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k,v]) => [k,secretKey.test(k) ? '[REDACTED]' : sanitize(v,secrets)]));
  return value;
}
export function classify(status, raw) {
  const s = (typeof raw === 'string' ? raw : JSON.stringify(raw)).toLowerCase();
  const rules = [
    ['Unsupported Country', /unsupported.{0,30}(?:country|region)|(?:country|region|territor).{0,80}(?:not.?supported|unsupported|unavailable|not.?available|restricted|blocked)|geograph.*restrict/], ['Phone Verification Required', /phone.*verif/],
    ['Invalid API Key', /invalid.*(?:key|token)|incorrect.*key/], ['Context Length Exceeded', /context.*(?:length|limit|exceed)|too many.*tokens/],
    ['Insufficient Balance', /insufficient.*(?:balance|credit|fund)|credit.*exhaust|balance.*(?:low|zero)/],
    ['Payment Required', /payment|billing.*required/], ['Daily Limit Exceeded', /daily|per.day|requests per day/],
    ['Minute Limit Exceeded', /per.minute|per minute|minute.*limit/], ['Token Limit Exceeded', /token.*(?:limit|exceed)/],
    ['Free Quota Exceeded', /free.*(?:quota|limit)|quota.*exceed|resource_exhausted/],
    ['Model Not Available', /model.*(?:unavailable|not available|not supported)/], ['Model Not Found', /model.*(?:not found|does not exist)/]
  ];
  const type = rules.find(([,re])=>re.test(s))?.[0] ?? ({401:'Unauthorized',403:'Forbidden',402:'Payment Required',404:'Model Not Found',429:'Rate Limit Exceeded',500:'Provider Unavailable',502:'Provider Unavailable',503:'Provider Unavailable',504:'Timeout'}[status] || 'Unknown');
  return {type,scope:/per.model|model.{0,30}limit/.test(s)?'Model':/account|organization|project/.test(s)?'Account':'Unknown',period:/daily|per.day|per day/.test(s)?'Day':/minute/.test(s)?'Minute':/month/.test(s)?'Month':'Unknown',paymentRequired:/payment|insufficient.*(?:balance|credit)|upgrade.*paid/.test(s)?'Yes':'Unknown'};
}
const num = x => x !== undefined && x !== null && x !== '' && Number.isFinite(Number(x)) ? Number(x) : null;
export function normalizeModel(p,m,source='API catalog; availability must be confirmed by inference') {
  const id=p.id==='cloudflare'?(m.name??m.id):(m.id??m.name??m.model);
  const pricing=m.pricing ?? {};
  const input=num(pricing.prompt ?? pricing.input ?? pricing.promptTextTokens), output=num(pricing.completion ?? pricing.output ?? pricing.completionTextTokens);
  let free='Unknown', evidence=null;
  // Free Only authorizes narrowly documented zero-price services, never a user checkbox about billing.
  if (p.id==='openrouter' && (id.endsWith(':free') || id==='openrouter/free') && input===0 && output===0 && Object.values(pricing).every(v=>num(v)===0)) {free='Free'; evidence='Live API: every published price is zero';}
  if (p.id==='kilo' && id?.endsWith(':free')) {free='Free';evidence='Official gateway :free model contract';}
  if (p.id==='zai' && (p.freeModelIds??p.staticModels).includes(id)) {free='Free';evidence='Official pricing, checked 2026-12-20';}
  if (input!==null && output!==null && (input>0 || output>0)) free='Paid';
  if (p.id==='ollama' && !/:cloud$|-cloud$/.test(id) && !m.remote_host && !m.remote_model) {free='Free';evidence='Local model; no hosted inference billing';}
  const params=m.supported_parameters;
  return {id,name:m.displayName??m.title??m.name??id,provider:p.name,free,freeEvidence:evidence,freeTier:p.freeTier,source,
    contextLength:m.context_length??m.context_window??m.inputTokenLimit??m.max_model_len??null,
    maxOutputTokens:m.top_provider?.max_completion_tokens??m.outputTokenLimit??m.max_completion_tokens??m.max_tokens??null,
    inputPrice: input,outputPrice:output,priceUnit:input===null?null:['openrouter','vercel','zai'].includes(p.id)?'USD/token':p.id==='pollinations'?'Pollen/token (official docs: Pollen amounts are USD)':pricing.unit??pricing.currency??'Unknown unit; inspect raw catalog',
    text: m.capabilities?.completion_chat ?? ((m.architecture?.output_modalities??m.output_modalities??m.modalities?.output)?.includes('text')) ?? (m.supportedGenerationMethods ? m.supportedGenerationMethods.includes('generateContent') : null),
    vision:(m.architecture?.input_modalities??m.input_modalities??m.modalities?.input) ? (m.architecture?.input_modalities??m.input_modalities??m.modalities?.input).includes('image') : m.capabilities?.vision ?? null,
    streaming:params?.includes('stream')?true:['gemini','cloudflare','ollama','anthropic'].includes(p.id)?true:null,tools:params ? params.includes('tools') : m.capabilities?.function_calling ?? null,raw:m};
}
export function headersFor(p,c) {
  const h={'Content-Type':'application/json'};
  if (p.id==='anthropic') {h['x-api-key']=c.key;h['anthropic-version']='2023-06-01';}
  else if (p.id==='gemini' && !c.oauth) h['x-goog-api-key']=c.key;
  else if(c.key) h.Authorization=`Bearer ${c.key}`;
  if(p.id==='gemini' && c.oauth && c.accountId) h['x-goog-user-project']=c.accountId;
  return h;
}
export function modelPath(p,c) {
  return p.id==='cloudflare'?`/accounts/${encodeURIComponent(c.accountId)}/ai/models/search?per_page=100&page=1`:p.id==='ollama'?'/api/tags':p.id==='pollinations'?'/text/models':p.id==='siliconflow'?'/models?sub_type=chat':'/models';
}
export function chatRequest(p,c,b) {
  let path='/chat/completions';
  let body={model:b.model,messages:b.messages,stream:b.stream,temperature:b.temperature??undefined,max_tokens:b.maxTokens};
  if(p.id==='openai') {body.max_completion_tokens=body.max_tokens;delete body.max_tokens;}
  if(['openai','openrouter','groq','kilo','deepseek','vercel','custom','cerebras','sambanova','siliconflow','nvidia'].includes(p.id) && b.stream) body.stream_options={include_usage:true};
  if(p.id==='openrouter') body.provider={allow_fallbacks:false};
  if(p.id==='pollinations') path='/v1/chat/completions';
  if(p.id==='gemini') {
    path=`/models/${encodeURIComponent(b.model.replace(/^models\//,''))}:${b.stream?'streamGenerateContent?alt=sse':'generateContent'}`;
    body={contents:b.messages.filter(m=>m.role!=='system').map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]})),generationConfig:{temperature:b.temperature??undefined,maxOutputTokens:b.maxTokens}};
    const system=b.messages.filter(m=>m.role==='system').map(m=>m.content).join('\n');
    if(system)body.systemInstruction={parts:[{text:system}]};
  }
  if(p.id==='anthropic') {
    path='/messages';body={...body,messages:b.messages.filter(m=>m.role!=='system'),system:b.messages.filter(m=>m.role==='system').map(m=>m.content).join('\n')};
    delete body.stream_options;
  }
  if(p.id==='cloudflare') {path=`/accounts/${encodeURIComponent(c.accountId)}/ai/v1/chat/completions`;delete body.stream_options;}
  if(p.id==='ollama') {path='/api/chat';body={model:b.model,messages:b.messages,stream:b.stream,options:{temperature:b.temperature??undefined,num_predict:b.maxTokens}};}
  return {url:c.base+path,method:'POST',headers:headersFor(p,c),body};
}
export function chunk(p,j) {
  if(j.error || j.type==='error') throw Object.assign(new Error(typeof j.error==='string'?j.error:JSON.stringify(j.error??j)),{providerError:j});
  if(p.id==='gemini') return {text:j.candidates?.[0]?.content?.parts?.filter(x=>!x.thought).map(x=>x.text??'').join('')??'',usage:j.usageMetadata};
  if(p.id==='anthropic') return {text:j.delta?.type==='text_delta'?j.delta.text:j.content?.filter(x=>x.type==='text').map(x=>x.text).join('')??'',usage:j.usage??j.message?.usage};
  if(p.id==='ollama') return {text:j.message?.content??'',usage:j.done?{prompt_tokens:j.prompt_eval_count,completion_tokens:j.eval_count}:null};
  return {text:j.choices?.[0]?.delta?.content??j.choices?.[0]?.message?.content??j.result?.response??'',usage:j.usage??j.x_groq?.usage??j.result?.usage};
}
export function usageMetrics(u={},headers={}) {
  const input=u.prompt_tokens??(u.input_tokens!=null?u.input_tokens+(u.cache_read_input_tokens??0)+(u.cache_creation_input_tokens??0):null)??u.promptTokenCount??null;
  const output=u.completion_tokens??u.output_tokens??u.candidatesTokenCount??null;
  return {inputTokens:input,outputTokens:output,reasoningTokens:u.completion_tokens_details?.reasoning_tokens??u.thoughtsTokenCount??null,
    cachedTokens:u.prompt_tokens_details?.cached_tokens??u.cache_read_input_tokens??u.cachedContentTokenCount??u.prompt_cache_hit_tokens??u.cache_hit_tokens??null,
    totalTokens:u.total_tokens??u.totalTokenCount??(input!=null && output!=null?input+output:null),
    requestCost:num(u.cost),costCurrency:u.currency??null,
    remainingCredits:null,requestsPerMinute:headers['x-ratelimit-limit-requests-minute']??null,
    requestsPerDay:headers['x-ratelimit-limit-requests-day']??null,
    remainingRequests:headers['x-ratelimit-remaining-requests']??headers['anthropic-ratelimit-requests-remaining']??null,tokensPerMinute:headers['x-ratelimit-limit-tokens-minute']??null,
    tokensPerDay:headers['x-ratelimit-limit-tokens-day']??null,remainingTokens:headers['x-ratelimit-remaining-tokens']??headers['anthropic-ratelimit-tokens-remaining']??null,
    requestsLimit:headers['x-ratelimit-limit-requests']??headers['anthropic-ratelimit-requests-limit']??null,
    tokensLimit:headers['x-ratelimit-limit-tokens']??headers['anthropic-ratelimit-tokens-limit']??null,
    rateLimitReset:headers['x-ratelimit-reset-requests']??headers['anthropic-ratelimit-requests-reset']??headers['x-ratelimit-reset']??null,
    retryAfter:headers['retry-after']??null,accountPlan:null};
}
export function resetTime(raw,now=Date.now()) {
  if(!raw)return null;
  if(/^\d+(\.\d+)?$/.test(String(raw))) {const n=Number(raw);return new Date(n>1e12?n:n>1e9?n*1000:now+n*1000).toISOString();}
  if(/^(?:\d+(?:\.\d+)?(?:ms|s|m|h|d))+$/.test(raw)) {let ms=0;for(const m of raw.matchAll(/(\d+(?:\.\d+)?)(ms|s|m|h|d)/g)) ms+=Number(m[1])*({ms:1,s:1000,m:60000,h:3600000,d:86400000}[m[2]]);return new Date(now+ms).toISOString();}
  const d=Date.parse(raw);return Number.isNaN(d)?null:new Date(d).toISOString();
}
