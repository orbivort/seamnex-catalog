import { readFileSync, writeFileSync } from 'node:fs';

/**
 * Build-time patch for the pinned Atomic CRM source.
 *
 * Atomic CRM registers a PWA service worker whose Workbox NavigationRoute falls back to the cached
 * `index.html` for every navigation under `/`. The platform launch bootstrap lives on that same
 * origin at `/__seamnex/session`; after the first launch the installed worker intercepts it, serves
 * the app shell at that path, and the shell's relative `./` asset URLs resolve under `/__seamnex/`
 * and fail. Excluding `/__seamnex/` from the navigation fallback keeps the launch hop on the network
 * so the relay response can plant the product session and redirect to `/`.
 */
const file = 'vite.config.ts';
const source = readFileSync(file, 'utf8');
const anchor = '      workbox: {\n';
if (!source.includes(anchor)) {
  console.error('patch-vite: workbox block not found; upstream vite.config.ts changed');
  process.exit(1);
}
if (!source.includes('navigateFallbackDenylist')) {
  const entry = '        navigateFallbackDenylist: [/^\\/__seamnex\\//],\n';
  writeFileSync(file, source.replace(anchor, `${anchor}${entry}`));
  console.log('patch-vite: excluded /__seamnex/ from the PWA navigation fallback');
} else {
  console.log('patch-vite: navigateFallbackDenylist already present');
}
