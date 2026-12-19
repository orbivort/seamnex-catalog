# Changelog

All notable changes to this repository are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and version numbers
follow the `MAJOR.MINOR.PATCH` form of [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
Release tags carry a `catalog-` prefix, and the major component is the release year, so tag
`catalog-2026.12.0` corresponds to version `2026.12.0`.

## [2026.12.0]

### Added

- Initial release of the Seamnex Catalog with eight pinned product entries, each comprising a
  `catalog/<id>.json` record, a `catalog/env/<id>.json` `env-schema/v1` declaration and a vendored
  deployment definition in `upstream/<id>/`:
  - `D01-02` — Krayin CRM 2.2.0 (MIT) on the official `webkul/krayin:2.2.0` image, with inline
    bootstrap and HTTPS-shim Compose configs, a workflow-triggered outbound webhook and no inbound
    REST API.
  - `D01-03` — Atomic CRM 2.0.0 (MIT) on the platform's local-build path
    (`seamnex/atomic-crm:2.0.0` built from the pinned upstream source), with pinned self-hosted
    Supabase, PostgREST and Kong sidecars and four authenticated REST read operations.
  - `D02-01` — Mautic 7.2.4 (GPL-3.0) on the official `mautic/mautic:7.2.4-apache` image with a
    MariaDB sidecar, first-boot installer and cron role; contact and segment operations, a typed
    create-contact write contract, webhook events and polling.
  - `D06-01` — ERPNext 16.63.0 (GPL-3.0) on `frappe/erpnext:v16.63.0` with MariaDB and Redis
    sidecars and native OIDC sign-in; to-do and sales-order operations, a typed create-to-do write
    contract, webhook events and polling.
  - `D06-02` — Dolibarr 24.0.4 (GPL-3.0) on the official `dolibarr/dolibarr:24.0.4` image with a
    MariaDB sidecar and nine authenticated REST read operations with polling.
  - `D07-01` — OrangeHRM 5.9.1 (GPL-3.0) on the official `orangehrm/orangehrm:5.9.1` image with a
    MariaDB sidecar, inline first-boot install and HTTPS-shim configs, employee and leave
    operations, a leave write operation and polling.
  - `D09-01` — OpenProject 18.0.2 (GPL-3.0) on the `openproject/openproject:18.0.2` all-in-one
    image with work-package, time-entry and project operations, a typed create-project write
    contract, webhook events and polling.
  - `D11-02` — Redash 26.9.0 (BSD-2-Clause) on the official `redash/redash:26.9.0` image with
    pinned PostgreSQL and Redis sidecars, scheduler and worker roles, seven authenticated REST read
    operations, webhook alerts and polling.
