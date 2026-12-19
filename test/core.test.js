import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sanitize,normalizeModel,classify,chatRequest,chunk,usageMetrics,resetTime} from '../providers/core.js';
import openrouter from '../providers/openrouter.js';
import zai from '../providers/zai.js';
import ollama from '../providers/ollama.js';
import custom from '../providers/custom.js';
import gemini from '../providers/gemini.js';
import anthropic from '../providers/anthropic.js';
import groq from '../providers/groq.js';
import cloudflare from '../providers/cloudflare.js';

test('debug redacts secrets in headers, strings, SSE and URLs but keeps token counters',()=>{
 const s=JSON.stringify(sanitize({Authorization:'Bearer abc',Cookie:'session=private',api_key:'abc',usage:{input_tokens:4},raw:'data: {"access_token":"hidden","usage":{"total_tokens":4},"text":"abc"}',url:'https://example.test?key=abc'},['abc']));
 assert.ok(!s.includes('abc'));assert.ok(!s.includes('hidden'));assert.ok(!s.includes('private'));assert.ok(s.includes('input_tokens'));assert.ok(s.includes('total_tokens'));
});
test('Free Only evidence rejects unknown prices, paid extras, paid router, cloud Ollama and custom zero pricing',()=>{
 const m=(p,id,pricing)=>normalizeModel(p,{id,pricing});
 assert.equal(m(openrouter,'model:free',{prompt:'0',completion:'0'}).free,'Free');
 assert.equal(m(openrouter,'model:free',{prompt:'0',completion:'0',request:'0.01'}).free,'Unknown');
 assert.equal(m(openrouter,'router',{prompt:'0',completion:'0'}).free,'Unknown');
 assert.equal(m(openrouter,'model:free',{}).free,'Unknown');
 assert.equal(m(custom,'free',{prompt:'0',completion:'0'}).free,'Unknown');
 assert.equal(m(zai,'glm-4.5-flash',{}).free,'Free');
 assert.equal(m(zai,'glm-5',{}).free,'Unknown');
 assert.equal(m(ollama,'model:cloud',{}).free,'Unknown');
 assert.equal(normalizeModel(ollama,{id:'local',remote_host:'cloud.example'}).free,'Unknown');
 assert.equal(m(ollama,'local',{}).free,'Free');
});
test('all protocol requests preserve context, system instructions, limits and streaming choice',()=>{
 const b={model:'models/example',messages:[{role:'system',content:'سیستم'},{role:'user',content:'سلام'},{role:'assistant',content:'درود'},{role:'user',content:'ادامه'}],temperature:.5,maxTokens:100,stream:true};
 const c={base:'https://example.test/v1',key:'test-secret',accountId:'account'};
 const g=chatRequest(gemini,c,b);assert.ok(g.url.endsWith(':streamGenerateContent?alt=sse'));assert.equal(g.body.contents[1].role,'model');assert.equal(g.body.systemInstruction.parts[0].text,'سیستم');assert.equal(g.body.generationConfig.maxOutputTokens,100);
 const a=chatRequest(anthropic,c,b);assert.ok(a.url.endsWith('/messages'));assert.equal(a.body.system,'سیستم');assert.equal(a.body.messages.length,3);assert.equal(a.headers['x-api-key'],'test-secret');
 const r=chatRequest(openrouter,c,b);assert.equal(r.body.provider.allow_fallbacks,false);assert.equal(r.body.stream_options.include_usage,true);
 assert.equal(chatRequest(groq,c,b).body.messages.length,4);
 assert.ok(chatRequest(cloudflare,c,b).url.includes('/accounts/account/ai/v1/chat/completions'));
 assert.equal(chatRequest(ollama,c,b).body.options.num_predict,100);
});
test('stream decoders preserve text, provider errors, usage-only chunks and Claude split usage',()=>{
 assert.equal(chunk(openrouter,{choices:[{delta:{content:'سلام'}}]}).text,'سلام');
 assert.equal(chunk(openrouter,{usage:{total_tokens:5}}).usage.total_tokens,5);
 assert.equal(chunk(gemini,{candidates:[{content:{parts:[{thought:true,text:'hidden'},{text:'answer'}]}}]}).text,'answer');
 assert.equal(chunk(anthropic,{type:'message_start',message:{usage:{input_tokens:5}}}).usage.input_tokens,5);
 assert.equal(chunk(anthropic,{delta:{type:'text_delta',text:'Hi'}}).text,'Hi');
 assert.equal(chunk(ollama,{done:true,prompt_eval_count:3,eval_count:4}).usage.completion_tokens,4);
 assert.throws(()=>chunk(openrouter,{error:{message:'real error'}}),/real error/);
});
test('unknown usage remains null, real zero retained, cached input and reasoning reported',()=>{
 const m=usageMetrics();assert.equal(m.inputTokens,null);assert.equal(m.requestCost,null);assert.equal(m.remainingCredits,null);
 assert.equal(usageMetrics({prompt_tokens:0,completion_tokens:0,total_tokens:0,cost:0}).requestCost,0);
 const a=usageMetrics({input_tokens:10,cache_read_input_tokens:20,cache_creation_input_tokens:5,output_tokens:7});assert.equal(a.inputTokens,35);assert.equal(a.totalTokens,42);
 assert.equal(usageMetrics({completion_tokens_details:{reasoning_tokens:7}}).reasoningTokens,7);
});
test('rate reset parsing handles fractional compound duration, epoch and date; unknown stays unknown',()=>{
 const n=Date.UTC(2026,0,1);assert.equal(resetTime('2m59.56s',n),new Date(n+179560).toISOString());assert.equal(resetTime('1h2m3s',n),new Date(n+3723000).toISOString());assert.equal(resetTime('unparseable',n),null);assert.equal(resetTime('2026-01-02T00:00:00Z',n),'2026-01-02T00:00:00.000Z');
});
test('errors do not invent scope, period, payment requirements or retry timing',()=>{
 assert.equal(classify(429,'Too many requests').scope,'Unknown');assert.equal(classify(429,'Too many requests').period,'Unknown');assert.equal(classify(429,'daily quota exceeded').period,'Day');assert.equal(classify(403,'Country not supported').type,'Unsupported Country');assert.equal(classify(400,'context length exceeded').type,'Context Length Exceeded');assert.equal(classify(401,'invalid API key').type,'Invalid API Key');
});
