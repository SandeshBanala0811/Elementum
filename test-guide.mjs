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
 for (const [q,match] of [
 ['Why is gold yellow?',/blue/],['Why is mercury liquid at room temperature?',/−39/],
 ["Why don't noble gases react?",/filled/],['How are elements heavier than iron formed?',/neutron/],
 ['What is the symbol for gold?',/Au/],['What is the atomic number of carbon?',/6$/],
 ['Who discovered hydrogen?',/Cavendish/],['Where do we encounter oxygen in everyday life?',/Oxygen/],
 ['Explain hydrogen bonding',/attraction/]]) {
 const reply=(await (await ask(q)).json()).answer;
 console.log(q,reply?.slice(0,55));
 assert.match(reply,match);
 }
 assert.equal((await ask('')).status,400);
 await ask();
 assert.equal((await ask()).status,429);
 console.log('All checks passed',process.memoryUsage().rss);
 } finally {server.close();}
});
