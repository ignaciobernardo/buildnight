# Platanus – Hackathon landing chatbot

Minimal black-and-white chat landing page. The bot (Platanus) persuades visitors to enter the hackathon and collects: name, surname, GitHub, X.com, LinkedIn, plus a few short questions. Answers are designed to be stored in a database later (persistence not implemented yet).

## Stack

- **Next.js** (App Router)
- **Vercel AI SDK** – streaming chat via `useChat` and `streamText`
- **Tailwind** – styling

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Add your AI provider key. Copy the example env and set one of:

   ```bash
   cp .env.local.example .env.local
   ```

   - **Vercel AI Gateway** (default): set `AI_GATEWAY_API_KEY` in `.env.local`.
   - Or use another provider (e.g. OpenAI) and change the model in `app/api/chat/route.ts`.

3. Run the app:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). You should see only the chat UI.

## Database (later)

The route in `app/api/chat/route.ts` has a TODO for persisting data. When you add a DB, you can:

- Use `onFinish` (or similar) on the stream to capture the full conversation, or
- Add a separate API that receives structured fields (name, surname, github, x, linkedin, Q&A) and writes to your database.

The system prompt is written so that answers are clear and easy to parse for storage.
