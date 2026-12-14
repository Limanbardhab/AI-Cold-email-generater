# Coldwrite — AI Cold Email Generator (MERN + Groq)

- **MongoDB** stores generated drafts
- **Express + Node** exposes the API and calls Groq
- **React (Vite)** is the UI
- **Groq** (`llama-3.3-70b-versatile`) writes the emails

## Setup

1. Get a free API key at https://console.groq.com/keys
2. Have MongoDB running locally, or use a MongoDB Atlas connection string.

```bash
# Terminal 1 - API
cd server
cp .env.example .env      # then paste your GROQ_API_KEY
npm install
npm run dev

# Terminal 2 - UI
cd client
npm install
npm run dev
```

Open http://localhost:5173

## API

| Method | Route                     | What it does                      |
| ------ | ------------------------- | --------------------------------- |
| POST   | `/api/emails/generate`    | Generate + save an email          |
| GET    | `/api/emails`             | Last 30 drafts                    |
| PATCH  | `/api/emails/:id`         | Save edits to a draft             |
| DELETE | `/api/emails/:id`         | Delete a draft                    |

## Notes
- The Groq key stays on the server and is never sent to the browser.
- `/generate` is rate-limited to 15 requests/min to protect your quota.
- Change the model with `GROQ_MODEL` in `server/.env`.
