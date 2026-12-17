# Elementum on Render

Use a free Node Web Service with bun install && bun run build and bun run start. Set NODE_ENV to production. No AI keys or Space needed.

The build fetches the quantized Xenova/all-MiniLM-L6-v2 model and vocabulary (Apache 2.0) from https://huggingface.co/Xenova/all-MiniLM-L6-v2 and verifies their hashes. Model files stay outside dist. Run node prepare-model.mjs before local development. Run node --import tsx test-guide.mjs to test.

The server uses English semantic retrieval over chemistry prompts, element data and fixed explanations. Hindi and Telugu labels are available for symbol, atomic number and mass. No generative model or external inference calls. Requests are limited to 10 per IP per minute.
