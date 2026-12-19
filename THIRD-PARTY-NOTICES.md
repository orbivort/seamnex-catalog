# Third-Party Notices

This document identifies the third-party applications, container images and
operating-system layers used by the Seamnex Catalog, together with their licences,
attribution requirements and verification status. It applies to the catalog's
initial release.

## 1. Scope and evidence

The repository's original code is licensed under `GPL-3.0-only` (see `LICENSE`).
That includes the catalog records (`catalog/*.json`), environment schemas
(`catalog/env/*.json`), vendored Compose definitions and inline bootstrap content
(`upstream/*/`), the local-build `Dockerfile` and `deploy/` helpers for D01-03, and
this document. The D06-01 Compose definition adapts the MIT-licensed
`frappe/frappe_docker` layout; that notice is preserved at
`upstream/D06-01/LICENSE.frappe_docker` and reproduced in §5.7.

The repository has no package manifest or lockfile. Every third-party component is
one of:

- a product selected by a catalog record;
- a container image named in a vendored Compose file or Dockerfile; or
- an operating-system, runtime or library layer bundled inside one of those images.

Images are pinned by tag and digest in `catalog/<id>.json` and
`upstream/<id>/docker-compose.yml` (the D01-03 base images are pinned by tag in its
`Dockerfile`). Third-party components remain under their own licences and are not
relicensed by this repository.

### Evidence status

| Status | Meaning |
| --- | --- |
| `repo` | The licence was read from the upstream project's licence file at the pinned version and is mirrored in `catalog/<id>.json`. |
| `inherited` | The terms belong to a base image, sidecar or OS layer that this repository does not modify, and are passed through unchanged. |
| `unverified` | The identifier is recorded, but the licence of the deployed artefact is not confirmed at file level. Do not rely on it for redistribution. |

### Out of scope

The edge proxy, identity provider, control plane and deployment host are not part
of this repository. Network services reached by a product (such as an SMTP relay,
external identity provider or operator-supplied database) are also outside this
document.

## 2. Component inventory

`GPL-3.0` in a catalog record is the short form for the full SPDX expression shown
here (`GPL-3.0-only` or `GPL-3.0-or-later`).

### 2.1 Catalog applications

| Entry | Component | Version | Licence (SPDX) | Role | Evidence |
| --- | --- | --- | --- | --- | --- |
| `D01-02` | Krayin CRM | 2.2.0 | `MIT` | CRM application | `repo` |
| `D01-03` | Atomic CRM | 2.0.0 | `MIT` | CRM application (locally built image) | `repo` |
| `D02-01` | Mautic | 7.2.4 (image `7.2.4-apache`) | `GPL-3.0-only` | Marketing automation | `unverified` |
| `D06-01` | ERPNext | 16.63.0 | `GPL-3.0-only` | ERP application | `repo` |
| `D06-01` | Frappe Framework (bundled) | 16.65.0 | `MIT` | ERPNext platform | `repo` |
| `D06-02` | Dolibarr | 24.0.4 | `GPL-3.0-or-later` | ERP and CRM application | `repo` |
| `D07-01` | OrangeHRM | 5.9.1 | `GPL-3.0-or-later` | HR application | `repo` |
| `D09-01` | OpenProject | 18.0.2 | `GPL-3.0-only` | Project management | `repo` |
| `D11-02` | Redash | 26.9.0 | `BSD-2-Clause` | Query, visualization and BI | `repo` |

### 2.2 Sidecars, runtimes and base layers

