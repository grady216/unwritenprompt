# FramePrompt

A dark, responsive visual prompt workspace with image/video references, private saved prompts, a curated gallery, and administrator controls.

## Upload to GitHub

1. Extract this ZIP.
2. Create a new GitHub repository.
3. Upload the contents of the `frameprompt` folder (including hidden files), or open that folder in VS Code and publish it with Git.
4. Keep API keys and real environment files out of GitHub. `.env.example` contains only placeholders.

## Stack

React 19, TypeScript, Vinext, Cloudflare Workers, D1, R2, and OpenAI Responses API.

## Setup

Requires Node.js 22.13.0 or newer and pnpm.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Copy `.env.example` to `.env` for local configuration. Set `OPENAI_API_KEY` securely and set `ADMIN_EMAILS` to a comma-separated list of authorized administrator emails. `OPENAI_MODEL` defaults to `gpt-4.1-mini`.

## Build and database

```sh
pnpm build
pnpm exec tsc --noEmit
```

Declare D1 as `DB` and R2 as `BUCKET`. Schema is in `db/schema.ts`; the initial migration is `drizzle/0000_conscious_star_brand.sql`. Apply migrations once to the target database before using saved records. For local database initialization after building:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_conscious_star_brand.sql
```

## Hosting and authentication

The existing published version uses ChatGPT Sites authentication. Its sign-in URLs and trusted identity headers are supplied by the Sites platform. GitHub stores the source; GitHub Pages does not run this server backend. Deploy through Sites for the existing authentication integration. Hosting elsewhere requires adapting authentication to a verified server-side provider and provisioning Cloudflare storage. Never trust public client-supplied identity headers.

The exported hosting manifest has no project ID, so it is not linked to the original private deployment.

## Current status

Build and TypeScript checks passed for the source version exported here. Live AI calls have not been tested because no API key is configured. Administrator permissions require an email allowlist. Browser/WebMCP validation was unavailable. Gallery records are not seeded with mock data.

Video input samples five visual frames; it does not analyze audio. Uploaded references are converted to JPEG frames before AI analysis.

## Source layout

- `app/studio.tsx`: interactive workspace
- `app/globals.css`: responsive theme
- `app/api/studio/route.ts`: authenticated data, generation, and administration endpoints
- `app/chatgpt-auth.ts`: platform authentication helpers
- `db/` and `drizzle/`: schema and migrations
- `build/` and `scripts/`: build and runtime support
