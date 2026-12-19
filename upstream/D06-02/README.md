# D06-02 — Dolibarr 24.0.4

Vendored render set for **Dolibarr 24.0.4** using the official `dolibarr/dolibarr:24.0.4` image.

| Field | Value |
| --- | --- |
| Product | Dolibarr 24.0.4 (`Dolibarr/dolibarr`, tag `24.0.4`) |
| Provenance | Official Docker Hub image `dolibarr/dolibarr:24.0.4`, built from `Dolibarr/dolibarr-docker` |
| Image | `dolibarr/dolibarr:24.0.4@sha256:59b09a17550232765a92c4128dac21204c47d72fbf1a4dd4389d36ddef352fe4` — pinned by tag and digest; no local build |
| Sidecar | `mariadb:11.4.14@sha256:221c31c85c2243416cd7067326bc803694243bcf1d1edd3e655bee3e3124a476` |
| Port | `80` (`httpPort`), written as `expose: ['80']`; no host port |
| Identity | `fa_gate` — forward-auth gate, product keeps its own login |
| Volumes | `dolibarr-documents` → `/var/www/documents`, `dolibarr-custom` → `/var/www/html/custom`, `dolibarr-db` → `/var/lib/mysql` |
| Resources | 2 vCPU / 3 GiB / 16 GiB |
| Licence | `GPL-3.0-or-later` (catalog records the short form `GPL-3.0`); see `THIRD-PARTY-NOTICES.md` |

## Deviations from upstream

| Deviation | Why |
| --- | --- |
| Official `dolibarr/dolibarr:24.0.4` image pulled from Docker Hub | The image carries the product's own `/usr/local/bin/docker-run.sh` first-boot installer and upgrader; this repository does not build or patch it. |
| `mariadb:11.4.14` sidecar added | Dolibarr needs a MySQL/MariaDB schema. The sidecar creates the empty schema and application account on first start. |
| Only `dolibarr-documents` and `dolibarr-custom` mounted | These are the state directories outside the database; mounting the whole application tree would shadow the product. |
| No cron-role service | Scheduled Dolibarr jobs require a separate container started from the same image with `DOLI_CRON=1`, the same volumes and database, and a non-empty `DOLI_CRON_KEY` / `DOLI_CRON_USER`. |
| `expose: ['80']` instead of `ports:` | The platform publishes no host port and reaches the container on the instance network. |

The image's `docker-run.sh` writes `/var/www/html/conf/conf.php`, waits for MariaDB, creates tables and seed rows, creates the first SuperAdmin, activates the listed modules and writes `/var/www/documents/install.lock`. Later starts skip schema initialization when `install.lock` and the database exist, and run the image's upgrade path when needed.

`conf.php` lives in the container layer rather than a named volume, so recreating the container regenerates it from the environment. `dolibarr-documents`, `dolibarr-custom` and `dolibarr-db` are the volumes to back up.

## Image and pinning

The `dolibarr` service names `dolibarr/dolibarr:24.0.4@sha256:59b09a17550232765a92c4128dac21204c47d72fbf1a4dd4389d36ddef352fe4` and declares neither `build:` nor `pull_policy:`. The catalog records the same digest. The image runs PHP 8.5.14 and Apache 2.4.72 on Debian 12 (bookworm), exposes port 80 and declares the volumes above. The platform's trusted-registry allow-list must admit `docker.io/dolibarr`.

## Environment (`catalog/env/D06-02.json`)

| Variable | Purpose |
| --- | --- |
| `DOLI_URL_ROOT` | Required public route URL written into `conf.php`, with no trailing slash or path; must be `https://` behind the edge. Default `https://dolibarr.seamnex.localhost:8443`. |
| `DOLI_DB_HOST` / `DOLI_DB_PORT` | Database endpoint; default `dolibarr-db:3306`. |
| `DOLI_DB_NAME` / `DOLI_DB_USER` | Empty schema and application account created by the MariaDB sidecar; default `dolibarr` / `dolibarr`. Fixed at deployment creation. |
| `DOLI_DB_PASSWORD` | Application database password; required secret, at least 16 characters, no default. Changing it after initialisation does not rotate the MariaDB account. |
| `DOLI_DATABASE_ROOT_PASSWORD` | MariaDB root password read by the sidecar on first initialisation; required secret, at least 16 characters, no default. Changing it later does not rotate the root account. |
| `DOLI_ADMIN_LOGIN` / `DOLI_ADMIN_PASSWORD` | First SuperAdmin account, used only on first database installation. Login defaults to `admin`; password is a required secret of at least 12 characters, stored as an MD5 hash. |
| `DOLI_INSTANCE_UNIQUE_ID` | Required secret (24–128 characters) written to `$dolibarr_main_instance_unique_id` for encrypted values and session-cookie salt. Keep it stable across redeploys; generate with `openssl rand -hex 32`. |
| `DOLI_COMPANY_NAME` / `DOLI_COMPANY_COUNTRYCODE` | Company identity stored on first installation; defaults `Example GmbH` / `DE` (ISO 3166-1 alpha-2 uppercase). |
| `DOLI_ENABLE_MODULES` | Comma-separated Dolibarr module names without the `mod` prefix, activated during first installation. Default `Societe,Facture,Commande,Fournisseur,Product,Stock,Projet,Agenda,Api`. `Api` enables the REST API; unknown names log `FAILED` without aborting the install. |

## Credential and configuration lifecycle

- **First boot:** `DOLI_ADMIN_PASSWORD`, `DOLI_DB_PASSWORD`, `DOLI_DATABASE_ROOT_PASSWORD` and `DOLI_INSTANCE_UNIQUE_ID` are required. The MariaDB sidecar applies the database password on first volume initialisation; the Dolibarr installer writes the schema, admin row, company settings, modules and `install.lock`.
- **Later restarts/reconfigures:** with `install.lock` and the database present, schema initialization is skipped. Changing database, admin, company or module variables on an existing instance does not rewrite the initialized database; change them in the product or reset the relevant volume/deployment.
- **URL changes:** `DOLI_URL_ROOT` is written to `conf.php` when the container starts without that file. Recreate the container to regenerate it; a plain restart keeps the existing file.
- **HTTPS behind the edge:** Dolibarr's `isHTTPS()` recognises `X-Forwarded-Proto: https`. The edge must forward that header; no shim is added by this render set.
- **Identity/API:** the edge gate protects the route and Dolibarr keeps its own login. The REST API under `/api/index.php` requires the `Api` module and a per-account API key supplied in the `DOLAPIKEY` header (or `Authorization: Bearer`).

## Licence and updating

Dolibarr is licensed under GPL-3.0-or-later; the catalog records the short form `GPL-3.0`. The official image contains no top-level licence file; bundled components are tracked in `THIRD-PARTY-NOTICES.md`.

To update, change the image reference in `upstream/D06-02/docker-compose.yml` and refresh `imageRef` / `imageDigest` in `catalog/D06-02.json` and `appliesTo.imageRef` in `catalog/env/D06-02.json` in the same commit, then deploy. Back up `dolibarr-documents`, `dolibarr-custom` and `dolibarr-db` first; the image entrypoint applies schema upgrades when the new version is newer than the installed database.

## Verification status

Static validation and a Docker smoke test passed: first-boot installation, administrator and company configuration, module activation, the documented read-only REST API endpoints, and HTTPS cookie behaviour behind the edge. Scheduled jobs are not included; a separate `DOLI_CRON=1` container is required for them. `conf.php` is regenerated on container recreation; no bootstrap config or image patch exists in this repository.
