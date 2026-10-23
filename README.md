# UnwritenPrompt — Hostinger / Next.js

A visual prompt studio with image/video frame analysis, private saved prompts, text export, a curated gallery, and an administrator dashboard. This version uses standard Next.js, Node.js, and MySQL. It replaces the original Vinext/Cloudflare project.

## Upload to your GitHub repository

1. Extract this ZIP into a new folder.
2. Replace the old source files in your GitHub checkout with these files. Keep your checkout's `.git` folder. Remove the old `vite.config.ts`, `wrangler.jsonc`, `cloudflare-env.d.ts`, `drizzle.config.ts`, `.openai` folder and old build output if they are present.
3. Commit and push. Upload the contents of the extracted folder, so `package.json` is at the repository root.
4. Never upload a real `.env` file. `.env.example` has empty credential placeholders.

## Hostinger deployment

Use a Hostinger Node.js application with MySQL database support. In hPanel, connect the GitHub repository and use:

| Setting | Value |
| --- | --- |
| Framework preset | Next.js |
| Root directory | Repository root (leave blank if the panel permits) |
| Node.js version | 22 or 24 |
| Package manager | pnpm |
| Install command, if editable | `pnpm install --frozen-lockfile` |
| Build command | `pnpm build` |
| Start command, if editable | `pnpm start` |
| Build output, if requested | `.next` |

The Next.js config produces `.next/standalone/server.js`. The `start` script copies public/static assets into that folder and starts the standalone server on the port provided by the host. If the panel runs the standalone server automatically, leave its default Next.js start settings.

### 1. Create and initialize the database

In hPanel open **Websites → Dashboard → Databases → Management** and create a MySQL database and user. Copy the full database name and username exactly, including any prefix.

Open that database in phpMyAdmin, choose **Import**, and upload `db/schema.sql`. Import it before signing in or creating your administrator account. Do not import into a database used by another application.

Alternatively, with Node.js shell access and the database environment variables configured, run `pnpm db:setup`.

### 2. Set environment variables in hPanel

| Variable | What to enter |
| --- | --- |
| `APP_URL` | The exact HTTPS address you are using, e.g. `https://unwritenprompt.io`. Use the temporary hosting URL while testing, then update this after connecting your domain. |
| `DB_HOST` | Database host shown by Hostinger, usually `localhost`. |
| `DB_PORT` | `3306`, unless your database panel specifies another port. |
| `DB_NAME` | Full database name. |
| `DB_USER` | Full database username. |
| `DB_PASSWORD` | Database password. |
| `DB_SSL` | `false` for the usual local Hostinger database; use `true` if your database requires a trusted TLS connection. |
| `GEMINI_API_KEY` | Your Google Gemini API key. Keep it server-side. |
| `GEMINI_MODEL` | `gemini-3.8-flash`, or another Gemini model supporting image input. |
| `ADMIN_SETUP_TOKEN` | A private random token of at least 32 characters, generated below. |

Generate the administrator setup token in your VS Code terminal:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copy the result into `ADMIN_SETUP_TOKEN`. Redeploy/restart after changing environment variables. Do not put secrets in variables prefixed with `NEXT_PUBLIC_`.

### 3. Create the first administrator

Visit `https://YOUR-ACTUAL-SITE/setup`. Enter your email, a password of 12–128 characters, and the private setup token. This creates the first administrator and signs you in. If you previously registered that email, setup replaces that account's password and upgrades it.

Setup runs once and is then locked in the database. Remove `ADMIN_SETUP_TOKEN` from hosting variables and redeploy after setup is complete.

Ordinary users register at `/signin`. Passwords use salted scrypt hashes, and sessions use opaque tokens stored as hashes in MySQL, with HttpOnly secure cookies in production. The administrator can publish/feature prompts, change member quotas, and suspend accounts. Suspension revokes existing sessions. Email changes are disabled until address verification is implemented. There is no password reset flow in this release; keep your administrator password safely.

## Local development in VS Code

Install Node.js 22.13 or newer and pnpm 10.17.1. Enable Corepack if pnpm is not installed:

```bash
corepack enable
corepack prepare pnpm@10.17.1 --activate
pnpm install --frozen-lockfile
```

Copy `.env.example` to `.env`, fill in the database credentials, and set `APP_URL=http://localhost:3000`. Initialize a dedicated local MySQL database with `pnpm db:setup`, then run:

```bash
pnpm dev
```

Open `http://localhost:3000`. For a local production check, run `pnpm build` then `pnpm start`. Production uses secure cookies; use HTTPS to test authenticated production sessions in a browser.

## Workflow and storage