| Component | Version | Licence (SPDX) | Used by | Evidence |
| --- | --- | --- | --- | --- |
| MariaDB | 11.4.14 | `GPL-2.0-only` (server), `LGPL-2.1-only` (client libraries) | D02-01, D06-01, D06-02, D07-01 | `inherited` |
| Redis | 7.4.12 (`7.4.12-alpine`) | `RSALv2` or `SSPL-1.0` (dual) | D06-01, D11-02 | `inherited` |
| Supabase PostgreSQL | 17.6.1.136 | `PostgreSQL` plus bundled extensions | D01-03 | `inherited` |
| Supabase GoTrue | 2.199.0 | `MIT` | D01-03 | `repo` |
| PostgREST | 14.18 | `MIT` | D01-03 | `repo` |
| Supabase storage-api | 1.98.7 | `Apache-2.0` | D01-03 | `repo` |
| Supabase edge-runtime | 1.79.2 | `MIT` | D01-03 | `repo` |
| Kong Gateway (OSS) | 3.9.5 | `Apache-2.0` | D01-03 | `inherited` |
| PostgreSQL | 17.12 (`17.12-alpine`) | `PostgreSQL` | D11-02 | `inherited` |
| PHP | 8.3, 8.5 | `PHP-3.01` | D01-02, D02-01, D06-02, D07-01 | `inherited` |
| Apache HTTP Server | 2.4 | `Apache-2.0` | D02-01, D06-02, D07-01 | `inherited` |
| nginx | 1.24.0, 1.29.8 | `BSD-2-Clause` | D01-02, D01-03 | `inherited` |
| Node.js | 24 | `MIT` | D01-03 | `inherited` |
| MySQL Community Server | 8.0.45 | `GPL-2.0-only` (with MySQL FOSS License Exception) | D01-02 | `inherited` |
| supervisor | 4.2.5 | `BSD-3-Clause`-style | D01-02 | `inherited` |
| Debian GNU/Linux | 12 (bookworm), 13 (trixie) | mixed per package | D02-01, D06-01, D07-01, D11-02 | `inherited` |
| Ubuntu GNU/Linux | 24.04.4 LTS (noble) | mixed per package | D01-02 | `inherited` |
| Alpine Linux | 3.23, 3.24, 3.25 | mixed (`MIT` for musl, `GPL-2.0-only` for BusyBox) | D01-03, D06-01, D11-02 | `inherited` |

## 3. Component notices

The pinned image references below are authoritative for the exact artefacts
reviewed. Additional tags and digests are recorded in the corresponding catalog
and Compose files.

### 3.1 Catalog applications

#### Krayin CRM — `D01-02`

- **Image:** `webkul/krayin:2.2.0@sha256:5a5e6e86bdede8ecd72db7805c4a471c9111513efae95de3e8c80a7bb0e517b9`
- **Licence:** `MIT`, read from `/var/www/laravel-crm/LICENSE` in the image. The
  root project and the local `krayin/*` packages also declare MIT.
- **Copyright:** Copyright 2010-2025, Webkul Software; contributors.
- **Source:** <https://github.com/krayin/laravel-crm> ·
  <https://hub.docker.com/r/webkul/krayin>
- **Bundled components:** Ubuntu 24.04.4, PHP 8.3.30, nginx 1.24.0, MySQL 8.0.45
  (with the MySQL FOSS License Exception), supervisor 4.2.5, and 112 Composer
  packages. The Composer set includes MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only,
  GPL-2.0-or-later, GPL-3.0-only, LGPL-2.1, LGPL-2.1-or-later, LGPL-3.0 and
  LGPL-3.0-or-later packages; `prettus/laravel-validation` ships an MIT
  `LICENSE.md`.
- **Platform additions:** inline Compose `configs` for bootstrap and the PHP proxy
  are original `GPL-3.0-only` code configured at runtime; they are not baked into
  the image and do not modify Krayin or its Composer dependencies.
- **Notice:** Retain `/var/www/laravel-crm/LICENSE`, the `LICENSE`/`COPYING` files
  under `vendor/`, and `/usr/share/doc/*/copyright` from the Ubuntu image when
  redistributing.

#### Atomic CRM — `D01-03`

- **Image:** `seamnex/atomic-crm:2.0.0`, built on the deployment host from the
  pinned `v2.0.0` source archive (commit
  `28463ce4781b6e6b4c588b989cd3af434c7308a4`; archive SHA-256
  `da29820e4ff7801d17f7adfbaf785dd9f0522ff639dad565608417141ebf7ffa`). The
  `imageDigest` in `catalog/D01-03.json`
  (`sha256:74a80e331566801501e639c9e67db2634142f6100cd4f68a11c2bfda0db17383`) is
  the locally built image id, not a registry digest.
- **Licence:** `MIT` (upstream `LICENSE.md`, copied into the image at
  `/app/LICENSE.atomic-crm`).
- **Copyright:** Copyright (c) 2024-present, Francois Zaninotto, Marmelab;
  contributors.
- **Source:** <https://github.com/marmelab/atomic-crm> ·
  <https://github.com/marmelab/atomic-crm/releases/tag/v2.0.0>
