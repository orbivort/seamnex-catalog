# Seamnex Catalog

Curated catalog of self-hostable open-source business applications that the Seamnex platform deploys for small and mid-sized teams. Each entry pins one product to a reviewed upstream release and declares what is needed to deploy it reproducibly: image reference and digest, licence, resource shape, persistent volumes, integration contract and typed environment schema.

This repository contains **catalog data and deployment definitions, not the platform runtime**. The control plane, edge proxy, identity provider and host runtime live in the [Seamnex platform repository](https://github.com/orbivort/seamnex). The per-entry Compose files are driven by the platform and publish no host port.

## Repository layout

| Path | Contents |
| --- | --- |
| `catalog/<id>.json` | One product record: version, image reference and digest, licence, stack, resources, volumes and integration contract. |
| `catalog/env/<id>.json` | The `env-schema/v1` declaration for that record: every variable the deployment reads, with type, constraint, default and override ceiling. |
| `upstream/<id>/` | Deployment source: `docker-compose.yml` (including inline first-boot Compose configs), `SOURCE_REVISION` and `README.md`. D01-03 adds its `Dockerfile` and `deploy/` runtime files; D06-01 also keeps the upstream MIT notice. |
| `LICENSE` | GNU GPL v3 text; the original work in this repository is licensed under GPL-3.0-only. |
| `THIRD-PARTY-NOTICES.md` | Inventory of every third-party component, its SPDX licence, evidence status and open verification gaps. |
| `CHANGELOG.md` | Notable changes, in Keep a Changelog format. |

## Available products

| Entry | Product | Domain | Stack | Image | Licence | Identity | Port | Resources |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `D01-02` | Krayin CRM 2.2.0 | CRM & Sales Pipeline | PHP / MySQL | `webkul/krayin:2.2.0` | MIT | Forward-auth gate, product login | 80 | 2 vCPU / 3 GiB |
| `D01-03` | Atomic CRM 2.0.0 | CRM & Sales Pipeline | React / Supabase (PostgreSQL) | `seamnex/atomic-crm:2.0.0` (locally built) | MIT | Forward-auth gate, product login | 80 | 4 vCPU / 6 GiB |
| `D02-01` | Mautic 7.2.4 | Marketing & Lead Generation | PHP / MySQL | `mautic/mautic:7.2.4-apache` | GPL-3.0 | Forward-auth gate, product login | 80 | 2 vCPU / 2 GiB |
| `D06-01` | ERPNext 16.63.0 | ERP & Business Operations | Python / MariaDB | `frappe/erpnext:v16.63.0` | GPL-3.0 | Native OIDC (Frappe Social Login Key) | 8080 | 4 vCPU / 8 GiB |
| `D06-02` | Dolibarr 24.0.4 | ERP & Business Operations | PHP / MySQL | `dolibarr/dolibarr:24.0.4` | GPL-3.0 | Forward-auth gate, product login | 80 | 2 vCPU / 3 GiB |
| `D07-01` | OrangeHRM 5.9.1 | HR & People Operations | PHP / MySQL | `orangehrm/orangehrm:5.9.1` | GPL-3.0 | Forward-auth gate, product login | 80 | 2 vCPU / 3 GiB |
| `D09-01` | OpenProject 18.0.2 | Project & Work Management | Ruby / PostgreSQL | `openproject/openproject:18.0.2` | GPL-3.0 | Forward-auth gate, product login | 80 | 4 vCPU / 4 GiB |
| `D11-02` | Redash 26.9.0 | Data, Reporting & BI | Python / PostgreSQL / Redis | `redash/redash:26.9.0` | BSD-2-Clause | Forward-auth gate, product login | 5000 | 2 vCPU / 4 GiB |

The licence column mirrors `licenseId` in each catalog record; "Forward-auth gate, product login" is the `fa_gate` guarantee class. The port column is the container port the platform routes to (`httpPort`); a managed deployment publishes no host port. Full SPDX expressions, transitive components and evidence status are in `THIRD-PARTY-NOTICES.md`.

Seven entries pull official images from Docker Hub pinned by tag and digest, with vendored Compose definitions adding only the required configuration and bootstrap helpers. `D01-03` is the exception: it builds `seamnex/atomic-crm:2.0.0` locally on the deployment host from the pinned Atomic CRM v2.0.0 source tarball using official `node:24-alpine` and `nginx:1.29-alpine`, with Supabase, Kong and sidecar images pinned by tag and digest in its Compose file and `Dockerfile`. Its catalog `imageDigest` is the local build image id kept as reference data, not a registry digest. See `upstream/D01-03/` for the build and deployment files.

## Licence

The original work in this repository — catalog records, environment schemas, Compose definitions, inline bootstrap configs, the D01-03 Dockerfile/deploy helpers and documentation — is licensed under **GPL-3.0-only**; the full text is in `LICENSE`. The D06-01 Compose definition adapts the MIT-licensed `frappe_docker` layout; its notice is preserved in `upstream/D06-01/LICENSE.frappe_docker`.

Products and container images referenced by the catalog remain under their own licences. Before redistributing an image (`docker save`, an appliance export or a copied image store), read `THIRD-PARTY-NOTICES.md`: the GPL products bring source-offer duties. Frappe Framework inside the ERPNext image is MIT. A stock deployment does not relicense these products, the Redis sidecar or this repository's original code.

## Pinning notes

- `D02-01`, `D06-02`, `D07-01` and `D11-02` pin the OCI index digest of their official image; `D01-02` pins the digest of its single-manifest image.
- `D01-03.imageDigest` is a local build image id, not a registry digest; the platform builds and pins that image locally.
- `D06-01.sharedWith` names `D05-01`, which has no record in this repository.
