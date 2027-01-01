# Job Agent: React website

The web front end for my [Job Agent backend](https://github.com/suruchi810/job-agent): chat with an AI agent, watch every tool it uses, and approve a job before it is saved.

![The agent compared three demo jobs and asks before saving the best one](docs/result.png)

## Features
- Log in with your own account; chats and saved jobs are private to each user
- Real, current jobs in India, grouped by place, each with a link to apply
- Add, remove and order the locations to search
- Track each application: Saved, Applied, Interview, Offer or Rejected
- Write a cover letter for a saved job, then edit and copy it
- Speak your question with the mic button (in browsers with speech recognition, such as Chrome and Edge)
- Your resume and chats are saved, so a refresh or a new login loses nothing
- See each step the agent takes, and open it to read the tool's input and output
- See which jobs the agent picked, and a ranking of their scores
- Save a job with one click, or let the agent ask you before it saves one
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
| `src/api.ts` | Calls to the backend, the login token and the data types |
| `src/LoginPage.tsx` | Log in or create an account |
| `src/validate.ts` | Checks for the login and signup fields |
| `src/ResumeScan.tsx` | The animated example on the login page |
| `src/useAgentChat.ts` | Chat state: sending, polling, approval, errors |
| `src/useVoiceInput.ts` | Voice typing for the message box |
| `src/App.tsx` | Shows the login page or the chat |
| `src/ChatPage.tsx` | The chat page |
| `src/SavedPage.tsx` | Saved jobs with their status |
| `src/CoverLetter.tsx` | Write, edit and copy a cover letter |
| `src/Sidebar.tsx` | Menu, resume, locations and account |
| `src/ChatList.tsx` | The saved chats |
| `src/Locations.tsx` | The places to search, in order |
| `src/ResumeCard.tsx` | Resume upload, by button or drag and drop |
| `src/AgentSteps.tsx` | The timeline of what the agent did |
| `src/Results.tsx` | The best job, then every other job by place |
| `src/turns.ts` | Groups the steps by question |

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
