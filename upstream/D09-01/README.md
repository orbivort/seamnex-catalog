# D09-01 — OpenProject 18.0.2

Vendored deployment definition for **OpenProject 18.0.2**.

| Field | Value |
| --- | --- |
| Product | OpenProject 18.0.2 (`openproject/openproject`, tag `v18.0.2`) |
| Image | `openproject/openproject:18.0.2@sha256:bcd112ad559909aada54c980a4a0803206fb8aff494d142fd269524186681188` |
| Port | `80` (`httpPort`), written as `expose: ['80']`; no host port |
| Identity | `fa_gate` — forward-auth gate, product keeps its own sign-in |
| Volumes | `pgdata` → `/var/openproject/pgdata`, `assets` → `/var/openproject/assets` |
| Resources | 4 vCPU / 4 GiB / 50 GiB (the two volume quotas: 30 GiB + 20 GiB) |

## Why this definition exists

Upstream `openproject/openproject` ships a build `Dockerfile` and no Compose definition. This tree pins the published all-in-one image used by production deployments. The application tree (`/app`) is not mounted; the image owns it.

## What the image contains

One container under supervisord: PostgreSQL 17 and 18 (both with pgvector; data in `/var/openproject/pgdata`, selected by `PGVERSION`), memcached, the Rails/Puma application and its worker, a hocuspocus collaborative-editing process, and Caddy on port 80 (`SERVER_NAME`). The `database`, `cache` and `worker` dependency roles are satisfied inside the container; do not add services for them.

## Environment (`catalog/env/D09-01.json`)

| Variable | Purpose |
| --- | --- |
| `OPENPROJECT_HOST__NAME` / `SERVER_NAME` | Route host as a bare host (no scheme or port), identical in both. A URL-shaped value causes `400 Invalid host_name configuration`. |
| `PGVERSION` | PostgreSQL major started by supervisord, `17` or `18`, default `18`. The image refuses to start when `PGVERSION` disagrees with `$PGDATA/PG_VERSION`. |
| `OPENPROJECT_HTTPS` / `OPENPROJECT_HSTS` | `true` / `false`. TLS ends at the edge, so Rails must build `https` links and mark cookies `Secure`, but must not emit its own HSTS header or redirect the internal plain-HTTP hop. |
| `SECRET_KEY_BASE` | Required secret. The image ships `OVERWRITE_ME`; inheriting it makes session cookies forgeable. Rotating it signs everyone out. |
| `OPENPROJECT_SEED__ADMIN__USER__PASSWORD` | Required secret, read once while no administrator exists. Without it the seeder applies its documented `admin` default. |
| `OPENPROJECT_SEED__ADMIN__USER__PASSWORD__RESET` | Default `false`. Note the doubled underscores; read at first boot only. An instance seeded with `true` keeps requiring the change. |

## Operational notes

- **First boot is slow:** the entrypoint creates the cluster, migrates and seeds before Caddy serves the application. The healthcheck `start_period` is 900 s; `verify` waits `SEAMNEX_VERIFY_TIMEOUT_MS`.
- **PostgreSQL 17 → 18:** moving between majors is a data migration, not an image tag bump. `PGVERSION` defaults to `18`. To migrate an existing PostgreSQL 17 volume, back up first, follow the upstream PostgreSQL 18 migration guide (or the bundled `docker/prod/postgres-db-upgrade` helper), and never point PostgreSQL 17 binaries at PostgreSQL 18 data.
- **Caddy placeholder:** requests whose `Host` does not match `SERVER_NAME` hit a static placeholder; matching requests are reverse-proxied to Puma and can answer `502` while Rails starts. Trust the container health status.
- **Healthcheck:** the probe requests `/health_checks/default` with `Host: $SERVER_NAME` and asserts HTTP `200`. Re-test this path after any image bump.
- **Sizing:** the listed allocation is the all-in-one minimum; PostgreSQL, Puma, Caddy, hocuspocus and the worker share one cgroup.
- **Post-upgrade administration:** after a major upgrade, work package statuses may need categories and custom-field configurations should be reviewed. Re-test the four documented API operations after deployment.
- **Community edition:** native OIDC/SAML and several board features require an Enterprise token. The OmniAuth strategy is filtered at boot; the product consumes no forwarded identity header and `sloSupported` is `false`. This is recorded as the entry's `deviation`.
- **Limits:** no SMTP configuration is included, so invitations and password resets are not delivered.

## Expected behaviour

| Probe | Expected result |
| --- | --- |
| `GET /health_checks/default` with the route `Host` | `200`, `Application is running` |
| `GET /login` | `200`, `Sign in | OpenProject` |
| Sign-in as the seeded `admin` | forced password change, then home page |
| `GET /api/v3/work_packages` with a session | `200`, `WorkPackageCollection` |
| `GET /` at the edge without a platform session | `401` (forward-auth) |

The route is served over TLS at the platform edge.

## Verification status

The catalog and environment records and the image layout passed static review. Runtime verification of this pin, the Caddy healthcheck, hocuspocus memory headroom and the four API operations is pending.
