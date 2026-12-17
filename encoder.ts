import * as ort from 'onnxruntime-node';
import {readFileSync} from 'node:fs';

const vocab = new Map(readFileSync('model/vocab.txt','utf8').split(/\r?\n/).map((v,i)=>[v,i]));
const session = ort.InferenceSession.create('model/encoder.onnx', {
  intraOpNumThreads:1, interOpNumThreads:1, enableCpuMemArena:false
});

// MiniLM uses the uncased BERT WordPiece vocabulary.
function tokenize(text:string) {
  const ids = [101];
  for (const word of text.normalize('NFD').toLowerCase().replace(/\p{Mn}/gu,'').match(/[a-z0-9]+|[^a-z0-9\s]/g) ?? []) {
    const pieces:number[] = [];
    let start = 0;
    while(start < word.length) {
      let end = word.length;
      for (; end > start; end--) {
        const id = vocab.get((start ? '##' : '') + word.slice(start,end));
        if (id !== undefined) { pieces.push(id); break; }
      }
      if(end === start) { pieces.splice(0,pieces.length,100); break; }
      start = end;
    }
    ids.push(...pieces);
    if(ids.length >= 63) break;
  }
  return [...ids.slice(0,63),102];
}

export async function encode(text:string) {
  const model = await session;
  const ids = tokenize(text);
  const tensor = (arr:number[])=>new ort.Tensor('int64',BigInt64Array.from(arr.map(BigInt)),[1,ids.length]);
  const out = await model.run({input_ids:tensor(ids), attention_mask:tensor(ids.map(()=>1)), token_type_ids:tensor(ids.map(()=>0))});
  const hidden = out[model.outputNames[0]];
  const sum = new Float32Array(hidden.dims[2]);
  const values = hidden.data as Float32Array;
  for(let i=0;i<values.length;i++) sum[i%sum.length]+=values[i];
  const norm = Math.hypot(...sum) || 1;
  return sum.map(x=>x/norm);
}

