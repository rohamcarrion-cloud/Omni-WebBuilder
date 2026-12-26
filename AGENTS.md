# Omni WebBuilder

This repo is a personal website studio. Generated sites live in `projects/<id>/`.

## Rules

- Edit the project files directly. Do not invent Hostinger, PocketBase, or `/hcgi/platform` URLs.
- Keep `omni.json` accurate: name, template, database driver, preview port, schema.
- SQLite data lives in `data/app.sqlite`. MySQL uses the `omni_*` database named in the project server.
- Frontend content for visual edit lives in `web/src/content.json`. Mark editable text with `data-omni="key"`.
- After changing files, the studio preview reloads from disk.
- Do not commit `.env` files or `data/*.sqlite`.

## Useful commands

```bash
npm run dev
npm test
npm run db:up
```
