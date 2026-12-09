# CLAUDE.md — The Ciura's Cocktail Lounge

## What this is
A small, private, phone-first web app for Paul and Flendy: our cocktail recipes, what's in our home bar, and which drinks we can make tonight. Loosely inspired by Mixel, without the extras. It runs in Docker on Paul's Linux box (linux01) and is reachable **only over Tailscale**. Added to the iPhone home screen from Firefox. It is a standalone app: it is **not** part of HomeHearth, which just happens to run on the same server.

The full plan (features, data model, design, build order): "The Ciura's Cocktail Lounge: v1 plan" doc. Design mockups: dark speakeasy, font version C (Cinzel headings, Source Sans 3 text).

## How to work with Paul
- Paul isn't a developer. Work in small, reviewable steps; say which build step you're on; explain what changed in plain language, including anything he has to do by hand.
- Run `pnpm check` (typecheck, lint, test) before calling something done. Don't skip or delete tests to make them pass.
- Ask before adding a dependency, changing the database in a destructive way, deleting data, or touching anything outside this repo.
- Keep `docs/PROGRESS.md` current so a new session can pick up.
- Look and polish matter a lot: check every screen at 375 px and 430 px wide. Nothing may wrap awkwardly, overflow, or sit misaligned. Consistent padding everywhere.

## Hard rules
- **The server runs other Docker apps (including HomeHearth). Never stop, modify, prune or restart anything that isn't this project.** Compose project `ciuralounge`, its own network `ciuralounge_net`, volumes prefixed `ciuralounge_`. Check ports in use (`docker ps`, `ss -tlnp`) before picking one.
- The container binds to localhost only; exposure is via `tailscale serve`. Never open public ports.
- No Google services, CDNs or telemetry. Fonts and icons are self-hosted.
- Secrets in `.env` (gitignored), never committed. Never commit the database, photos or backups.

## Tech stack
- TypeScript (strict), Next.js App Router (UI + API), Tailwind CSS 4.
- SQLite (one file, `cocktails.db` in the `/data` volume) via better-sqlite3 + Drizzle ORM. Migrations in `drizzle/`, applied automatically on start.
- Photos: resized on the phone, then stored as WebP in `/data/photos` (sizes 2400 / 1200 / 600 square / 200). One photo per drink; a new one replaces the old.
- Two accounts (Paul, Flendy). Vitest for tests. pnpm.

## Commands
- `pnpm dev` — local dev on port 3200
- `pnpm check` — typecheck + lint + test
- `pnpm build` — production build
- `pnpm icons` — re-render PNG icons from `assets/brand/icon.svg`
- `npx drizzle-kit generate --name <what>` — new migration after editing `src/server/db/schema.ts`
- On the server: `docker compose up -d --build` (see `docs/DEPLOY.md`)
