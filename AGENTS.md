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

## Engineering documentation and milestone handoff

The owner has accepted **OWB-DOC-002 — Documentation Maintenance**. All engineering sessions working on Omni WebBuilder must follow the [official documentation workflow](https://github.com/rohamcarrion-cloud/Omni-WebBuilder/wiki/Documentation-Maintenance).

- Record the starting source revision before milestone work. Review the Wiki's documented baseline and relevant pages when determining documentation impact.
- Require a documentation review for every milestone submitted for acceptance, release candidate or release, material architecture/provider decision, verified remediation, or change to supported behavior or limitations. Group minor commits into the next milestone; correct materially inaccurate published guidance promptly.
- Engineering sessions own implementation and qualification evidence. The documentation maintainer reconciles the evidence, updates and verifies the separate GitHub Wiki. Roham Carrion retains final engineering, documentation, and roadmap acceptance authority.
- Do not declare a milestone fully closed until its engineering and documentation gates are accepted. If documentation is pending, blocked, or unverified, report that status explicitly; do not imply that a Wiki update has been published or approved.
- Keep credentials, private project data, private audit reports, and sensitive security findings or reproduction details out of public handoffs and Wiki content. Provide a public-safe summary and keep detailed evidence private.
- Do not advance the public documentation baseline to an inaccessible or unpublished revision. Distinguish source inspection from runtime qualification, and proposed work from implemented or verified behavior.
- Wiki-only maintenance must not modify application source, history, repository configuration, or deployments. If publication or verification is blocked, preserve prepared changes and report the exact blocker instead of repeatedly retrying.

### Required milestone handoff

At the end of every milestone, including partial or blocked work, return a handoff with these fields. Use `none`, `not applicable`, or `unverified` explicitly rather than omitting required fields or inventing evidence.

| Field | Required content |
| --- | --- |
| Milestone | ID, title, objective, and requested disposition |
| Scope and revision | Full starting and ending commit IDs; branch or release; committed/published vs. unpublished status; affected paths/components |
| Implementation | Changes delivered, material deviations, architectural decisions and rationale, relevant ADRs |
| Verification | Exact commands/checks, environment, counts, outcomes, and safe evidence references |
| Unverified work | Failures, skipped, blocked, not-run checks, regressions, and known limitations |
| Follow-up | Remaining work, proposed next milestone, and roadmap implications |
| Documentation impact | Affected Wiki pages (or justified no-impact assessment), public-safe summary, and documentation gate status |

For documentation impact, use the page mapping in OWB-DOC-002 (Architecture, Project Lifecycle, Intelligence Providers, Data and Portability, Engineering Decisions, Testing and Validation, Limitations and Troubleshooting, Roadmap, Home, and Development Journal as applicable). Every milestone requires a journal review and reconciliation of the Home baseline. Submit the handoff to the owner/documentation maintainer; do not self-approve the milestone.

## Useful commands

```bash
npm run dev
npm test
npm run db:up
```
