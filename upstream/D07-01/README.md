# D07-01 — OrangeHRM 5.9.1

Vendored render set for **OrangeHRM 5.9.1** using the official `orangehrm/orangehrm:5.9.1` image.

| Field | Value |
| --- | --- |
| Product | OrangeHRM 5.9.1 (`orangehrm/orangehrm`) |
| Provenance | Official Docker Hub image `orangehrm/orangehrm:5.9.1` |
| Image | `orangehrm/orangehrm:5.9.1@sha256:45a0f734673169ada3aba23463ed4213dddd9bd843bb45e0e9c1f7dc18e357b4` — pinned by tag and digest; no local build |
| Sidecar | `mariadb:11.4.14@sha256:221c31c85c2243416cd7067326bc803694243bcf1d1edd3e655bee3e3124a476` |
| Port | `80` (`httpPort`), written as `expose: ['80']`; no host port |
| Identity | `fa_gate` — forward-auth gate, product keeps its own login (no OIDC/SAML, no header trust) |
| Volumes | `orangehrm-conf` → `/var/www/html/lib/confs`, `orangehrm-db` → `/var/lib/mysql` |
| Resources | 2 vCPU / 3 GiB / 12 GiB |

`docker-compose.yml` is the reviewed source of truth; upstream publishes no Compose file for the official image.

## Deviations from upstream

- **Database:** a `mariadb:11.4.14` sidecar with a named volume and healthcheck provides the schema. The installer creates tables itself and refuses an existing schema, so `MARIADB_DATABASE` is not set.
- **Inline bootstrap:** the official image ships OrangeHRM uninstalled and has no entrypoint hook. Inline Compose configs mount `seamnex-bootstrap.sh` and `seamnex-install-once.php` at `/usr/local/bin`; the bootstrap runs `installer/cli_install.php` once from the `ORANGEHRM_*` environment, keyed on `lib/confs/Conf.php`, and starts Apache.
- **HTTPS shim:** the service `command:` writes a PHP auto-prepend shim that treats the first `X-Forwarded-Proto: https` as HTTPS so OrangeHRM's session cookie and redirects match the TLS-terminating edge.
- **Volumes:** only `lib/confs` and the database are persisted. The image's anonymous `/var/www/html` volume is retained by upstream but not captured as a named platform volume.
- Nothing here patches the product; the inline scripts copy the image's own installer and supply the documented CLI config. Compose interpolates `$` in inline configs, so each is written `$$`.

## Image and pinning

The `orangehrm` service names `orangehrm/orangehrm:5.9.1@sha256:45a0f734673169ada3aba23463ed4213dddd9bd843bb45e0e9c1f7dc18e357b4` and declares neither `build:` nor `pull_policy:`. The catalog records the same digest. The official image runs PHP 8.5 / Apache on Debian 13 and ships OrangeHRM uninstalled.

The platform's trusted-registry allow-list must admit `docker.io/orangehrm`. The image is pinned by tag `5.9.1` and digest above; confirm the tag resolves to that digest before deploying.

## Environment (`catalog/env/D07-01.json`)

The official image does not consume the `ORANGEHRM_*` variables itself; the inline first-boot bootstrap and installer read them, so no operator has to walk through the web installer.

| Variable | Purpose |
| --- | --- |
| `ORANGEHRM_DATABASE_ROOT_PASSWORD` | Required; the installer has no fallback. The privileged account creates the schema and application user. |
| `ORANGEHRM_DATABASE_PASSWORD` | Password of the `orangehrm` application user; the application never runs as root. |
| `ORANGEHRM_DATABASE_HOST` / `_PORT` / `_NAME` / `_USER` | Target database; defaults `orangehrm-db:3306`, schema `orangehrm`, user `orangehrm`. `_NAME` must name an empty schema. |
| `ORANGEHRM_ADMIN_USERNAME` / `_PASSWORD` / `_EMAIL` / `_FIRST_NAME` / `_LAST_NAME` | First administrator and employee record. The email must be monitored; it also receives product notifications. |
| `ORANGEHRM_ORGANIZATION_NAME` / `_COUNTRY` | Organisation written at install. Country is an ISO 3166-1 alpha-2 code (`DE`, not `Germany`). |
| `ORANGEHRM_BASE_URL` | Application URL required for password-reset emails; must be the browser address before `/auth/login`, e.g. `<route>/web/index.php`. |
| `ORANGEHRM_DATA_ENCRYPTION` | Default `false`. When on, the key file lives in `lib/confs/cryptokeys`, so the config volume becomes mandatory in backups. |
| `ORANGEHRM_REGISTRATION_CONSENT` | Default `false` — the platform does not phone home on the operator's behalf. |
| `ORANGEHRM_INSTALLER_LICENSE_AGREED` | Required with default `"true"`. Installation proceeds only when the value is literally `true`; otherwise Apache still starts and the product's web installer remains reachable. |

## Licence and updating

OrangeHRM's licence is GPL-3.0-or-later (the catalog records the short form `GPL-3.0`), as declared in the image and its `composer.json`. Bundled component obligations are tracked in `THIRD-PARTY-NOTICES.md`.

To update, change the image reference in `upstream/D07-01/docker-compose.yml` and refresh `imageRef` / `imageDigest` in `catalog/D07-01.json` and `appliesTo.imageRef` in `catalog/env/D07-01.json` in the same commit, then deploy. There is no local build stage to rebuild.

## Verification status

The official image passed static review and runtime verification: first boot created the schema, administrator and `Conf.php`; reconfigure became ready; restart skipped reinstall; direct login and the portal ticket sign-in relay reached the dashboard and PIM employee list; and HTTPS cookie handling behind the edge worked. The inline bootstrap is embedded rather than stored as separate catalog files.
