# Omni WebBuilder

This repo is a personal website studio. Generated sites live in `projects/<id>/`.

## Rules

- Edit the project files directly. Do not invent Hostinger, PocketBase, or `/hcgi/platform` URLs.
- Keep `omni.json` accurate: name, template, database driver, preview port, schema.
- SQLite data lives in `data/app.sqlite`. MySQL uses the `omni_*` database named in the project server.
- Frontend content for visual edit lives in `web/src/content.json`. Mark editable text with `data-omni="key"`.
- After changing files, the studio preview reloads from disk.
- Omni chat uses the local Codex CLI signed in with ChatGPT. Do not require an OpenAI API key.
- Keep intelligence behind the provider adapters in `apps/server/src/intelligence/`. Codex is wired now. Cursor Cloud Agents and GrokBot stay reserved planner and builder slots.
- Do not commit `.env` files or `data/*.sqlite`.

## Useful commands

```bash
npm run dev
npm test
npm run db:up
```