- **Build and runtime layers:** the builder stage uses `node:24-alpine`; the
  runtime stage uses `nginx:1.29-alpine` on Alpine 3.23 and adds `nodejs` 24.24.0,
  `postgresql-client` 18.7, nginx 1.29.8, musl 1.2.5, BusyBox 1.37.0
  (`GPL-2.0-only`) and OpenSSL 3.5.6, plus supporting Alpine packages. The image
  contains Atomic CRM's compiled SPA (with third-party npm code), its MIT
  `supabase/functions` sources, nginx configuration, local `deploy/` helpers and
  `/app/LICENSE.atomic-crm`.
- **Platform additions:** `upstream/D01-03/Dockerfile`, `docker-compose.yml` and
  `deploy/` are original `GPL-3.0-only` code. The Dockerfile compiles unmodified
  upstream source and patches only Vite's dev-server `open` setting to `false` for
  a headless build. The Supabase and Kong configuration is a trimmed adaptation of
  the official self-host layout.
- **Notice:** Retain `/app/LICENSE.atomic-crm` and the notices shipped in the
  bundled Alpine and npm components when redistributing. The sidecars in §3.2 have
  their own terms.

#### Mautic — `D02-01`

- **Image:** `mautic/mautic:7.2.4-apache@sha256:b163d05f9e87abff2696a948d23197699acaac0593a1a5cd9ca02ca872a2cb99`
- **Licence:** `GPL-3.0-only`. The image's `vendor/composer/installed.json`
  records `mautic/core-lib` 7.2.4 as `GPL-3.0` and two scaffolding packages as
  `GPL-2.0-or-later`. The image ships no top-level `LICENSE` file; see §6.
- **Copyright:** Mautic Contributors.
- **Source:** <https://github.com/mautic/mautic> ·
  <https://github.com/mautic/docker-mautic> ·
  <https://github.com/mautic/mautic/releases>
- **Bundled components:** PHP 8.3.38, Apache 2.4 and Debian 12 (bookworm) beneath
  the Mautic application and Composer dependencies.
- **Platform additions:** `upstream/D02-01/docker-compose.yml` is original
  `GPL-3.0-only` code; its inline `mautic-bootstrap` Compose config is mounted at
  runtime and is not baked into the image.
- **Notice:** Provide the Corresponding Source or a written offer, together with
  the GPL-3.0 text and copyright notices, when conveying the image (GPL-3.0 §6).

#### ERPNext and Frappe Framework — `D06-01`

- **ERPNext image:** `frappe/erpnext:v16.63.0@sha256:1260b1d256e8d5c4cfc0b48259092b231bf76fd31e08d1dfb93b99a961a795aa`
- **ERPNext licence:** `GPL-3.0-only`.
- **Copyright:** Frappe Technologies Pvt. Ltd. and contributors.
- **Source:** <https://github.com/frappe/erpnext> ·
  <https://github.com/frappe/frappe_docker> ·
  <https://github.com/frappe/erpnext/releases>
- **Frappe Framework (bundled):** version 16.65.0, `MIT`, Copyright (c) 2016-2021
  Frappe Technologies Pvt. Ltd.; source <https://github.com/frappe/frappe>. Its
  `LICENSE` and `License-Expression: MIT` metadata are present in the image.
- **Bundled components:** Python 3.14.11, nginx, Node.js 24, a MariaDB client
  library and Debian 13 (trixie) packages, including MPL-2.0 components such as
  `certifi`, `orjson` and `lightningcss`, and GPL/LGPL OS packages.
- **Definition licence:** `upstream/D06-01/docker-compose.yml` adapts the
  MIT-licensed `frappe/frappe_docker` layout. The upstream MIT notice is preserved
  at `upstream/D06-01/LICENSE.frappe_docker` and in §5.7. Seamnex's modifications
  and additions are `GPL-3.0-only`; this licence applies to the definition, not to
  ERPNext or Frappe.
- **Notice:** Reproduce ERPNext's `GPL-3.0-only` `LICENSE` and Frappe's MIT notice
  with any redistribution. The inline first-boot script is original `GPL-3.0-only`
  code and does not modify ERPNext.

#### Dolibarr — `D06-02`

