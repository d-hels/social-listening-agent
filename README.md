# Social Listening Outreach Agent

A tool that finds people publicly discussing life events (a new baby, buying a house,
losing a parent, starting a business), collects what they said, and suggests a
thoughtful reply for each person. **Nothing is sent automatically** — a person
reviews, edits and sends every message.

## Structure

```
client/   React app (Vite) — the user interface
server/   Express API — talks to platform APIs and the AI model, keeps API keys secret
```

The Express server only answers `/api` requests. It does not serve the React app.

## Running locally

Requires Node.js 20+.

```bash
npm run install:all
cp server/.env.example server/.env   # then add your GROQ_API_KEY (free: console.groq.com/keys)
```

Then, in two terminals:

```bash
npm run dev:server   # API on http://localhost:3001
npm run dev:client   # UI on http://localhost:5173 (proxies /api to the server)
```

Posts, replies and the list of people already contacted are saved in the browser
(localStorage), so they survive a page reload.

## Production build

```bash
npm run build   # installs deps and builds the React app into client/dist
npm start       # serves the API only, on $PORT
```

On Vercel this is two projects from the same repo: one with Root Directory `client`
(the page; `client/vercel.json` forwards `/api` to the server) and one with Root
Directory `server` (the API).
