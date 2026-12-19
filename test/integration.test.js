import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawn} from 'node:child_process';
import net from 'node:net';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
test('localhost HTTP security, memory sessions, cost guard and real network failure',async()=>{
const probe=net.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const port=probe.address().port;await new Promise(r=>probe.close(r));
const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(new Error('Server did not start')),5000);child.stdout.once('data',()=>{clearTimeout(timeout);resolve();});child.once('exit',()=>{clearTimeout(timeout);reject(new Error('Server exited'));});});
try{
const base='http://127.0.0.1:'+port;
async function session(){const r=await fetch(base+'/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});return (await r.json()).token;}
const a=await session(),b=await session();
const req=(token,url,body,method='POST',extra={})=>fetch(base+url,{method,headers:{'Content-Type':'application/json','X-Session':token,...extra},...(body===undefined?{}:{body:JSON.stringify(body)})});
assert.equal((await fetch(base+'/api/providers')).status,401);
assert.equal((await req(a,'/api/providers',undefined,'GET',{Origin:'https://example.test'})).status,403);
const p=await (await req(a,'/api/providers',undefined,'GET')).json();assert.equal(p.length,20);assert.equal(p[0].id,'openrouter');assert.equal(p[1].id,'zai');
assert.equal((await req(a,'/api/providers/custom/connect',{base:'http://127.0.0.1:39999/v1',key:'test-secret-never-send'})).status,200);
const other=await (await req(b,'/api/providers',undefined,'GET')).json();assert.equal(other.find(x=>x.id==='custom').connected,false);
const prompt={provider:'custom',model:'test',messages:[{role:'user',content:'سلام'}],temperature:.7,maxTokens:10,stream:true};
const blocked=await req(a,'/api/chat',prompt);assert.equal(blocked.status,403);assert.match((await blocked.json()).error,/Free Only/);
let stats=await (await req(a,'/api/stats',undefined,'GET')).json();assert.equal(stats.total,0);
const failed=await req(a,'/api/chat',{...prompt,freeOnly:false});const raw=await failed.text();assert.ok(!raw.includes('test-secret-never-send'));const events=raw.trim().split('\n').map(JSON.parse);assert.equal(events[0].error.type,'Network Error');assert.equal(events.at(-1).metrics.httpStatus,null);assert.equal(events.at(-1).metrics.requestCost,null);assert.equal(events.at(-1).stats.failed,1);
assert.equal((await req(a,'/api/providers/custom',undefined,'DELETE')).status,200);
assert.equal((await req(a,'/api/chat',prompt)).status,400);
const oauth=await(await req(a,'/api/providers/pollinations/oauth',{})).json();const u=new URL(oauth.url);assert.equal(u.origin,'https://enter.pollinations.ai');assert.equal(u.searchParams.get('code_challenge_method'),'S256');assert.ok(u.searchParams.get('state'));assert.ok(!u.searchParams.get('client_secret'));
assert.equal((await fetch(base+'/oauth/pollinations/callback?state=unknown&code=invalid')).status,400);
}finally{child.kill('SIGTERM');}
});