- **Image:** `dolibarr/dolibarr:24.0.4@sha256:59b09a17550232765a92c4128dac21204c47d72fbf1a4dd4389d36ddef352fe4`
- **Licence:** `GPL-3.0-or-later` (catalog short form `GPL-3.0`), declared in
  upstream `COPYRIGHT` at tag `24.0.4`; `COPYING` carries the GPLv3 text. The
  deployed image carries no top-level `COPYING` or `COPYRIGHT` file in
  `/var/www/html`.
- **Copyright:** Dolibarr Foundation and contributors.
- **Source:** <https://github.com/Dolibarr/dolibarr> ·
  <https://github.com/Dolibarr/dolibarr-docker> ·
  <https://hub.docker.com/r/dolibarr/dolibarr>
- **Bundled components:** Debian 12 (bookworm), PHP 8.5.14, Apache 2.4.72,
  MariaDB client 10.11.19, PostgreSQL client 18.7 and Dolibarr's bundled PHP/JS
  libraries.
- **Platform additions:** none; `upstream/D06-02/docker-compose.yml` is original
  `GPL-3.0-only` code and the official image's `docker-run.sh` handles first-boot
  database and administrator setup from the declared `DOLI_*` variables.
- **Notice:** Include upstream `COPYRIGHT`/`COPYING`, the Debian
  `/usr/share/doc/*/copyright` notices and any bundled library notices when
  redistributing.

#### OrangeHRM — `D07-01`

- **Image:** `orangehrm/orangehrm:5.9.1@sha256:45a0f734673169ada3aba23463ed4213dddd9bd843bb45e0e9c1f7dc18e357b4`
- **Licence:** `GPL-3.0-or-later` (catalog short form `GPL-3.0`), read from
  `/var/www/html/LICENSE` and `src/composer.json` in the image.
- **Copyright:** OrangeHRM, Inc.
- **Source:** <https://github.com/orangehrm/orangehrm> ·
  <https://hub.docker.com/r/orangehrm/orangehrm> ·
  <https://sourceforge.net/projects/orangehrm/files/stable/5.9.1/>
- **Bundled components:** built on `php:8.5-apache-trixie` (PHP 8.5.13, Apache 2.4,
  Debian 13 trixie). The upstream `Dockerfile` also installs `libfreetype-dev`
  (`FTL` or `GPL-2.0-only`, dual), `libjpeg-dev` (`IJG`), `libpng-dev`
  (`libpng-2.0`), `libzip-dev` (`BSD-3-Clause`), `libldap-dev` (`OpenLDAP-2.8`),
  `libicu-dev` (`Unicode-3.0`) and `unzip` (`Info-ZIP`).
- **Platform additions:** none; `upstream/D07-01/docker-compose.yml` is original
  `GPL-3.0-only` code. The operator completes OrangeHRM's web installer on first
  access.
- **Notice:** Reproduce the product's `LICENSE`, the Debian package notices under
  `/usr/share/doc/*/copyright`, and package-specific notices when redistributing.

#### OpenProject — `D09-01`

- **Image:** `openproject/openproject:18.0.2@sha256:bcd112ad559909aada54c980a4a0803206fb8aff494d142fd269524186681188`
- **Licence:** `GPL-3.0-only` for the Community edition. Enterprise add-ons are
  separately licensed and are not enabled by this repository.
- **Copyright:** OpenProject GmbH.
- **Source:** <https://github.com/opf/openproject> ·
  <https://hub.docker.com/r/openproject/openproject> ·
  <https://github.com/opf/openproject/releases>
- **Bundled components:** a single-container stack under supervisord containing
  PostgreSQL 17 and 18 (selected by `PGVERSION`), pgvector, memcached
  (`BSD-3-Clause`), Caddy (`Apache-2.0`), hocuspocus/Node.js (`MIT`), Ruby on
  Rails/Puma (`MIT`), supervisord (`BSD-3-Clause`-style), Ruby gems, front-end
  packages, Go binaries and OS packages. The image also includes MPL-2.0
  components such as `@blocknote/*` and `web-ifc` as unmodified upstream
  components.
- **Platform additions:** `upstream/D09-01/docker-compose.yml` is original
  `GPL-3.0-only` code.
- **Notice:** Reproduce upstream's `LICENSE` and retain bundled package notices
  when redistributing.

#### Redash — `D11-02`

- **Image:** `redash/redash:26.9.0@sha256:fced015dbdb8bf171cbffe73e7841c9331c088b0fbf9542427cf4e72daa7f3c3`
- **Licence:** `BSD-2-Clause`, from upstream `LICENSE` at tag `v26.9.0`. The image
  copies the repository source to `/app`, so `/app/LICENSE` travels with it.
