import assert from 'node:assert/strict';
import express from 'express';
import { registerGuide } from './guide.ts';
const app = express();
app.use(express.json());
registerGuide(app);
const http = globalThis.fetch;
const server = app.listen(0,'127.0.0.1',async()=>{
 try {
 const ask = (question='What is gold?') => http('http://127.0.0.1:'+server.address().port+'/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,element:79,language:'te'})});
 delete process.env.AI_API_KEY;
 assert.equal((await ask()).status,503);
 assert.equal((await ask('')).status,400);
 process.env.AI_API_KEY='fake-secret';
 process.env.AI_API_URL='https://test.hf.space/ask';
 globalThis.fetch=async (url,opts)=>{
 assert.equal(opts.headers.Authorization,'Bearer fake-secret');
 assert.match(opts.body,/Gold/i);
 assert.match(opts.body,/Telugu/);
 return Response.json({answer:'Au'});
 };
 assert.deepEqual(await (await ask()).json(),{answer:'Au'});
 globalThis.fetch=async()=>new Response('fake-secret',{status:401});
 const err=await ask();
 assert.equal(err.status,502);
 assert.ok(!(await err.text()).includes('fake-secret'));
 for(let i=0;i<8;i++) await ask();
 assert.equal((await ask()).status,429);
 console.log('All route checks passed');
 } finally {server.close();}
});
