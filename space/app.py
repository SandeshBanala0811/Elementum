import os
import secrets
import threading
import torch
from fastapi import FastAPI, Header, HTTPException, Request
from transformers import AutoModelForCausalLM, AutoTokenizer

key = os.environ["AI_API_KEY"]
if len(key) < 32 or not key.isascii():
    raise RuntimeError("Set a random ASCII AI_API_KEY of at least 32 characters")
torch.set_num_threads(2)
model_id = "Qwen/Qwen2.5-1.5B-Instruct"
tokenizer = AutoTokenizer.from_pretrained(model_id)
model = AutoModelForCausalLM.from_pretrained(model_id, dtype=torch.float32).eval()
lock = threading.Lock()
app = FastAPI(docs_url=None, redoc_url=None)

@app.get("/")
def health():
    return {"ok": True}

@app.post("/ask")
async def ask(request: Request, authorization: str = Header(default="")):
    if not secrets.compare_digest(authorization.encode(), ("Bearer " + key).encode()):
        raise HTTPException(401)
    if not lock.acquire(blocking=False):
        raise HTTPException(429)
    try:
        data = await request.json()
        messages = data.get("messages", [])
        if not 2 <= len(messages) <= 6 or len(str(messages)) > 8000:
            raise HTTPException(400)
        from starlette.concurrency import run_in_threadpool
        return {"answer": await run_in_threadpool(generate, messages)}
    finally:
        lock.release()

@torch.inference_mode()
def generate(messages):
    prompt = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    inputs = tokenizer(prompt, return_tensors="pt", add_special_tokens=False)
    output = model.generate(**inputs, max_new_tokens=180, max_time=75, do_sample=False)
    return tokenizer.decode(output[0, inputs.input_ids.shape[1]:], skip_special_tokens=True).strip()

