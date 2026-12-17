import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root = 'https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/751bff37182d3f1213fa05d7196b954e230abad9';
mkdirSync('model',{recursive:true});
for(const [name,path,hash] of [
 ['encoder.onnx','onnx/model_quantized.onnx','afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1'],
 ['vocab.txt','vocab.txt','07eced375cec144d27c900241f3e339478dec958f92fddbc551f295c992038a3']
]) {
 const file = 'model/'+name;
 const digest = buf=>createHash('sha256').update(buf).digest('hex');
 if(existsSync(file) && digest(readFileSync(file))===hash) continue;
 const response = await fetch(root+'/'+path,{signal:AbortSignal.timeout(120000)});
 if(!response.ok) throw Error('Model download failed: '+response.status);
 const data = Buffer.from(await response.arrayBuffer());
 if(digest(data)!==hash) throw Error('Unexpected checksum for '+name);
 writeFileSync(file,data);
}

