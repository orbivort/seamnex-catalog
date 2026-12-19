#!/bin/sh
# The web tier holds no secrets and mounts no secret volume. It only waits for
# the init container to finish migrations, the first administrator and the
# public runtime config before nginx starts answering the platform probe.
set -eu

while [ ! -f /run/seamnex-web/.ready ]; do
  sleep 1
done

exec /docker-entrypoint.sh nginx -g 'daemon off;'