- **Copyright:** Copyright (c) 2013-2020, Arik Fraimovich; Redash contributors.
- **Source:** <https://github.com/getredash/redash> ·
  <https://hub.docker.com/r/redash/redash> ·
  <https://github.com/getredash/setup>
- **Bundled components:** Debian 12 (bookworm), Python 3.13 (`PSF-2.0`), and
  gunicorn, RQ, supervisord, PostgreSQL/MySQL/ODBC/Kerberos client libraries and
  Redash's Python query-runner packages installed from `uv.lock`.
- **Platform additions:** `upstream/D11-02/docker-compose.yml` is original
  `GPL-3.0-only` code that adapts the `getredash/setup` layout. It overrides only
  the `redash` service entrypoint to run `manage.py database create_tables` and
  `manage.py db upgrade` before the image's own entrypoint; scheduler and worker
  services use the image entrypoint unchanged.
- **Notice:** Retain `/app/LICENSE` and `/usr/share/doc/*/copyright` from the
  Debian base, together with bundled Python package notices, when redistributing.

### 3.2 Sidecars and supporting images

#### MariaDB — `D02-01`, `D06-01`, `D06-02`, `D07-01`

- **Image:** `mariadb:11.4.14@sha256:221c31c85c2243416cd7067326bc803694243bcf1d1edd3e655bee3e3124a476`
- **Licence:** `GPL-2.0-only` for the server and `LGPL-2.1-only` for the client
  libraries; Debian packages are also included.
- **Copyright:** MariaDB Foundation / MariaDB plc and contributors; contains code
  originally copyright MySQL AB and Monty Program Ab.
- **Source:** <https://github.com/MariaDB/server> ·
  <https://github.com/MariaDB/mariadb-docker> ·
  <https://hub.docker.com/_/mariadb>
- **Notice:** Redistribution requires the GPL-2.0 text and the Corresponding Source
  or a written offer. MariaDB runs as a separate container reached over TCP and is
  not linked into this repository's code.

#### Redis — `D06-01`, `D11-02`

- **Image:** `redis:7.4.12-alpine@sha256:7f7d30b7fdd09467bac58198a1f166dd69789d348d4fe859cccb20e0cf287fbe`
- **Licence:** `RSALv2` or `SSPL-1.0` (dual choice).
- **Copyright:** Redis Ltd. and contributors.
- **Source:** <https://github.com/redis/redis> · <https://hub.docker.com/_/redis>
- **Use:** Redis runs as a separate container for cache and queue duties in D06-01
  and D11-02 (persistence disabled in D11-02).
- **Notice:** Retain the licence text and copyright notice with redistribution and
  observe the service-offering restrictions in §4.3 and §5.6.

#### D01-03 sidecars — Supabase, PostgREST and Kong

All six images are pulled unmodified and pinned by tag and digest in
`upstream/D01-03/docker-compose.yml`. Optional Supabase self-host components
(Studio, Realtime, imgproxy, Supavisor, mailpit and analytics) are not included;
Kong Enterprise/Manager is not included.

