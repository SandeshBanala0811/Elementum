FROM python:3.11-slim
RUN useradd -m -u 1000 user
ENV HOME=/home/user PATH=/home/user/.local/bin:$PATH
USER user
WORKDIR /home/user/app
RUN pip install --no-cache-dir torch==2.8.0 --index-url https://download.pytorch.org/whl/cpu && pip install --no-cache-dir transformers==4.57.3 fastapi uvicorn
RUN python -c "from huggingface_hub import snapshot_download; snapshot_download('Qwen/Qwen2.5-1.5B-Instruct',allow_patterns=['*.json','*.txt','*.safetensors'])"
ENV HF_HUB_OFFLINE=1
COPY --chown=user app.py .
CMD ["uvicorn","app:app","--host","0.0.0.0","--port","7860","--no-access-log"]

