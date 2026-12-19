# Free Open-Source AI Engine Setup (LIFE GAMER)

LIFE GAMER supports self-hosted open-source AI models (**Qwen2.5**, **Llama 3.2**, **Gemma 2**) alongside open-source cloud inference endpoints and Gemini, using a clean server-side proxy (`/api/ai/chat` & `/api/ai/social-reply`).

## Option 1: Self-Hosted Ollama ($0 API/Token Cost)
> Note: Using Ollama locally or on your own VPS avoids paid per-token API fees, though you still provide your own CPU/GPU hardware, electricity, or server hosting.

1. Install Ollama from https://ollama.com
2. Pull one or more free open-source models:
   ```bash
   ollama pull qwen2.5:7b
   ollama pull llama3.2:3b
   ollama pull gemma2:9b
   ```
3. Set in your `.env` / server environment:
   ```env
   OLLAMA_BASE_URL=http://localhost:11434
   OLLAMA_MODEL=qwen2.5:7b
   ```

## Option 2: OpenAI-Compatible Open-Source API (Free-Tier / vLLM / HuggingFace / Groq)
```env
OPENAI_COMPAT_BASE_URL=https://api.groq.com/openai/v1
OPENAI_COMPAT_API_KEY=your_server_secret_key
OPENAI_COMPAT_MODEL=Qwen/Qwen2.5-7B-Instruct
```

## Option 3: Gemini Key
Set `GEMINI_API_KEY` in the AI Studio Secrets panel or server environment.

## Strict Privacy & Honesty Behavior
- API keys are never sent to the browser bundle (`server.ts` only).
- If no external AI backend is reachable, Rafeek AI honestly notifies the player and provides Retry plus an explicit **Offline Simulator** option rather than pretending an offline heuristic came from an online LLM.