| Component | Image | Licence | Copyright / source | Bundled layer |
| --- | --- | --- | --- | --- |
| Supabase PostgreSQL | `supabase/postgres:17.6.1.136@sha256:f371b5f3f2ac0a05703f33d6e6134515fb2498cab708fb948a0aeb7481467c00` | `PostgreSQL` plus extensions | PostgreSQL Global Development Group; Supabase and extension authors · <https://github.com/supabase/postgres> | Alpine 3.23 with 40 apk packages; derived from the official Postgres image and Supabase extensions |
| Supabase GoTrue (Auth) | `supabase/gotrue:v2.199.0@sha256:85c8323c05854ba911a8b2968c513e7e1b4cf7ebf75a30124ae923e7127cf01f` | `MIT` | Copyright (c) 2021-2025 Supabase · <https://github.com/supabase/auth> | Alpine 3.24 with 17 apk packages |
| PostgREST | `postgrest/postgrest:v14.18@sha256:c7cd7e265a85b05248abf53f4473fcec7e327c282d0bd0cf60f1551996d09fcf` | `MIT` | Copyright (c) 2014 Joe Nelson; Copyright (c) 2019 Steve Chavez · <https://github.com/PostgREST/postgrest> | Minimal image (no shell) |
| Supabase storage-api | `supabase/storage-api:v1.98.7@sha256:4d72e2a446855a8c5e9c91b5772b39a28e9f492ef032bb30f2bb9e9749efca6f` | `Apache-2.0` | Supabase and contributors · <https://github.com/supabase/storage> | Alpine 3.24 with 48 apk packages |
| Supabase edge-runtime | `supabase/edge-runtime:v1.79.2@sha256:24e7dcf98a5da18ee8bbb2f7ed9de8852bdc482a276d07a4a28312fc12b91deb` | `MIT` | Copyright (c) 2023 Supabase · <https://github.com/supabase/edge-runtime> | Debian 12 with 102 dpkg packages |
| Kong Gateway (OSS) | `kong/kong:3.9.5@sha256:4bbd3148c708da48a8495bc75d86b4863e62ca056b9f22d6ff52e982a2446da1` | `Apache-2.0` | Kong Inc. and contributors · <https://github.com/Kong/kong> | Ubuntu 24.04 with 103 dpkg packages; OCI licence label `Apache-2.0` |

**Notice:** Retain each image's licence and package notices, including the
PostgreSQL licence paragraphs in §5.2 and Apache-2.0 texts and notices for
storage-api and Kong. The Supabase PostgreSQL extensions and Kong's bundled
OpenResty/Lua rocks are not individually enumerated.

#### PostgreSQL — `D11-02`

- **Image:** `postgres:17.12-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325`
- **Licence:** `PostgreSQL` (text in §5.2), plus Alpine packages.
- **Copyright:** PostgreSQL Global Development Group; contains code originally
  copyright The Regents of the University of California.
- **Source:** <https://www.postgresql.org/> ·
  <https://github.com/docker-library/postgres>
- **Use:** separate `redash-db` container reached over TCP for Redash metadata,
  saved queries, dashboards and query results.
- **Notice:** Retain the PostgreSQL licence paragraphs and Alpine package notices
  with any redistribution.

### 3.3 Shared runtime and OS layers

- **PHP** (`PHP-3.01`), **Apache HTTP Server** (`Apache-2.0`), **nginx**
  (`BSD-2-Clause`), **Node.js** (`MIT`), **MySQL Community Server**
  (`GPL-2.0-only` with MySQL FOSS License Exception), **supervisor**
  (`BSD-3-Clause`-style), **Debian GNU/Linux** (mixed), **Ubuntu GNU/Linux**
  (mixed) and **Alpine Linux** (mixed; musl under `MIT`, BusyBox under
  `GPL-2.0-only`) are inherited layers inside the images above.
- Debian and Ubuntu ship per-package notices at
  `/usr/share/doc/<package>/copyright`. Alpine package licence metadata is in
  `/lib/apk/db/installed`, and Debian licence texts are also in
  `/usr/share/doc/*/copyright`. These notices travel with the images and must be
  retained on redistribution.
- Alpine's BusyBox is `GPL-2.0-only` and remains part of the sidecar userland; it
  is not mounted into another container or linked into this repository's code.
- MySQL inside `webkul/krayin:2.2.0` is a separate bundled program, not linked into
  the repository's original code.

## 4. Licence compatibility and obligations

### 4.1 Repository licence and GPL-2.0-only separation

This repository is `GPL-3.0-only`. Every component authored here — catalog records,
environment schemas, Compose definitions, inline bootstrap/proxy configuration,
D01-03 build helpers and documentation — uses that licence. `GPL-2.0-only` code may
not be combined with `GPL-3.0-only` code into a single work. The repository
therefore keeps `GPL-2.0-only` components at arm's length:

- **MariaDB** runs as a separate container reached over TCP; no client library is
  linked into platform or product code.
- **BusyBox** is part of an Alpine sidecar's userland and is never exported into
  another image.
- **MySQL** inside the Krayin image is a separate bundled program; the repository's
  runtime bootstrap and proxy configs do not link to or modify it.
- **Krayin's Composer dependencies** include `GPL-2.0-only` `mpdf/mpdf` and
  multi-licensed `nette/schema` and `nette/utils`, alongside other GPL/LGPL
  packages. These are separate upstream packages inside the official image; the
  repository's GPL-3.0-only helper configs do not import, extract or modify them.

