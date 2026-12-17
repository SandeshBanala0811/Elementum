# Elementum cloud deployment

1. Create a Docker Space (blank template, CPU Basic) at https://huggingface.co/new-space. Upload the contents of space/ directly to the Space root, including README.md, Dockerfile and app.py. Use a public Space so Render can reach the endpoint. The chat route checks a secret. Never put secrets in the files.
2. Generate a random 64-character hex value in a password manager. Store it as AI_API_KEY in Space Settings → Secrets. Wait for the build and model initialization. Open the direct https://…hf.space/ URL and check for {"ok":true}.
3. Apply the patch to your Elementum main checkout with git apply --check Elementum.patch followed by git apply Elementum.patch, or copy the supplied website source into the existing repo. Commit the changes, including bun.lock, and push. The space/ folder is only needed for the separate Space.
4. At https://dashboard.render.com/ choose New → Blueprint and connect the updated repository. The blueprint creates a free Web Service called elementum-cloud. Set AI_API_URL to the exact direct Space URL ending /ask and AI_API_KEY to the same secret. For an existing Web Service use the commands in render.yaml and set NODE_ENV=production. A static site cannot run this API.
5. Check /api/health on Render, then open Ask Elementum, select gold and ask for its chemical symbol. Confirm Au. The health endpoint only checks Express. Cold starts can exceed the timeout. Retry when both services are awake. Keep the old site until verified.

Local checks with Node 22+ and Bun: bun install, bun run lint, bun run build, node --import tsx test-guide.mjs. For local chat put the two secrets in .env. Never prefix the key with VITE_. The service accepts one generation at a time, 10 questions per IP per minute and 500 per UTC day per process. Counters reset on restart. Model responses can be inaccurate.

