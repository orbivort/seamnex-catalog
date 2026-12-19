# D01-02 — Krayin CRM 2.2.0

Vendored render set for **Krayin CRM** from the official Docker image `webkul/krayin:2.2.0`. The catalog entry is `catalog/D01-02.json` and its environment declaration is `catalog/env/D01-02.json`.

| Item | Value |
| --- | --- |
| Product / source | Krayin CRM 2.2.0 — `krayin/laravel-crm` |
| Image | `webkul/krayin:2.2.0` from Docker Hub |
| Image digest | `sha256:5a5e6e86bdede8ecd72db7805c4a471c9111513efae95de3e8c80a7bb0e517b9` |
| Source revision | `krayin/laravel-crm@v2.2.0` (`SOURCE_REVISION`) |
| Packaging | `compose`; one service, no build, no sidecar |
| Port | `80` exposed to the platform edge only; no host port |
| Volumes | `krayin-db` → `/var/lib/mysql`; `krayin-storage` → `/var/www/laravel-crm/storage` |
| Resources | 2 vCPU, 3072 MiB memory, 12288 MiB disk |
| Licence | MIT for Krayin CRM; see `THIRD-PARTY-NOTICES.md` |
| Guarantee class | `fa_gate` (platform edge gate, Krayin's own browser login) |

`docker-compose.yml` is the reviewed source of truth for this render set.

## Why this render set exists

The official image is self-contained (MySQL 8.0, PHP-FPM 8.3 / Laravel 12, nginx on port 80 and supervisord) but ships with public lab credentials and `http://` defaults. This repository pins the official image without rebuilding or patching it, and adds a small wrapper:

- A temporary socket-only MySQL instance sets the root password, rotates the `krayin` application account password, replaces the seeded administrator while its password is still the factory default `admin123`, and writes production settings into `.env`.
- `seamnex-proxy.php` honours the first `X-Forwarded-Proto` scheme so redirects and Secure session cookies match the TLS-terminating edge. Identity remains Krayin's own session login; the edge must overwrite `X-Forwarded-Proto`.
- The healthcheck fetches `/admin/login` and runs `SELECT 1` as the declared `krayin` account.
- Both the MySQL datadir and Laravel's writable storage are named volumes.

The image is fetched from Docker Hub and is not rebuilt or relabelled; the platform's trusted-registry allow-list must admit `docker.io/webkul`.

## Environment schema

`catalog/env/D01-02.json` declares eight variables:

| Variable | Type | Required | Default | Secret |
| --- | --- | --- | --- | --- |
| `KRAYIN_APP_URL` | URL | yes | `https://krayin.seamnex.localhost:8443` | no |
| `KRAYIN_APP_KEY` | string | yes | — | yes |
| `KRAYIN_APP_TIMEZONE` | string | no | `UTC` | no |
| `KRAYIN_DB_ROOT_PASSWORD` | string | yes | — | yes |
| `KRAYIN_DB_PASSWORD` | string | yes | — | yes |
| `KRAYIN_ADMIN_NAME` | string | yes | `Platform Administrator` | no |
| `KRAYIN_ADMIN_EMAIL` | string | yes | `crm.admin@example.com` | no |
| `KRAYIN_ADMIN_PASSWORD` | string | yes | — | yes |

Rules enforced by the declaration and bootstrap:

- `KRAYIN_APP_URL` must be an absolute `http(s)` origin with no path, query, trailing slash or fragment. Plain HTTP is a development-only concession and writes `SESSION_SECURE_COOKIE=false`.
- `KRAYIN_APP_KEY` must be `base64:` followed by a 43-character base64 value decoding to 32 bytes. Never reuse the image's public key.
- Both database passwords are 16–256 printable non-space ASCII characters and must differ.
- `KRAYIN_APP_TIMEZONE` must be a PHP IANA timezone identifier.
- Admin name is 1–255 non-whitespace bytes after trimming; admin email is a valid address of at most 255 bytes; admin password is 12–72 printable non-space ASCII characters and may not be `admin123`.
- No secret has a default.

## Credential and configuration lifecycle

| Input | When it takes effect | Notes |
| --- | --- | --- |
| `KRAYIN_APP_URL` | Every start | Written to `APP_URL`; must be the public HTTPS edge URL in deployed use. |
| `KRAYIN_APP_KEY` | Every start | Changing it makes previously encrypted values and sessions unreadable. |
| `KRAYIN_APP_TIMEZONE` | Every start | `APP_TIMEZONE`; empty is normalised to `UTC`. |
| `KRAYIN_DB_ROOT_PASSWORD` | First boot sets it; later starts must present the same secret | Not rotated by changing the environment. Keep this value with backups of `krayin-db`. |
| `KRAYIN_DB_PASSWORD` | Every start | Rotated onto the `krayin` application MySQL account; the supported application-password rotation path. |
| `KRAYIN_ADMIN_NAME` / `_EMAIL` / `_PASSWORD` | First start, and later starts only while the admin still uses the factory password | Once an operator changes the password in Krayin, these values are ignored by design. |

The admin update is one-way: an operator-changed administrator password is never overwritten. There is no automatic recovery if `KRAYIN_DB_ROOT_PASSWORD` no longer matches the secret stored in `krayin-db`.

## Integration surface and limits

- **Admin UI:** `https://<edge>/admin/login`. The catalog's `apiBaseUrl` points to the admin root for display only.
- **Inbound API:** none supported by open-source 2.2.0. Do not use the setup-only `/install/api/*` routes for integration; `operationInventory` is empty.
- **Outbound webhooks:** workflow automation can execute webhook actions for Lead, Person, Activity and Quote entities, configured in the admin UI. This is an operator-configured notification surface, not a guaranteed-delivery event bus. Krayin's webhook guard rejects loopback, private and reserved destinations; integrate with private receivers through a public HTTPS relay.
- No OIDC/SAML integration is configured; inbound identity is the edge gate plus Krayin's own login (120-minute default session lifetime).

## Backup and upgrade

Back up both volumes: `krayin-db` (`/var/lib/mysql`, which stores all CRM data and database accounts) and `krayin-storage` (`/var/www/laravel-crm/storage`, which stores file sessions, logs, uploads and other runtime state). Take a MySQL-consistent backup of `krayin-db`; a restore also needs the matching `KRAYIN_DB_ROOT_PASSWORD`. The database schema and application code live in the image.

This entry pins `webkul/krayin:2.2.0` and its manifest digest; do not use a floating tag. Upgrading requires a separate review of the new official image, wrapper compatibility, upstream migration steps, catalog digest updates and runtime checks.

## Licence and verification

Krayin CRM is MIT-licensed. Dependencies and bundled components under their own licences are tracked in `THIRD-PARTY-NOTICES.md`. The Compose wrapper and inline helpers are catalog-authored infrastructure for operating the official image; no upstream application code is modified.

Verification covered Compose schema rendering, schema and policy validation, and a Docker smoke test of first boot, healthcheck, login, cookie security and restart with persistent volumes. End-to-end webhook delivery to an external receiver was not tested.

### Diagnostics

- `could not authenticate to MySQL as root`: `KRAYIN_DB_ROOT_PASSWORD` no longer matches the credential stored in `krayin-db`; supply the original password or restore a matching backup.
- `KRAYIN_ADMIN_PASSWORD must not be the shipped default`: choose a non-default 12–72 character printable ASCII password.
- `KRAYIN_DB_ROOT_PASSWORD and KRAYIN_DB_PASSWORD must be different secrets`: change one of them.
- Admin changes appear ignored: the account already has a non-default password and the wrapper preserves it; update the account inside Krayin.
- A workflow webhook to a private URL is rejected: configure a public HTTPS relay rather than weakening the guard.