### 4.2 GPL-3.0 products

Mautic, ERPNext, OrangeHRM, OpenProject and Dolibarr are conveyed as official
upstream images. Conveying any of these images — by `docker save`, appliance export or
copying an image store — triggers GPL-3.0 §6: the Corresponding Source, or a
written offer valid for three years, must accompany the object code. Modified
versions also require the change notices and source obligations under GPL-3.0 §5.
Running a product on an operator's own host without redistribution is not
conveying. Frappe Framework bundled with ERPNext is MIT, not GPL-3.0, and
OpenProject Enterprise add-ons are not enabled.

### 4.3 Redis licence terms

`RSALv2` and `SSPL-1.0` are non-OSI-approved and not GNU-compatible. Using Redis
unmodified as an internal cache and queue, without offering Redis itself as a
service, is within the grant. Do not offer the functionality of Redis to third
parties as a service or publish a modified version as such a service. Redis remains
a separate program in its own container and does not relicense this repository's
`GPL-3.0-only` code.

### 4.4 Notices that must travel with artefacts

- Do not strip `/usr/share/doc/*/copyright`, `LICENSE`, `COPYING` or `NOTICE`
  files from an image.
- Keep the `org.opencontainers.image.licenses` label accurate where present; do
  not strip upstream OCI labels. Inline Compose `configs` do not add an image-level
  licence statement.
- If a component's licence requires attribution in user-facing documentation and
  the deployment has such documentation, reproduce the notice there as well.
- Do not add terms that restrict use of the `GPL-3.0-only` original code or the
  separately licensed upstream components.

## 5. Required attribution and notice texts

Full licence texts for most components travel inside their images or upstream
repositories. This section states what must accompany redistribution and
reproduces the short notices that must travel with this repository's derived
Compose definition.

### 5.1 GPL family (`GPL-3.0-only`, `GPL-3.0-or-later`, `GPL-2.0-only`)

Required with any redistribution:

1. the complete licence text from the image or the upstream repository named in
   the component entry;
2. the component's copyright notices, unmodified;
3. for a modified version, a prominent statement of the change and its date
   (GPL-3.0 §5); and
4. for GPL-3.0 redistribution, the Corresponding Source or a written offer under
   GPL-3.0 §6.

A short "licensed under..." line does not substitute for items 1 and 2.

### 5.2 PostgreSQL Licence

Take the exact text, including the current year range, from
`/usr/share/doc/postgresql/copyright` in the image or from
<https://www.postgresql.org/about/licence/>. The licence terms are:

```text
PostgreSQL Database Management System
(formerly known as Postgres, then as Postgres95)

Portions Copyright (c) 1996-2026, The PostgreSQL Global Development Group
Portions Copyright (c) 1994, The Regents of the University of California

Permission to use, copy, modify, and distribute this software and its
documentation for any purpose, without fee, and without a written agreement
is hereby granted, provided that the above copyright notice and this paragraph
and the following two paragraphs appear in all copies.

IN NO EVENT SHALL THE UNIVERSITY OF CALIFORNIA BE LIABLE TO ANY PARTY FOR
DIRECT, INDIRECT, SPECIAL, INCIDENTAL, OR CONSEQUENTIAL DAMAGES, INCLUDING
LOST PROFITS, ARISING OUT OF THE USE OF THIS SOFTWARE AND ITS DOCUMENTATION,
EVEN IF THE UNIVERSITY OF CALIFORNIA HAS BEEN ADVISED OF THE POSSIBILITY OF
SUCH DAMAGE.

THE UNIVERSITY OF CALIFORNIA SPECIFICALLY DISCLAIMS ANY WARRANTIES,
INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS FOR A PARTICULAR PURPOSE. THE SOFTWARE PROVIDED HEREUNDER IS
ON AN "AS IS" BASIS, AND THE UNIVERSITY OF CALIFORNIA HAS NO OBLIGATIONS TO
PROVIDE MAINTENANCE, SUPPORT, UPDATES, ENHANCEMENTS, OR MODIFICATIONS.
```

### 5.3 PHP Licence 3.01

PHP-3.01 requires this credit line in documentation or other materials shipped
with a product that includes PHP:

```text
This product includes PHP software, freely available from
<http://www.php.net/software/>.
```

