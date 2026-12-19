# D11-02 — Redash 26.9.0

Vendored render set for **Redash 26.9.0** using the official `redash/redash:26.9.0` image.

| Field | Value |
| --- | --- |
| Product | Redash 26.9.0 (`getredash/redash`, tag `v26.9.0`) |
| Image | `redash/redash:26.9.0@sha256:fced015dbdb8bf171cbffe73e7841c9331c088b0fbf9542427cf4e72daa7f3c3` — official image pulled from Docker Hub, pinned by tag and digest; no local build |
| Sidecars | `postgres:17.12-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325` and `redis:7.4.12-alpine@sha256:7f7d30b7fdd09467bac58198a1f166dd69789d348d4fe859cccb20e0cf287fbe` |
| Port | `5000` (`httpPort`), written as `expose: ['5000']`; no host port |
| Identity | `fa_gate` — forward-auth gate, product keeps its own login |
| Volumes | `redash-db` → `/var/lib/postgresql/data` |
| Resources | 2 vCPU / 4 GiB / 20 GiB |
| Licence | `BSD-2-Clause`; see `THIRD-PARTY-NOTICES.md` |

## Deviations from upstream

- **Official image:** all Redash services pull `redash/redash:26.9.0` from Docker Hub; no service declares `build:` or `pull_policy:`.
- **No nginx reverse proxy:** the platform edge terminates TLS and routes directly to the `redash` service on port 5000.
- **Pinned sidecars:** `postgres:17.12-alpine` (Redash stays on PostgreSQL 17) and `redis:7.4.12-alpine` replace the upstream template's `pgautoupgrade` and mutable Redis tag.
- **Schema initialization in the entrypoint:** the upstream template expects an operator to run `create_db` once; here the `redash` entrypoint runs schema creation and migrations before starting the server role.
- **Workers wait for health:** the scheduler and workers start once the `redash` healthcheck passes, guaranteeing the schema exists before queues are consumed.
- **Mail defaults to `localhost`:** delivery requires configuring the declared `REDASH_MAIL_*` variables.

## Services

- `redash` — gunicorn web server (default `REDASH_WEB_WORKERS=4`), exposing port 5000.
- `redash-scheduler` — `rq scheduler` for scheduled queries and alert checks.
- `redash-scheduled-worker` — worker consuming `scheduled_queries,schemas`.
- `redash-adhoc-worker` — worker consuming `queries`.
- `redash-worker` — worker consuming `periodic,emails,default`.
- `redash-db` — PostgreSQL 17.12 metadata and results database with a named volume and healthcheck.
- `redash-redis` — Redis 7.4.12 queue/cache with persistence disabled and a healthcheck.

Only `redash` exposes a port. The scheduler and workers share the database and Redis; the catalog's `worker` dependency is served by these services.

## First boot and schema lifecycle

On every start, the `redash` entrypoint runs:

```text
/app/manage.py database create_tables
/app/manage.py db upgrade
exec /app/bin/docker-entrypoint server
```

- `database create_tables` creates the schema on an empty database and does nothing on an existing one.
- `db upgrade` applies outstanding Flask-Migrate migrations, so version bumps migrate the metadata database.
- gunicorn starts on `[::]:5000`; the healthcheck calls `/ping`, which answers `PONG.` once the application is serving.
- The first visit to `/setup` creates the default organization (`slug=default`) and first administrator account. No administrator credential is declared; this is an operator step. An administrator can copy an API key from the user profile.
- `redash-db` holds saved queries, dashboards, query results and data-source configurations and is the volume to back up. Redis is disposable.

## Image and pinning

The Redash services name `redash/redash:26.9.0@sha256:fced015dbdb8bf171cbffe73e7841c9331c088b0fbf9542427cf4e72daa7f3c3` and the catalog records the same digest. The image is built from `python:3.13-slim-bookworm`, runs as the unprivileged `redash` user, exposes port 5000 and keeps the product source under `/app`. The platform's trusted-registry allow-list must admit `docker.io/redash`, `docker.io/library/postgres` and `docker.io/library/redis`.

## Environment (`catalog/env/D11-02.json`)

