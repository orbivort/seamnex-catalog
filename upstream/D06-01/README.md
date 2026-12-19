# D06-01 — ERPNext 16.63.0

Vendored deployment definition for **ERPNext 16.63.0**.

| Field | Value |
| --- | --- |
| Product | ERPNext 16.63.0 — `frappe/erpnext` (application only) |
| Packaging reference | `frappe/frappe_docker` Compose layout (`compose.yaml`, `compose.mariadb.yaml`, `compose.redis.yaml`) |
| Definition licence | Derived from MIT-licensed `frappe_docker`; notice in `LICENSE.frappe_docker`. Original additions are GPL-3.0-only. ERPNext is GPL-3.0-only; bundled Frappe Framework 16.65.0 is MIT. |
| Image | `frappe/erpnext:v16.63.0@sha256:1260b1d256e8d5c4cfc0b48259092b231bf76fd31e08d1dfb93b99a961a795aa` — multi-arch, pinned by tag and index digest |
| Port | `8080` (`httpPort`, nginx via `NGINX_LISTEN_PORT`) |
| Identity | `native` — OIDC through Frappe's `Social Login Key` with the `Keycloak` provider |
| Shared with | `D05-01` (not vendored in this repository) |
| Volumes | `sites` (20 GiB), `db-data` (40 GiB) |
| Resources | 4 vCPU / 8 GiB |

## Why this definition exists

`frappe/erpnext` ships no Compose file, so the deployment definition is vendored here. `SOURCE_REVISION` records the upstream revision. Keep `LICENSE.frappe_docker` with any copy of this directory; the MIT attribution covers the derived Compose text and does not relicense ERPNext or the official image.

## Services

| Service | Role |
| --- | --- |
| `erpnext` | nginx on `8080`; carries the instance network alias and serves the platform route. |
| `erpnext-backend` | gunicorn on `8000` plus the first-boot bootstrap; healthcheck uses `sites/<site>/.seamnex-ready`. |
| `erpnext-websocket` | socket.io on `9000`; required by nginx as an upstream. |
| `erpnext-worker-short` / `erpnext-worker-long` | RQ workers for email, reports and imports. |
| `erpnext-scheduler` | `bench schedule`. |
| `erpnext-db` | MariaDB 11.4.14 with `utf8mb4` / `utf8mb4_unicode_ci`. |
| `erpnext-redis-cache` / `erpnext-redis-queue` | Redis 7.4.12-alpine, no persistence. |

## Deviations from the reference layout

1. **No `configurator` service:** the platform requires every container to stay running, so the backend writes `common_site_config.json` during start-up.
2. **`bench new-site` is part of the definition:** a fresh deployment does not serve nginx in front of an empty `sites` volume.
3. **Site name and origin:** `FRAPPE_SITE_NAME_HEADER` is a literal site name (`ERPNEXT_SITE_NAME`), while `ERPNEXT_SITE_ORIGIN` sets `host_name` on every start.
4. **No `pull_policy: always` or `platform:` pin**, leaving those host-policy decisions to the platform.

## First start

On first boot, MariaDB becomes healthy and `erpnext-backend`:

1. writes `common_site_config.json` (database, Redis, socketio port);
2. runs `bench new-site --install-app erpnext` (several minutes);
3. writes `sites/currentsite.txt` and `.seamnex-ready`;
4. sets `host_name` from `ERPNEXT_SITE_ORIGIN` on every start;
5. converges the database account for the current container address;
6. applies `Social Login Key` from `ERPNEXT_SSO_*` on every start (skipped when disabled or no secret exists);
7. starts gunicorn (`start.sh`).

The websocket, worker and scheduler services then start, followed by nginx on `8080`. A cold install can exceed the platform's 300 s default verify window; set `SEAMNEX_VERIFY_TIMEOUT_MS=1200000` before the first deployment. Reconfigures reuse the marker.

## Single sign-on

Frappe stores identity configuration in a site-database row, not in the environment. The backend bootstrap upserts the `Social Login Key` named `keycloak`, applies `System Settings.session_expiry` and `disable_user_pass_login` and `Portal Settings.default_role`, and commits. `ERPNEXT_SSO_CLIENT_SECRET` must be present before the container starts.

| Capability | Status |
| --- | --- |
| OAuth 2.0 / OIDC | native, per site (`Social Login Key`) |
| Keycloak as a first-class provider | yes (`login_via_keycloak`) |
| SAML 2.0, OIDC discovery, PKCE | no |
| ID-token signature verification | no — the userinfo call is the trust anchor |
| Claim → role mapping | no — only `Portal Settings.default_role`, on creation |
| Back-channel / RP-initiated logout | no |

### Client and site configuration

| Keycloak client | Value |
| --- | --- |
| client id | `seamnex-<slug>` |
| protocol | `openid-connect`, confidential, standard flow only, no direct grants |
| redirect URI | `<route origin>/api/method/frappe.integrations.oauth2_logins.login_via_keycloak` |
| back-channel logout | not registered |
| PKCE | none |

| Site row field | Source |
| --- | --- |
| `base_url` | `ERPNEXT_SSO_BASE_URL` = `http://keycloak:8080/realms/seamnex` (internal issuer) |
| `authorize_url` | `ERPNEXT_SSO_AUTHORIZE_URL` — published IdP origin (browser leg) |
| `access_token_url` / `api_endpoint` | `ERPNEXT_SSO_TOKEN_URL` / `_USERINFO_URL` — internal origin (server leg) |
| `auth_url_data` | `response_type=code` plus `ERPNEXT_SSO_SCOPE` (`openid profile email`) |
| `user_id_property` | `ERPNEXT_SSO_USER_ID_PROPERTY` (`sub`) |
| `sign_ups` | `ERPNEXT_SSO_SIGN_UPS` (`Allow`) |
| `custom_base_url` | `0` |

### Provisioning, roles and sessions

- A first sign-in with `Allow` creates an enabled `Website User` with a random password; `Deny` returns 403. Existing disabled users are refused.
- `Portal Settings.default_role` is the only role conferred on creation. ERP operator access requires `System User` plus roles, applied in-product or via a hook.
- `ERPNEXT_SESSION_EXPIRY` (default `08:00:00`) sets `System Settings.session_expiry`.
- `ERPNEXT_SSO_DISABLE_LOCAL_LOGIN` (default `false`) keeps the password form available.
- `sloSupported` is `false`: signing out of the platform leaves the ERPNext session alive until expiry.

## Images

| Image | Digest |
| --- | --- |
| `frappe/erpnext:v16.63.0` | `sha256:1260b1d256e8d5c4cfc0b48259092b231bf76fd31e08d1dfb93b99a961a795aa` — matches the catalog `imageDigest` |
| `mariadb:11.4.14` | `sha256:221c31c85c2243416cd7067326bc803694243bcf1d1edd3e655bee3e3124a476` |
| `redis:7.4.12-alpine` | `sha256:7f7d30b7fdd09467bac58198a1f166dd69789d348d4fe859cccb20e0cf287fbe` |

## Verification status

The 16.63.0 pin and deployment layout passed static review; runtime verification of the pin is pending. The tested stack uses nine containers (nginx, backend, websocket, two workers, scheduler, MariaDB and two Redis instances). The documented SSO capabilities are based on source inspection.