- Choose an image or a video under 50 MB. Videos are limited to two minutes.
- The browser resizes images to a maximum edge of 1400 pixels and samples five WebP frames from videos. It does not send the original video or analyze audio.
- Generation sends reference frames and optional creative direction to the Google Gemini API. A real API key and sufficient API billing/access are required.
- Saved prompts and the selected WebP reference frame are stored in MySQL. The original video is not archived.
- Prompts remain private until an administrator publishes them to the signed-in gallery.
- Daily generation limits reset at 00:00 UTC. Successful and pending attempts count toward the quota; failed attempts do not. At most two recent generations may run concurrently per account. Reservations are atomic so simultaneous requests cannot exceed a member's limit.
- Views show the latest 200 prompts/members and the latest 100 activity events; dashboard totals count all records.
- Existing accounts, prompts and media in the original Cloudflare version are not migrated by this package.

## Validation

```bash
pnpm typecheck
pnpm test
pnpm build
```

The integration test requires a local MySQL/MariaDB server and a database user allowed to create/drop a disposable test database. It creates a uniquely named `unwriten_test_...` database, starts the production server, and removes the test database afterward. It substitutes a deterministic test AI response without making a paid API call:

```bash
MYSQL_TEST_HOST=127.0.0.1 MYSQL_TEST_PORT=3306 MYSQL_TEST_USER=YOUR_TEST_USER MYSQL_TEST_PASSWORD=YOUR_TEST_PASSWORD pnpm test:integration
```

Validated with Node.js 24 and MariaDB 10.11: production build/assets, registration/login/logout, CSRF rejection, one-time admin setup, private CRUD/media permissions, gallery publication, quota concurrency, failed provider handling, suspension/session revocation, and authentication rate limits. A live Gemini request and an actual Hostinger deployment still need your account credentials and hosting environment.

## Troubleshooting

- **Framework preset:** Choose **Next.js** for this package.
- **Database setup error:** Check the full database name/user, password/host, and that `db/schema.sql` was imported.
- **Invalid request origin:** `APP_URL` must match the exact scheme and hostname in your browser; `www` and non-`www` differ. Restart after changing it.
- **AI setup required:** Add `GEMINI_API_KEY` to the hosting environment and restart.
- **AI provider error:** Check API billing, key permissions, and model access.
- **Administrator setup disabled:** Configure a private `ADMIN_SETUP_TOKEN` of at least 32 characters before first setup.
- **Standalone build missing:** Run the build command before the start command.

## Security deployment notes

- Authentication rate limits are enforced per email with a high global safety ceiling. Do not trust forwarded client-IP headers unless your hosting reverse proxy explicitly overwrites them.
- Google sign-in requires `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `APP_URL`. ID tokens are signature-verified against Google's public keys.
- Run `pnpm audit --prod`, `pnpm typecheck`, `pnpm test`, and `pnpm build` before deploying. The integration suite requires a disposable MySQL database.
- Account email changes remain disabled until verified-email confirmation is implemented.


## Security and operational controls

- Configure an edge/WAF rate limit for `/api/auth` registration traffic. The app uses per-email throttling and a high global registration safety ceiling; it intentionally does not trust caller-controlled forwarded IP headers.
- Keep `/setup` restricted during initial provisioning, use a high-entropy `ADMIN_SETUP_TOKEN`, and remove the token after setup.
- AI generation allows two concurrent jobs per user and 20 pending jobs globally, with bounded provider retries. Configure provider billing limits and monitor generation activity.
- HTTPS deployments enable HSTS. The Content Security Policy enforces structural directives; script/style restrictions still require a browser-tested rollout.
- Existing databases should add the activity index: `ALTER TABLE activity ADD INDEX idx_activity_generation_capacity(action,status,created);` (check for an existing index first).
- CI now runs MySQL-backed integration tests with a deterministic Gemini fixture.

### Existing database migration and Google sign-in policy

Before deploying this branch to an existing database, run once:

```sql
ALTER TABLE users ADD COLUMN google_sub VARCHAR(255) NULL UNIQUE;
```

New Google accounts bind to Google's immutable subject identifier. For security, Google sign-in no longer silently takes over an existing email/password account, including accounts that previously used automatic email matching. Those users must continue with their existing password until an explicit account-linking flow is implemented. Back up the database before migration.

The application-wide registration limit is 300 attempts per 15 minutes, **not** a replacement for a trusted edge WAF rule. Configure WAF/IP-based rate limits and provider spending budgets in the hosting and AI provider dashboards; neither can be verified or provisioned from repository code alone. The CSP enforces safe structural directives (object-src, base-uri, frame-ancestors, form-action). Script/style restrictions require browser validation before enforcement.