The licence also includes BSD-style conditions: retain the copyright notice and do
not use "PHP" as a product name without permission. Authoritative text:
<https://www.php.net/license/3_01.txt>.

### 5.4 Apache-2.0

For Apache HTTP Server, Caddy, Kong, storage-api and other Apache-2.0 components,
ship a copy of the Apache License 2.0, retain any upstream `NOTICE` file verbatim
and mark modified files. No fixed attribution string is required; the `NOTICE`
file must not be lost.

### 5.5 BSD, MIT, IJG, libpng, OpenLDAP, Unicode and Info-ZIP

For components under these licences, retain the copyright notice and permission
text in source and binary redistributions, and do not use the authors' names to
endorse a derived product. The authoritative text for each Debian or Alpine
package is the per-package notice inside the image (§3.3). For Krayin, retain the
files identified in §3.1. For Redash, retain `/app/LICENSE` and
`/usr/share/doc/*/copyright`.

### 5.6 `RSALv2` / `SSPL-1.0` (Redis 7.4.12)

Retain the licence text and copyright notice with any redistribution. Do not offer
the functionality of Redis to third parties as a service, and do not publish a
modified version as such a service. Internal use as ERPNext's and Redash's cache
and queue is within the grant. Licence text:
<https://redis.io/legal/licenses/>.

### 5.7 MIT — `frappe/frappe_docker` Compose definition (derived work)

`upstream/D06-01/docker-compose.yml` adapts the service layout of
<https://github.com/frappe/frappe_docker>. Copyright (c) 2017 Frappe Technologies
Pvt. Ltd. The upstream notice is preserved verbatim at
[`upstream/D06-01/LICENSE.frappe_docker`](upstream/D06-01/LICENSE.frappe_docker)
and reproduced here:

```text
MIT License

Copyright (c) 2017 Frappe Technologies Pvt. Ltd.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

This notice covers the Compose definition only. Seamnex's modifications and the
original code in this repository remain `GPL-3.0-only`; the MIT notice must remain
with the derived Compose file.

## 6. Verification notes for redistribution

- **Mautic (D02-01):** the official image ships no top-level `LICENSE` file. Its
  `vendor/composer/installed.json` records `mautic/core-lib` 7.2.4 as `GPL-3.0`
  and two scaffolding packages as `GPL-2.0-or-later`. Of 54 Composer packages
  without a `license` field, 53 are bundled Mautic extensions (12 plugins and 41
  themes) with no licence-like file in their image directories; the remaining
  entry is the uninstalled `gaufrette/aws-s3-adapter` metapackage. The catalog's
  `GPL-3.0-only` identifier rests on the core-lib declaration and should not be
  relied on as a complete licence basis for redistributing the image. Review the
  upstream and extension notices before redistribution.
- **Package sets:** Ruby gems, Python and Node packages, Composer dependencies and
  Debian/Alpine package sets inside the upstream images are not exhaustively
  enumerated in this document. Preserve the licence files and per-package notices
  shipped in each image; this document is not a complete package inventory.
- **Atomic CRM (D01-03):** the local image bundles npm dependencies compiled into
  the SPA and the Alpine `nginx`, `nodejs` and `postgresql-client` package sets.
  Atomic CRM's edge functions load additional Deno/JSR/npm modules from the network
  at first use (`jsr.io`, `esm.sh`, `deno.land` and npm); those modules are not
  frozen by this repository and can change independently. `node:24-alpine` and
  `nginx:1.29-alpine` are pinned by tag, not digest, in the Dockerfile, and Kong's
  bundled Lua rocks are not enumerated by dpkg.
- **Dolibarr (D06-02):** the image's `/var/www/html` has no top-level `COPYING` or
  `COPYRIGHT` file. The `GPL-3.0-or-later` identifier comes from upstream's
  `COPYRIGHT` and `COPYING` at tag `24.0.4`. The image contains 238 Debian 12
  packages plus bundled PHP/JS libraries that are not individually enumerated;
  include upstream `COPYRIGHT`/`COPYING` and package notices with redistribution.
- **Redash (D11-02):** the image carries upstream's `BSD-2-Clause LICENSE` at
  `/app/LICENSE`. Its Debian 12 package set, Python 3.13 runtime and Python
  query-runner/client packages installed by `uv` are not individually enumerated;
  retain `/app/LICENSE` and `/usr/share/doc/*/copyright` with redistribution.
