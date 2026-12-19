# D02-01 — Mautic 7.2.4

Vendored render set for **Mautic 7.2.4** using the official `mautic/mautic:7.2.4-apache` image.

| Field | Value |
| --- | --- |
| Product | Mautic 7.2.4 (`mautic/mautic`) |
| Image | `mautic/mautic:7.2.4-apache@sha256:b163d05f9e87abff2696a948d23197699acaac0593a1a5cd9ca02ca872a2cb99` — official image pulled from Docker Hub |
| Sidecar | `mariadb:11.4.14@sha256:221c31c85c2243416cd7067326bc803694243bcf1d1edd3e655bee3e3124a476` |
| Port | `80` (`httpPort`), written as `expose: ['80']`; no host port |
| Identity | `fa_gate` — forward-auth gate, product keeps its own login |
| Volumes | `mautic-config`, `mautic-media`, `mautic-logs`, `mautic-db` |
| Resources | 2 vCPU / 2 GiB / 20 GiB |

`docker-compose.yml` is the reviewed source of truth for this render set.

## Deviations from upstream

- **Image:** the render set pulls the official `mautic/mautic:7.2.4-apache` image on both `mautic-web` and `mautic-cron`, pinned by tag and digest. No `Dockerfile`, `build:` or `pull_policy:` is declared.
- **Database:** a MariaDB sidecar creates the schema and application account, with a healthcheck gating the application on `--innodb_initialized`.
- **First boot:** the official image ships uninstalled. An inline `mautic-bootstrap` config is mounted at `/usr/local/bin/seamnex-bootstrap.sh` and used as the entrypoint of both services. It runs `bin/console mautic:install` once, then delegates to the image's `/entrypoint.sh`. `/var/www/html/config/local.php` marks an installed instance; restarts do not reinstall.
- **Proxy trust:** `SEAMNEX_MAUTIC_TRUSTED_PROXIES` (default: the three private ranges) is written to `trusted_proxies` on every start so post-login redirects use the public route.
- **API:** `SEAMNEX_MAUTIC_API_ENABLED` (default `1`) writes `api_enabled` and `api_enable_basic_auth` into `local.php`.
- **Cron:** a second container runs `DOCKER_MAUTIC_ROLE=mautic_cron` from the same image and bootstrap; scheduled campaigns and segments run there.
- **Volumes:** `/var/www/html/var` as a whole is not mounted because the image ships a pre-built `var/cache/prod`.

## Environment (`catalog/env/D02-01.json`)

| Variable | Purpose |
| --- | --- |
| `MAUTIC_SITE_URL` | Published route including the edge port; used to build absolute URLs. Installation-only. |
| `MAUTIC_DB_HOST` / `_PORT` / `_NAME` / `_USER` | Database target; must match the sidecar (`mautic-db:3306`, schema `mautic`, user `mautic`). |
| `MAUTIC_DB_PASSWORD` | Application account password, injected into both containers. |
| `MAUTIC_DATABASE_ROOT_PASSWORD` | Required root password for the sidecar; must differ from `MAUTIC_DB_PASSWORD`. |
| `MAUTIC_DB_TABLE_PREFIX` | Locked to empty; the 7.2.4 installer creates an unprefixed schema. |
| `MAUTIC_ADMIN_USERNAME` / `_PASSWORD` / `_EMAIL` / `_FIRSTNAME` / `_LASTNAME` | First administrator, read once by the install. The email must be monitored for failed sends and cron errors. |

`SEAMNEX_MAUTIC_TRUSTED_PROXIES` and `SEAMNEX_MAUTIC_API_ENABLED` are read by the Compose file but are not declared in the environment schema, so only the Compose defaults apply.

## Operations

### Recovering a failed installation

The installer refuses a schema whose tables already exist. Repair a half-finished install by removing the database volume and deploying again (the example assumes the platform project name convention):

```bash
docker volume rm seamnex-mautic_mautic-db
```

### Updating

Resolve the new official image's OCI index digest, update the `image:` tags in `docker-compose.yml` (both `mautic-web` and `mautic-cron`), refresh `SOURCE_REVISION`, and update `imageRef`, `imageDigest` and `upstream` in `catalog/D02-01.json`, `appliesTo.imageRef` in `catalog/env/D02-01.json`, the licence entries in `THIRD-PARTY-NOTICES.md`, and this README in the same commit.

### Licence and verification

Mautic is GPL-3.0; bundled plugin/theme licence declarations remain tracked in `THIRD-PARTY-NOTICES.md`. The official image's labels are upstream's and are not edited.

The 7.2.4 image pin, digest and bootstrap compatibility passed static review; runtime verification of this pin is pending. The image supports PHP 8.3 / Apache 2.4 on Debian 12 and provides `/entrypoint.sh`, role scripts and the `mautic:install` CLI used by the bootstrap.
