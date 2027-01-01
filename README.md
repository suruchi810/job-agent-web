# Job Agent: React website

The web front end for my [Job Agent backend](https://github.com/suruchi810/job-agent): chat with an AI agent, watch every tool it uses, and approve a job before it is saved.

![The agent compares three jobs and asks before saving one](docs/approval.png)

## Features
- See each step the agent takes, and open it to read the tool's input and output
- See which jobs the agent picked, and a ranking of their scores
- Approve or reject a job before it is saved
- Upload your own resume (PDF)
- Clear messages when the backend is off or the free AI limit is finished

## How it works
```
React website (5173) ──► /api ──► FastAPI backend (8000) ──► agent loop ──► Groq LLM
```
- The agent can need a minute, so the website asks the backend for new steps every second (polling).
- When the agent wants to save a job, the chat pauses until you choose "Save job" or "Don't save".

| File | Job |
|---|---|
| `src/api.ts` | Calls to the backend, and the data types |
| `src/useAgentChat.ts` | Chat state: sending, polling, approval, errors |
| `src/App.tsx` | The page |
| `src/ToolCard.tsx` | One agent step, the picked jobs and the ranking |

## Tech stack
React · TypeScript · Vite

## Run locally
1. Set up the [backend](https://github.com/suruchi810/job-agent) and start it: `python -m uvicorn api:app --port 8000`
2. Start the website:
```bash
git clone https://github.com/suruchi810/job-agent-web.git
cd job-agent-web
npm install
npm run dev
```
3. Open http://localhost:5173