| Variable | Purpose |
| --- | --- |
| `REDASH_HOST` | Required public route URL used in links in email and notifications; default `https://redash.seamnex.localhost:8443`, no trailing slash or path. |
| `REDASH_COOKIE_SECRET` / `REDASH_SECRET_KEY` | Required secrets (32–128 characters, no default). The cookie secret signs sessions and Redash refuses to start without it; the secret key encrypts stored data-source credentials and must stay stable. Generate separately with `openssl rand -hex 32`. |
| `REDASH_DB_HOST` / `_PORT` / `_NAME` / `_USER` | PostgreSQL endpoint and database; defaults `redash-db:5432`, database and user `redash`. Created by the sidecar on first volume initialization. |
| `REDASH_DB_PASSWORD` | PostgreSQL account password, passed to the sidecar and embedded in `REDASH_DATABASE_URL`; required secret, 16–128 URL-safe characters with a letter and a digit, no default. Changing it after initialization does not rotate the account. |
| `REDASH_REDIS_HOST` / `_PORT` | Redis endpoint for RQ queues, cache and rate limiting; defaults `redash-redis:6379`. |
| `REDASH_LOG_LEVEL` | Python log level; default `INFO`. |
| `REDASH_WEB_WORKERS` / `REDASH_GUNICORN_TIMEOUT` | Gunicorn worker count (default `4`, range 1–16) and request timeout in seconds (default `60`, range 30–900). |
| `REDASH_ENFORCE_HTTPS` | Locked to `false`. Redash's ProxyFix does not honour `X-Forwarded-Proto`; enabling it behind the plain-HTTP edge hop would redirect requests to an unserved HTTPS address. |
| `REDASH_MAIL_SERVER` / `_PORT` / `_USE_TLS` / `_USE_SSL` / `_USERNAME` / `_PASSWORD` / `_DEFAULT_SENDER` | Optional SMTP settings for invitations, password resets and alert email; defaults `localhost`, `25`, TLS/SSL `false`, sender `redash@example.com`. Leaving the server at `localhost` disables delivery. |

## Credential and configuration lifecycle

- **First boot:** the PostgreSQL sidecar creates the declared database and account from `REDASH_DB_*`; `redash` creates the schema and applies migrations; scheduler and workers start after `/ping` succeeds.
- **Later restarts/reconfigures:** schema creation is a no-op and migrations are idempotent. Changing `REDASH_DB_PASSWORD`, `REDASH_DB_NAME` or `REDASH_DB_USER` on an existing database volume does not rewrite the initialized role or database; reset the volume or alter the database.
- **Secrets:** rotating `REDASH_COOKIE_SECRET` signs every user out; rotating `REDASH_SECRET_KEY` makes previously encrypted data-source credentials unreadable until re-encrypted with `manage.py database reencrypt` or re-entered.
- **URL and HTTPS:** `REDASH_HOST` is read on each start and must match the published route. TLS ends at the edge; do not enable `REDASH_ENFORCE_HTTPS`.
- **Identity and API:** the edge gate protects the route and Redash keeps its own login. The REST API uses a per-user API key sent as `Authorization: Key <api_key>`. Alerts can post to configured webhook destinations; the catalog poll interval is 15 minutes.

## Licence and updating

Redash is BSD-2-Clause; the image includes the upstream `LICENSE`. Debian packages and Python query-runner dependencies are under their own licences and are tracked in `THIRD-PARTY-NOTICES.md`.

To update, change the image reference in all five Redash services of `upstream/D11-02/docker-compose.yml` and refresh `imageRef` / `imageDigest` in `catalog/D11-02.json` and `appliesTo.imageRef` in `catalog/env/D11-02.json` in the same commit, then deploy. Back up `redash-db` first, upgrade server, scheduler and workers together, and refresh `SOURCE_REVISION` and the licence records in `THIRD-PARTY-NOTICES.md`.

## Verification status

Static review of the 26.9.0 image digest, Dockerfile, entrypoint, settings, API routes and upstream production Compose template is complete. Runtime smoke testing is pending: verify before relying on the entry that `/setup` creates the administrator, `/ping` returns `PONG.`, and the declared read API endpoints answer with an administrator API key. The combined `create_tables` + `db upgrade` first-boot path should be observed on the first live deployment.
