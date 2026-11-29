<div align="center">

# TradeNest

**A trust-first marketplace with intelligent recommendations, smart pricing and escrow-aware commerce.**

[![Next.js](https://img.shields.io/badge/Next.js-16-0B2A4A?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?logo=nestjs&logoColor=white)](https://nestjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![FastAPI](https://img.shields.io/badge/FastAPI-AI-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Node.js](https://img.shields.io/badge/Node.js-24.x-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/Python-3.12%20%7C%203.13-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![pnpm](https://img.shields.io/badge/pnpm-10.15.1-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/)

[What is TradeNest?](#what-is-tradenest) · [First-time setup](#first-time-setup) · [Admin login](#step-7--provision-the-first-administrator) · [Daily startup](#run-tradenest-again) · [Troubleshooting](#troubleshooting)

<img src="apps/web/public/tradenest-editorial.png" alt="TradeNest marketplace editorial imagery" width="800" />

*Buyer marketplace · Seller Studio · Admin Trust Center*

</div>

---

## What is TradeNest?

TradeNest is a full-stack, multi-seller e-commerce marketplace. Buyers discover products and place orders, sellers manage their shops, and administrators oversee marketplace operations. An internal AI service provides advisory recommendations, pricing suggestions and fraud-risk assessments. The application separates order, payment and escrow state so that financial decisions remain under backend control rather than being determined by the browser.

### Three experiences, one platform

| Buyer marketplace | Seller Studio | Admin Trust Center |
| :--- | :--- | :--- |
| Browse, search and filter products | Seller registration and store onboarding | Marketplace overview and priority reviews |
| Product details, reviews and recommendations | Create, edit, publish and archive products | Manage users, sellers and product visibility |
| Wishlist, cart and checkout | Inventory and order fulfillment | Inspect payments, escrow and ledger records |
| Orders, shipment tracking and delivery confirmation | Revenue summaries, analytics and AI pricing insights | Dispute resolution and fraud-risk assessments |
| Payments, dispute conversations and evidence | Payments, escrow, disputes and store settings | Reports, read-only system policies and settings |

### Design and intelligence

- Responsive Next.js interfaces, shared UI components, and a consistent navy, teal and gold visual identity.
- Recommendations based on available marketplace and behavioral data, with appropriate cold-start handling.
- Advisory pricing suggestions based on comparable products and available signals.
- Fraud-risk scoring to assist review, not automatically decide the outcome of financial disputes.
- Backend-owned inventory, pricing, authorization, payment verification and audited financial transitions.

> [!IMPORTANT]
> TradeNest is a local-development marketplace implementation, not a certified live payment or regulated escrow service. Sandbox payments are the default. Real-money processing, external storage configuration, production release gates and complete browser-based acceptance require separate verification.

## Architecture

```mermaid
flowchart TD
    B[Buyer] --> W[Next.js Web / BFF]
    S[Seller] --> W
    A[Administrator] --> W
    W -->|Authenticated REST / JSON| N[NestJS Modular Monolith]
    N -->|Prisma ORM| P[(PostgreSQL 18)]
    N -->|Internal requests| AI[FastAPI AI Service]
    N -->|Signed upload / read / verify| O[(Private S3-compatible storage)]
    N -->|Payment requests| G[Sandbox or configured test payment provider]
    G -->|Verified provider events| N
    W -.->|Presigned file upload| O
    C[Shared Zod contracts] -.-> W
    C -.-> N
```

The web layer handles the experience and same-origin API boundary. NestJS owns business rules, role and resource-ownership checks, and all authoritative transaction state. PostgreSQL enforces data integrity; FastAPI performs advisory AI workloads.

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Radix/shadcn-style UI, Lucide icons |
| Backend | NestJS 12, REST, Swagger/OpenAPI, Zod, JWT and bcrypt |
| Data | PostgreSQL 18, Prisma ORM 7, migrations |
| AI | FastAPI, Uvicorn, scikit-learn, pandas, NumPy |
| Storage | Private S3-compatible object storage and signed uploads |
| Tooling | Node.js 24, pnpm 10.15.1, Docker Compose, Jest, Playwright, pytest |

## Repository structure

```text
TradeNest/
├── apps/
│   ├── web/                # Next.js buyer, seller and admin interfaces
│   └── api/                # NestJS API, Prisma schema/migrations, admin script
├── services/
│   └── ai/                 # FastAPI, recommendations, pricing and fraud risk
├── packages/
│   ├── config/             # Shared environment validation
│   ├── contracts/          # Shared Zod request/response contracts
│   └── ui/                 # Shared UI support
├── docs/                   # Architecture, security and domain documentation
├── scripts/                # Development runner, verification and operations
├── source/                 # Authoritative technical blueprint
├── docker-compose.yml      # Local PostgreSQL 18
├── docker-compose.deploy.yml
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── SPEC_LOCK.yaml
└── README.md
```

---

## First-time setup

**Start here if you have never run TradeNest before.** The instructions cover Windows and macOS; the macOS/Linux shell commands also work in a properly configured Linux environment. Use only the commands for your operating system where separate blocks are provided.

### Step 1 — Install the required software

Install these once on your computer. Use the default installer options unless otherwise noted.

| Software | Required version | Why it is needed |
| --- | --- | --- |
| [Git](https://git-scm.com/downloads) | Recent version | Download the repository and pull updates |
| [Node.js](https://nodejs.org/en/download) | **24.x only** | Run the frontend and backend |
| pnpm | **10.15.1** | Install monorepo dependencies |
| [Python](https://www.python.org/downloads/) | **3.12 or 3.13** (3.12 recommended) | Run the AI service |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | With Docker Compose v2 | Run PostgreSQL without installing it manually |
| [VS Code](https://code.visualstudio.com/) | Optional | Edit files and open a terminal |

On Windows, install Python 3.12 with the Python launcher (and enable PATH if offered). Docker Desktop may require WSL 2 and virtualization; follow its installer instructions, restart if requested, and open Docker Desktop before continuing. On macOS, an existing `nvm` installation can select the required Node version with `nvm install 24` and `nvm use 24`.

Open a terminal (PowerShell on Windows; Terminal on macOS). Install the pinned pnpm release:

```bash
npm install --global pnpm@10.15.1
```

If Windows PowerShell blocks an npm or pnpm `.ps1` script, use `npm.cmd` or `pnpm.cmd` instead. You can also run `Set-Alias pnpm pnpm.cmd` in each PowerShell window. Do not disable your system's execution policy just to run the project.

Check the tools:

```bash
node --version
pnpm --version
git --version
docker --version
docker compose version
```

Node must begin with `v24.` and pnpm must report `10.15.1`. If you have an older Node version, fix it before continuing. Check Python separately:

**Windows (PowerShell):**

```powershell
py -3.12 --version
```

**macOS / Linux:**

```bash
python3.12 --version
```

If you installed Python 3.13, substitute `-3.13` or `python3.13` in the Python commands below. Do not use Python 3.14 or later for this version of the project.

### Step 2 — Download the repository

Open the terminal in the folder where you want to keep the project. For example, use `cd Desktop` from your home folder. Run:

```bash
git clone --branch ui-integration https://github.com/FaisalFayaz709/TradeNest.git
cd TradeNest
```

The integrated UI and first-admin provisioning script are on **`ui-integration`**. If the maintainers later merge that branch into `main`, use the updated main branch for future clones. If the repository is private, accept the owner's GitHub invitation and authenticate with your own GitHub account.

> The **repository root** is the `TradeNest` folder containing `package.json`, `pnpm-workspace.yaml` and `docker-compose.yml`. Run the following commands there unless instructed otherwise. In VS Code, open this folder and choose **Terminal → New Terminal**.

### Step 3 — Install JavaScript dependencies

```bash
pnpm install --frozen-lockfile
```

This installs all workspace packages using the committed lockfile. The first installation needs internet access and may take time. If it fails, read the error before changing any dependency versions. Do not delete the lockfile or switch to `npm install` inside the repository.

### Step 4 — Create the local environment files

Environment files contain machine-specific settings and secrets. They are intentionally not committed to GitHub.

**Windows (PowerShell):**

```powershell
Copy-Item .env.example .env
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env.local
Copy-Item services/ai/.env.example services/ai/.env
Remove-Item Env:DATABASE_URL, Env:DOTENV_CONFIG_PATH -ErrorAction SilentlyContinue
```

**macOS / Linux:**

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
cp services/ai/.env.example services/ai/.env
unset DATABASE_URL DOTENV_CONFIG_PATH
```

Only copy the templates on a **fresh installation**. If you already have configured `.env` files, preserve them. Generate unique random local secrets in the root and API environment files using this command (both operating systems):

```bash
node -e "const fs=require('node:fs'),crypto=require('node:crypto');for(const p of ['.env','apps/api/.env']){let s=fs.readFileSync(p,'utf8');for(const k of ['JWT_ACCESS_SECRET','PAYMENT_SANDBOX_WEBHOOK_SECRET','OBSERVABILITY_METRICS_TOKEN'])s=s.replace(k+'=replace-with-at-least-32-random-characters',k+'='+crypto.randomBytes(32).toString('hex'));fs.writeFileSync(p,s)}"
```

This replaces the template placeholders, without printing the generated secrets. The API uses the settings in `apps/api/.env`. The important default local configuration is:

| Setting | Local value |
| --- | --- |
| PostgreSQL host / port | `127.0.0.1:5432` |
| PostgreSQL database / user | `tradenest` / `tradenest` |
| PostgreSQL password | `tradenest_local_only` (local Compose default only) |
| API `DATABASE_URL` | `postgresql://tradenest:tradenest_local_only@127.0.0.1:5432/tradenest?schema=public` |
| API mode | `NODE_ENV=development` |
| Payment provider | `sandbox` |
| AI service URL | `http://127.0.0.1:8000` |
| Web internal API URL | `http://127.0.0.1:4000/api/v1` |

Do not replace sandbox credentials with live payment credentials. The default storage variables are placeholders: they are enough to keep the configuration present, but uploads require a real private S3-compatible bucket (see [storage setup](#optional--enable-product-image-and-evidence-uploads)).

### Step 5 — Install the Python AI service

The AI service uses its own virtual environment. You do not need to activate it globally; the development runner uses its Python executable directly.

**Windows (PowerShell):**

```powershell
cd services/ai
py -3.12 -m venv .venv
& .\.venv\Scripts\python.exe -m pip install --upgrade pip
& .\.venv\Scripts\python.exe -m pip install -e ".[dev]"
& .\.venv\Scripts\python.exe -c "import sys, fastapi, uvicorn, sklearn, pandas, numpy; print(sys.version); print('AI dependencies OK')"
cd ../..
```

**macOS / Linux:**

```bash
cd services/ai
python3.12 -m venv .venv
.venv/bin/python -m pip install --upgrade pip
.venv/bin/python -m pip install -e ".[dev]"
.venv/bin/python -c "import sys, fastapi, uvicorn, sklearn, pandas, numpy; print(sys.version); print('AI dependencies OK')"
cd ../..
```

Expected final line: `AI dependencies OK`. These are development installs from `pyproject.toml`; a separate `requirements.lock` is provided for the AI deployment runtime. Do not commit `.venv` or any virtual environment backups.

### Step 6 — Start PostgreSQL and initialize the database

Open Docker Desktop and confirm its engine is running. Then, from the repository root:

```bash
pnpm infra:up
pnpm infra:ps
```

Run `pnpm infra:ps` again until PostgreSQL is `Up (healthy)`. The first startup downloads the PostgreSQL 18 image and creates a persistent Docker volume.

Now build the shared packages, generate the Prisma client and apply the committed migrations. Run each command in order, and stop if a command fails.

```bash
pnpm --filter @tradenest/config build
pnpm --filter @tradenest/contracts build
pnpm db:generate
pnpm db:migrate:deploy
pnpm db:migrate:status
pnpm db:check
```

Expected results for the current integration branch:

```text
9 migrations found in prisma/migrations
Database schema is up to date!
TradeNest PostgreSQL connectivity: OK
```

On a brand-new database, all nine migrations will be applied. On an existing database, take a backup before applying new migrations; do not reset an existing database to solve a connection or migration problem.

### Step 7 — Provision the first administrator

The administrator is a **developer-provisioned account**, not a publicly registered buyer or seller. This is a one-time step for a fresh local database, performed by the project owner or authorized developer. Skip it if your database already contains an administrator.

First check:

```bash
docker compose exec -T postgres psql -U tradenest -d tradenest -c "SELECT email, name, role, status FROM users WHERE role = 'ADMIN';"
```

If the query returns `(0 rows)`, create the first administrator using the offline provisioning script in `apps/api/scripts/provision-admin.ts`. It accepts a password over standard input, hashes it using bcrypt, refuses existing accounts, and is restricted to the local development database `tradenest` on port `5432`.

**macOS (Zsh):**

The following block prompts for a password without displaying it. Run from the repository root in Zsh (the default macOS shell).

```zsh
(
  set +x
  unset DATABASE_URL DOTENV_CONFIG_PATH
  unset admin_password admin_confirm
  read -rs 'admin_password?Enter admin password: '
  printf '\n'
  read -rs 'admin_confirm?Confirm admin password: '
  printf '\n'
  if [ "$admin_password" != "$admin_confirm" ]; then
    echo 'Passwords do not match.'
  elif [ "${#admin_password}" -lt 12 ]; then
    echo 'Password must contain at least 12 characters.'
  elif [ "$(printf '%s' "$admin_password" | wc -c)" -gt 72 ]; then
    echo 'Password must be at most 72 UTF-8 bytes.'
  else
    cd apps/api || exit 1
    printf '%s' "$admin_password" | ./node_modules/.bin/tsx scripts/provision-admin.ts admin@tradenest.local 'TradeNest Admin'
  fi
)
```

**Windows (PowerShell), Linux, or any OS using the Python alternative:**

Open the project's Python interpreter in the terminal:

```powershell
& .\services\ai\.venv\Scripts\python.exe
```

On macOS/Linux, the equivalent command is `services/ai/.venv/bin/python`. At the Python `>>>` prompt, enter the following lines one at a time. Do not type the `>>>` prompt itself. The password is hidden and is passed directly to the script without adding a newline.

```python
import getpass, subprocess, os
_ = os.environ.pop('DATABASE_URL', None)
_ = os.environ.pop('DOTENV_CONFIG_PATH', None)
p = getpass.getpass('Enter admin password: ')
q = getpass.getpass('Confirm admin password: ')
result = subprocess.run(['node', '--import', 'tsx', 'scripts/provision-admin.ts', 'admin@tradenest.local', 'TradeNest Admin'], cwd='apps/api', input=p.encode('utf-8')) if p == q and len(p) >= 12 and len(p.encode('utf-8')) <= 72 else print('Passwords must match and satisfy the length requirements.')
del p, q
exit()
```

Choose a unique strong password of at least 12 characters and no more than 72 UTF-8 bytes. No characters or asterisks appearing while typing is normal. Save your password in a password manager; **do not put it in the README, Git history, or an environment file**.

Expected output:

```text
TradeNest administrator created: admin@tradenest.local. Sign in using your chosen password.
```

Repeat the read-only admin query above to confirm that the account is `ADMIN` and `ACTIVE`. If an administrator already exists, use its credentials; this script intentionally refuses a second administrator or an existing email rather than changing it. Do not run the E2E user seed against your normal development database.

### Step 8 — Start TradeNest

**macOS / Linux:**

```bash
pnpm dev
```

This starts the Next.js frontend, NestJS backend, and FastAPI service together. Keep the terminal open.

**Windows (PowerShell):**

Try `pnpm dev` first. If the combined launcher reports `spawn pnpm ENOENT`, cannot launch a Windows command shim, or immediately shuts down, use three separate terminal windows in the repository root. Run one command per window and leave all three running:

```powershell
# Terminal 1 — AI
pnpm dev:ai
```

```powershell
# Terminal 2 — backend
pnpm --filter @tradenest/api dev
```

```powershell
# Terminal 3 — frontend
pnpm --filter @tradenest/web dev
```

Use `pnpm.cmd` if necessary in PowerShell. If you encounter Node or Python issues in any terminal, recheck that terminal's tool versions.

When all services are running, open the following links in your browser:

| Service | Address | Purpose |
| --- | --- | --- |
| **TradeNest website** | **[localhost:3000](http://localhost:3000)** | Buyer, seller and administrator UI |
| API documentation | [localhost:4000/api/docs](http://localhost:4000/api/docs) | Swagger/OpenAPI |
| API readiness | [127.0.0.1:4000/api/v1/health/ready](http://127.0.0.1:4000/api/v1/health/ready) | Check API and database connectivity |
| AI readiness | [127.0.0.1:8000/health/ready](http://127.0.0.1:8000/health/ready) | Check AI service |
| Web readiness | [localhost:3000/api/health/ready](http://localhost:3000/api/health/ready) | Check the web-to-API connection |
| AI API documentation | [127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) | Internal AI endpoints, local debugging only |

The three readiness endpoints should return HTTP 200 and `status: ready`. Keep Docker Desktop running while using the application.

---

## Using TradeNest

### Login and user roles

All account types use the [same login page](http://localhost:3000/auth/login). The authenticated backend role determines which workspace opens; the user cannot choose an administrator role during public registration.

| Role | How to obtain an account | Default destination |
| --- | --- | --- |
| Buyer | [Register as buyer](http://localhost:3000/auth/register) | [Marketplace](http://localhost:3000/) |
| Seller | [Register as seller](http://localhost:3000/auth/register/seller), then complete store onboarding | [Seller Studio](http://localhost:3000/seller) |
| Admin | Seeded by the authorized developer in Step 7 | [Admin Console](http://localhost:3000/admin) |

For the local administrator created in this guide:

- Email: `admin@tradenest.local`
- Password: the password you chose during secure provisioning.

Log in normally. Successful admin login should automatically redirect to `/admin`. Use separate browser profiles or log out before switching roles. There is no public admin signup page.

### First demonstration with a fresh database

A Git clone includes the application, migrations and design images, **not** the previous developer's accounts, categories, products or orders. An empty marketplace and zero-valued dashboards are normal on a fresh database. The real catalog is not populated by the editorial images in `apps/web/public`.

For a small demonstration:

1. Provision the local admin, start TradeNest, then create at least one product category if the database is empty (see below).
2. Register a seller and complete onboarding. In Seller Studio, create a draft product, choose a category, set its price/currency and available stock, then publish it. Upload a real image if storage is configured.
3. Register a separate buyer. Browse the product, add it to the cart, and proceed through checkout with a local test delivery address.
4. Inspect the order and payment state. Sandbox checkout may remain pending until a verified provider event is processed. Do not use real card data or manually force payment/escrow state in the database.
5. Log in as admin to inspect the new users, seller, product and order. Use legitimate test records for moderation or disputes; never treat the demo as a real-money transaction.

#### Create an initial product category (only if needed)

Visit [the categories endpoint](http://127.0.0.1:4000/api/v1/categories) in a browser. If it returns an empty `data` list, create a category via the existing admin-authorized API. The current UI does not expose a dedicated category-management screen.

Use a separate terminal in the repository root, with the API running. Start the Python interpreter as in Step 7, then enter these lines at its prompt. The administrator password is requested privately; the access token is not displayed.

```python
import json, getpass
from urllib.request import Request, urlopen
base = 'http://127.0.0.1:4000/api/v1'
post = lambda path, data, token=None: json.load(urlopen(Request(base + path, data=json.dumps(data).encode('utf-8'), headers={'Content-Type': 'application/json', **({'Authorization': 'Bearer ' + token} if token else {})}, method='POST')))
session = post('/auth/login', {'email': 'admin@tradenest.local', 'password': getpass.getpass('Admin password: ')})
token = session['data']['tokens']['accessToken']
category = post('/categories', {'name': 'Home & Living'}, token)
print(category['data']['name'])
_ = post('/auth/logout', {}, token)
del session, token
exit()
```

Use the email that you actually provisioned if different. Expected printed category: `Home & Living`. Reopen the categories endpoint and refresh the seller's product page. To create additional categories later, use the same API with different names. This approach uses the normal authentication and audit boundary, rather than manually inserting business records into PostgreSQL.

### Optional — Enable product image and evidence uploads

The base Docker Compose file starts **PostgreSQL only**. A separate S3-compatible storage service (for example, a private AWS S3 bucket or a local S3-compatible server) is required for actual uploads. It is not installed by the normal startup commands.

Configure a private bucket, set the `STORAGE_S3_BUCKET`, `STORAGE_S3_REGION`, `STORAGE_S3_ENDPOINT` (if applicable), `STORAGE_S3_ACCESS_KEY_ID` and `STORAGE_S3_SECRET_ACCESS_KEY` values in `apps/api/.env`, and allow the actual web origin (such as `http://localhost:3000`) to perform presigned `PUT` requests with `Content-Type` through bucket CORS. The endpoint must be accessible from both the API and browser. Keep bucket reads private, never publish storage credentials, and restart the API after changes.

Read the detailed [managed storage guide](docs/storage-and-uploads.md) before configuring this feature. A missing or unconfigured storage service does not prevent basic login or marketplace navigation but will prevent successful managed uploads. A full payment/fulfillment demo also requires the verified sandbox/provider workflow described in [payment abstraction](docs/payment-abstraction.md) and [Stripe test checkout](docs/stripe-checkout.md).

---

## Run TradeNest again

After the first setup, you do **not** reinstall dependencies, recreate the virtual environment, repeat migrations that are already applied, or seed another administrator every time.

1. Open Docker Desktop.
2. Open a terminal inside your existing TradeNest folder.
3. If you use `nvm`, run `nvm use 24`. On all operating systems, verify `node --version` if unsure.
4. Start the database and the application:

```bash
pnpm infra:up
pnpm infra:ps
```

When PostgreSQL is healthy:

```bash
pnpm db:check
pnpm dev
```

On Windows, use the three-terminal alternative in Step 8 if needed. If a stale database variable was previously configured in the shell, clear it with `unset DATABASE_URL DOTENV_CONFIG_PATH` (macOS/Linux) or `Remove-Item Env:DATABASE_URL, Env:DOTENV_CONFIG_PATH -ErrorAction SilentlyContinue` (PowerShell) before the database check.

Open **[http://localhost:3000](http://localhost:3000)** and sign in with your existing credentials.

### Stop the application safely

Press **Ctrl+C** in the terminal running `pnpm dev` (or each separate service terminal). Then, if you want to stop PostgreSQL too:

```bash
docker compose stop postgres
```

You can close Docker Desktop afterward. Your local Docker volume, accounts and marketplace records remain intact.

### Get future updates from GitHub

Stop the application, then from the repository root:

```bash
git status
git pull --ff-only
pnpm install --frozen-lockfile
```

If the update includes database migrations, back up your database, run `pnpm db:migrate:deploy` and `pnpm db:migrate:status`. If the AI dependencies changed, repeat the Python package installation inside the existing virtual environment. Preserve your local `.env` files and review new template variables rather than overwriting secrets. Restart using the daily routine above.

## Troubleshooting

| Symptom | What to do |
| --- | --- |
| `ERR_PNPM_UNSUPPORTED_ENGINE` | Run Node 24 (`nvm use 24` on an nvm-managed Mac). Confirm with `node --version`. |
| `pnpm` not found / PowerShell script blocked | Install `pnpm@10.15.1`; on Windows use `pnpm.cmd` rather than disabling execution-policy protection. |
| Docker daemon cannot connect | Open Docker Desktop and let the engine become ready. |
| Port `5432` already in use | Identify the owner before stopping any service. On macOS use `lsof -nP -iTCP:5432 -sTCP:LISTEN`; on Windows use `Get-NetTCPConnection -LocalPort 5432 -State Listen`. If another project needs PostgreSQL, coordinate the port configuration with the maintainer (the first-admin script intentionally requires 5432). |
| Database points at `55432` or `55433` | Clear stale `DATABASE_URL` / `DOTENV_CONFIG_PATH`, then verify `apps/api/.env` points to `127.0.0.1:5432/tradenest`. |
| Database connection fails | Run `pnpm infra:ps`, `docker compose exec postgres pg_isready`, then `pnpm db:check`. Confirm DB name, user, password and port match Compose. |
| Migration status reports pending migrations | For an existing database, back it up first; then apply the committed migrations with `pnpm db:migrate:deploy`. Do not reset. |
| Missing Prisma client or workspace module | Re-run the shared package build and `pnpm db:generate` commands in Step 6. |
| AI Python dependencies missing | Check that `services/ai/.venv` uses Python 3.12/3.13. Repeat the dependency installation and import check in Step 5. |
| Combined dev runner fails on Windows | Start AI, API and web in separate terminals as shown in Step 8. |
| Admin login fails | Verify the local admin row exists and is active, use the provisioned password, and check API readiness. Never create a public admin account. |
| Product category selector empty | Create a category via the admin API as described in the first demonstration. |
| Product image/evidence uploads fail | Configure the private object storage service, credentials and CORS. |
| Payment remains pending | Sandbox/provider verification is required. Browser redirects do not establish payment success. |

Useful read-only database diagnostics:

```bash
pnpm infra:ps
docker compose port postgres 5432
docker compose logs --tail=60 postgres
docker compose exec postgres pg_isready
pnpm db:check
pnpm db:migrate:status
```

## Quality checks

Run these from the repository root after the dependencies and environment are set up:

```bash
# Architecture and API contracts
pnpm verify:architecture
pnpm verify:api-contracts

# Source regression tests
node --experimental-strip-types --test --test-reporter=dot scripts/tests/*.test.mjs

# Web compilation and code quality
pnpm --filter @tradenest/web typecheck
pnpm --filter @tradenest/web lint
pnpm --filter @tradenest/web build
```

For live API integration, AI tests, browser E2E and deployment verification, follow the [testing strategy](docs/testing-strategy.md) and [deployment release gate](docs/deployment-release-gate.md). Some integration/E2E commands reset or seed their **dedicated test databases**; never point test environment variables at your ordinary development database or production data.

The UI integration was verified with 244 passing source regression tests, and frontend TypeScript, ESLint and production build passed on the developer's Mac after the compilation fixes. These are historical checks, not guarantees for a fresh clone. Full functional/browser acceptance, real storage/provider integration and the outstanding security CI review are not implied by a passing build. Run checks in your own environment before a release.

## Data, security and backups

GitHub contains the committed application and migrations; it does **not** transfer your local database or login credentials to another computer. Each developer gets their own database and provisions their own local accounts. If the project owner needs to transfer existing demonstration data, use an authorized, sanitized backup and share it privately, not through GitHub.

| Commit to GitHub | Keep local/private |
| --- | --- |
| Source code, `README.md`, migrations, reviewed lockfiles | `.env`, `.env.local`, secrets, tokens, passwords |
| Original public design assets and `.env.example` templates | PostgreSQL data, `.dump` files and private user uploads |
| Developer provisioning script (no passwords) | `node_modules`, `.venv`, virtualenv backups and build artifacts |

Before committing, run `git status --short` and stage only intended files. Never use `git add .` without checking for secrets and untracked local artifacts.

To back up the development database, use the documented [operations runbook](docs/operations-runbook.md). A simple backup can also be created with `pg_dump` inside the PostgreSQL container; store backup archives outside the repository and restrict access. Verify the archive and, for important data, test restoration into an isolated database before depending on it.

> [!CAUTION]
> Do not run `pnpm infra:reset`, `docker compose down -v` or `docker volume prune` unless you intentionally want to remove data and have a verified backup. Recreating a database can remove every local account, including the administrator. Keep test databases separate and never expose local development services publicly.

## Documentation

| Guide | Description |
| --- | --- |
| [Architecture](docs/architecture.md) | System boundaries and modular monolith |
| [Authentication](docs/authentication.md) · [Authorization](docs/authorization.md) | Identity, roles and ownership |
| [Database integrity](docs/database-integrity.md) | Migrations, constraints and transactions |
| [Storage and uploads](docs/storage-and-uploads.md) | Private object storage and managed file access |
| [Payment abstraction](docs/payment-abstraction.md) · [Escrow ledger](docs/escrow-ledger.md) | Provider verification and financial state |
| [Seller intelligence](docs/ai-seller-intelligence.md) | Pricing, recommendations and AI support |
| [Testing strategy](docs/testing-strategy.md) | Source, integration and end-to-end checks |
| [Operations runbook](docs/operations-runbook.md) · [Deployment release gate](docs/deployment-release-gate.md) | Backups, operation and release requirements |
| [Technical blueprint](source/TradeNest_Technical_Blueprint.pdf) · [SPEC_LOCK.yaml](SPEC_LOCK.yaml) | Authoritative project design and constraints |

The frozen technical blueprint is the source of truth for architectural decisions. Changes to derived docs, tests or implementation should respect the existing contracts and design constraints.

---

<div align="center">

**TradeNest** — Discover. Trade. Grow with confidence.

Built with Next.js, NestJS, PostgreSQL and FastAPI.

</div>
