# Omni WebBuilder

Personal local studio for creating and designing websites and small web apps. It is a tool for Roham Carrion, not a commercial product.

Omni keeps the useful Horizon loop: templates, preview, chat, code, data, and export. It does not lock projects to PocketBase, vendor preview URLs, or one-way downloads.

## What you can do

- Start from an original template
- Preview desktop and mobile
- Select and edit marked text
- Edit code in the studio or in Codex
- Use the Data tab with SQLite or MySQL
- Sign in on the Member Desk template
- Undo from Git snapshots
- Export a project that runs locally
- Publish a local production preview

Phantom Server and Omnidrive are later adapters. They are not part of this version.

## Run

```bash
cp .env.example .env
npm install
npm run db:up    # needed for MySQL projects
npm run dev
```

Studio: http://127.0.0.1:5174  
API: http://127.0.0.1:8787

Chat uses Codex signed in with ChatGPT, so it follows your OpenAI plan instead of API-key billing. If the studio says you are signed out, click **Sign in with Codex** and finish the ChatGPT browser login.

Intelligence sits behind provider adapters. Codex is the current planner and builder. Cursor Cloud Agents and GrokBot are reserved slots for later, so Omni can switch engines without changing project files or the studio chat loop.

## Project layout

Each generated site is a normal folder:

- `omni.json` manifest
- `web/` React + Vite frontend
- `server/` Node API when the project has a database
- `data/app.sqlite` for SQLite projects
- `uploads/`
- Git history from the first create

## Tests

```bash
npm test
```
