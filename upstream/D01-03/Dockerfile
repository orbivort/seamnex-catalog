# syntax=docker/dockerfile:1
#
# D01-03 Atomic CRM — locally built application image.
# Atomic CRM publishes no container image (and no production Dockerfile); this
# Dockerfile builds the v2.0.0 SPA from the pinned release tarball and serves it
# with the reviewed same-origin proxy for the official Supabase self-host stack.

# Base images are literal and version-pinned so the platform's Dockerfile policy can check them.
# Changing either requires updating this file (and re-pinning the resulting local image id).
FROM node:24-alpine AS builder
ARG ATOMIC_CRM_TARBALL_URL=https://github.com/marmelab/atomic-crm/archive/refs/tags/v2.0.0.tar.gz
ARG NPM_REGISTRY=https://registry.npmjs.org

WORKDIR /build
RUN wget -q -O /tmp/atomic-crm.tar.gz "${ATOMIC_CRM_TARBALL_URL}" \
    && echo "da29820e4ff7801d17f7adfbaf785dd9f0522ff639dad565608417141ebf7ffa  /tmp/atomic-crm.tar.gz" | sha256sum -c - \
    && tar -xzf /tmp/atomic-crm.tar.gz --strip-components=1 \
    && rm -f /tmp/atomic-crm.tar.gz

# `prepare` is Husky (a git hook); the tarball is not a git checkout.
# rollup-plugin-visualizer otherwise opens ./dist/stats.html with the host
# browser on every non-CI build. A container build has no browser, and on WSL
# hosts its auto-open tries to launch Windows PowerShell inside the container.
# Disable only that reporter's open step; emitted application code is untouched.
#
# `NPM_REGISTRY` is a build-host fact forwarded by the platform's `build` stage
# (ADR-BE-40); passing it as `--registry` on the install moves every fetch
# without writing a mirror URL into the layer. Empty/upstream keeps npmjs.
# The PWA service worker's navigation fallback must not intercept the platform's
# launch bootstrap (`/__seamnex/session`): once installed, it serves the cached
# app shell at that path and the shell's relative asset URLs resolve under
# `/__seamnex/`. Excluding the path from Workbox keeps the launch hop on the
# network, where the relay response plants the session and redirects to `/`.
COPY deploy/patch-vite.mjs /build/patch-vite.mjs
RUN set -eu; \
    registry=; \
    if [ -n "$NPM_REGISTRY" ]; then registry="--registry=$NPM_REGISTRY"; fi; \
    sed -i 's/open: process.env.NODE_ENV !== "CI",/open: false,/' vite.config.ts && \
    grep -q 'open: false,' vite.config.ts && \
    node /build/patch-vite.mjs && \
    npm ci --ignore-scripts --no-audit --no-fund $registry && \
    npm run build

FROM nginx:1.29-alpine AS runtime

# Node runs the first-boot initializer; psql applies the pinned Supabase
# migrations and creates the first administrator through GoTrue's admin API.
# The platform forwards APK_MIRROR as a build argument because a build host
# whose egress blocks dl-cdn.alpinelinux.org stalls inside the TLS handshake;
# the rewrite is scoped to this RUN and restored before the layer commits.
ARG APK_MIRROR=
RUN set -eu; \
    if [ -n "$APK_MIRROR" ]; then \
      cp /etc/apk/repositories /tmp/alpine-repositories; \
      branch="v$(cut -d. -f1,2 /etc/alpine-release)"; \
      mirror="${APK_MIRROR%/}"; \
      printf '%s/%s/main\n%s/%s/community\n' "$mirror" "$branch" "$mirror" "$branch" > /etc/apk/repositories; \
    fi; \
    attempt=1; \
    while ! apk add --no-cache nodejs postgresql-client; do \
      if [ "$attempt" -ge 3 ] && [ -f /tmp/alpine-repositories ]; then \
        echo "apk add failed $attempt times against $APK_MIRROR; trying the repositories the base image ships" >&2; \
        mv /tmp/alpine-repositories /etc/apk/repositories; \
        apk add --no-cache nodejs postgresql-client; \
        break; \
      fi; \
      if [ "$attempt" -ge 3 ]; then echo "apk add failed after $attempt attempt(s)" >&2; exit 1; fi; \
      attempt=$((attempt + 1)); \
      echo "apk add failed, retrying (attempt $attempt/3)" >&2; \
      sleep 5; \
    done; \
    if [ -f /tmp/alpine-repositories ]; then mv /tmp/alpine-repositories /etc/apk/repositories; fi; \
    rm -rf /usr/share/nginx/html/*

WORKDIR /app

COPY --from=builder /build/dist /usr/share/nginx/html
COPY --from=builder /build/LICENSE.md /app/LICENSE.atomic-crm
COPY --from=builder /build/supabase/migrations /app/migrations
COPY --from=builder /build/supabase/functions /app/functions
# The upstream functions folder carries a development .env (placeholder
# Postmark settings). Runtime configuration comes from the instance; never
# copy a dotenv into the deployed function tree.
RUN rm -f /app/functions/.env

COPY deploy/functions-main /app/functions-main
COPY deploy/kong.yml /app/supabase/kong.yml
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/init.mjs /app/deploy/init.mjs
COPY deploy/entrypoint.sh /usr/local/bin/seamnex-entrypoint.sh
COPY deploy/web-entrypoint.sh /usr/local/bin/seamnex-web-entrypoint.sh
RUN chmod 0755 /app/deploy/init.mjs /usr/local/bin/seamnex-entrypoint.sh /usr/local/bin/seamnex-web-entrypoint.sh \
    && mkdir -p /run/seamnex-web

EXPOSE 80
