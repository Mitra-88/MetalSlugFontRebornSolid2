# AGENTS.md

## What this is

A client-side tool that renders text as PNGs from per-character Metal Slug sprite PNGs. Five font variants, a color, a scale, a canvas preview with a sampling profiler, an examples gallery, and a character support table.

Stack: Solid 2.0 RC, TypeScript, Vite 8 MPA with four HTML entries, Tailwind CSS 4 with a hand-rolled Material 3 system. No client router, no SSR, and no application server; the Cloudflare Worker entry (`src/worker.ts`) only redirects HTTP, rewrites clean routes, and serves static assets. `bun run build` emits static files with relative paths for any host or the sibling Neutralino desktop repo.

## Commands

- Bun 1.4.5. `bun install` once. `bun.lock` is committed. `node_modules/` is required but disposable: `bun install --frozen-lockfile` restores it.
- `bun run dev` on port 5173, `bun run build`, `bun run build:static`, `bun run compress`, `bun run preview`, `bun run typecheck`, `bun run test`, `bun outdated`, `bunx wrangler deploy --dry-run`.
- `bun run build:static` is `build` plus `bun run compress`, which writes lossless `.zst` (level 19) and `.gz` (level 9) siblings for compressible files in `dist/` (`.css`, `.html`, `.js`, `.json`, `.map`, `.svg`, `.txt`, `.webmanifest`, `.xml`) when both outputs are smaller. It removes stale `.zst`/`.gz` files, skips already-compressed formats like `.woff2` and `.png` so fonts and sprites are never rewritten, and verifies each output by decompressing it and comparing bytes. Use it for file-serving hosts like nginx or Caddy; the Cloudflare deploy build uses `bun run build` because Cloudflare compresses at the edge.
- `bun run test` runs six assert-based self-checks with no test framework: `layout`, `perf`, `sprites`, `palette`, `behavior`, `security`. Run one with `bun tests/sprites.test.ts`. Never use `bun test`.
- Gate is `typecheck` plus `test` plus `build`. Run in that order before committing. CI runs a frozen install on Bun 1.4.5, the same gate with `build:static` in place of `build`, then `bunx wrangler deploy --dry-run`.
- TypeScript 7 is the compiler behind `tsc`. `@types/node` stays because `vite.config.ts`, the tests, and `scripts/` use `node:` builtins. `tsconfig.json` is strict and covers `src`, `tests`, `vite.config.ts`, and `scripts`.

## How to test

```bash
bun run typecheck
bun run test
bun tests/layout.test.ts
bun run build
```

For a phone on the same Wi-Fi: `bun run preview --host [IP_ADDRESS] --port 5174`, then open `http://[IP_ADDRESS]:5174/`. In automation, set `.value` on the textarea and dispatch an `input` event, then wait past the 50ms debounce. Do not use simulated typing or `fill("")`.

## Coding rules

- Smallest clean solution. No speculative abstraction, options, wrappers, factories, or future-proofing.
- No comments in code. Rationale, invariants, and gotchas live here. No JSDoc.
- No em dashes in code, docs, or config. Use commas, colons, or plain hyphens.
- Refactor only for readability, duplication, or a necessary fix.
- Touch only what the task needs. Match the surrounding style. Clean up only dead code your change created.

## Rendering pipeline

`src/lib/fonts.ts` owns `FONT_SUPPORT`, `SPECIAL_CHARACTERS`, and `UNUSED_SYMBOLS`. `getCharPath` is the only gatekeeper and returns null for unsupported characters, so a font can never borrow another font's sprite. Path and support lookups use lazy per-font/color caches. Font 5 is orange-only, uppercase-only, and limited to digits 1 to 9 and symbols `!` and `?`. The generator uppercases input for Font 5, keeps case for the others, and NFC-normalizes all input. Unsupported characters are skipped and reported. If no supported characters remain, rendering returns `empty`; the other error kinds are `failed` (sprite load), `too-large` (above 16384px), and `canvas` (no 2D context).

`src/lib/render.ts` caches decoded sprites and dedupes pending loads. It loads lazy with an 8s timeout and one retry after 50ms, then marks the path failed until `resetFailures()`. `preloadIdle` warms the current font and color in batches of 10, awaits each batch before scheduling the next idle step, skips cached, failed, and pending paths, and lets a newer target cancel the older chain. `getMissingPaths` accepts precomputed `usedPaths` from the generator and filters out cached and failed paths; pending loads are not filtered. `getLayout` memoizes by `font|color|text` with a cap of 48 and only caches when every sprite exists. `drawLayout` draws bottom-aligned glyphs with smoothing off. Layout constants live in `fonts.ts`: 25px space advance, 50px empty line, 15px between lines. Output above 8192px warns, above 16384px is refused.

`src/lib/perf.ts` keeps one sample per render in a 100-slot ring. Phases are load, layout, and draw; load is present only when sprites loaded, and draw is computed as the remaining time. Failed renders cancel so errors do not pollute stats. The preview shows chips for the last sample, and on desktop a Timing details panel with bars for the last five runs and a table of the last five runs plus a p95 row. The run count and p95 cover the full ring, not just the five displayed rows. Timing details are hidden on mobile and tablet, and the open or closed choice persists in `localStorage` under `msfb-perf`.

Download uses `canvas.toBlob` with a synthetic anchor click. Every async path is guarded by `genId`, bumped on any input. Font, color, and scale changes go through `revalidate` only. Status is one signal: `idle`, `loading`, `success`, or `error`. The canvas is always mounted and overlays are siblings. Never wrap it in `<Show>`, that desynced the ref in the past. Error states clear warning, image metadata, sample, skipped characters, rendered text, download error, and error kind so stale values do not survive. Only `failed` render errors get a retry button; the License page retries its license text fetch separately.

## Solid 2.0 RC

DOM APIs come from `@solidjs/web`. JSX types come via `jsxImportSource`. `onMount` is `onSettled`. `classList` is gone, use the object and array `class` forms. `createEffect` is two-arg only: compute tracks, apply is untracked and may return cleanup. Setters do not update reads until the microtask flush, so read-after-write needs a local or `flush()`. Before non-trivial Solid work, read `node_modules/solid-js/CHEATSHEET.md`. That file is the authoritative reference.

## Material 3

`src/index.css` defines color roles as `--m3-*` variables exposed to Tailwind via `@theme inline`. There are six seed palettes, amber default plus verdant, azure, violet, rose, and teal, each in light and dark. Error tokens are shared. Keep the selector order: palette plus dark outranks plain dark, palette light beats `:root`.

Theme and palette persist as `msfb-theme` and `msfb-palette`. Each HTML head has an inline boot style and an inline boot script that sets `data-theme` and `data-palette` before paint and updates the theme-color meta. Adding a palette means updating the boot script's palette list and tints map in all four HTML files, `PALETTES`, and `SCHEME_TINTS` in `Page.tsx` together, plus the CSP hashes. Display, headline, and title-L type use fluid `clamp()` sizes; other text steps are fixed. Touch targets grow to 48px on coarse pointers. `Page.tsx` adds a bottom navigation bar under `sm` with safe-area padding and a current-page pill. Viewport uses `viewport-fit=cover`.

All fonts are self-hosted in `src/fonts/` with `font-display: swap`. Do not reintroduce third-party font links or preconnects. Use M3/Tailwind tokens for theme colors instead of hardcoded hexes. The only literal hexes in `Page.tsx` are sprite swatches (`COLOR_HEX`), palette dots (`PALETTES`), and `SCHEME_TINTS`, which mirrors the theme-color map in the HTML boot scripts.

## Edit rules

- Entries stay in `src/`, pages in `src/pages/`. Never let an entry and a page share a name. On case-insensitive filesystems `examples.tsx` and `Examples.tsx` collide.
- Asset URLs stay relative, `./assets/...`. That lets one build work at a domain root and under a subpath.
- A literal `src` on `<img>` in JSX becomes an asset import. That path must resolve inside `src/`. A file in `public/` is written as `/assets/...`.
- `index.html` carries the only Google Search Console verification meta tag; keep it in `<head>`. It loads no external resource.
- `Supported.tsx` derives its table from `FONT_SUPPORT` and its unsupported list from `UNUSED_SYMBOLS`. The `FONTS` array and `NO_SPRITES` sentence are hardcoded; update both when font support changes.
- Sprites live in `public/assets/fonts/font-<n>/ms-<color>/` with `letters/lower-case/<char>.png`, `letters/upper-case/<char>.png`, `numbers/<n>.png`, and `symbols/<Name>.png`. Colors vary per font. `tests/sprites.test.ts` checks every font in `FONT_SUPPORT` against the sprite files in both directions, including unused lists; it does not flag an extra `font-<n>` directory that is absent from `FONT_SUPPORT`. Run it after any asset change. Accented and Roman-numeral sprites ship but are unused, matching the Python app. They stay in `UNUSED_SYMBOLS` and are never drawn.
- Adding or renaming a perf phase means updating `perf.ts`, the Timing details table and bars, and `tests/perf.test.ts` together.
- Icons are 13 inline SVG exports in `src/lib/icons.tsx` built with `makeIcon(paths)` and `MuiIcon` (24x24 viewBox, `fill="currentColor"`, `aria-hidden="true"`, styled by `.icon-svg`). Add an icon by exporting another `makeIcon` path list. No icon font or icon package is used.
- Deploy is a Cloudflare Worker with static assets. `wrangler.jsonc` points `main` at `src/worker.ts` and assets at `dist`, with `run_worker_first: true`, `html_handling: "none"`, `not_found_handling: "none"`, preview URLs off, and observability off. `public/_headers` sets caching and security headers. Workers Builds reads `packageManager` (`bun@1.4.5`) from `package.json`; its default Bun image is 1.4.4, and `BUN_VERSION` is an optional override. Answer Cloudflare questions from the Cloudflare docs.
- `.tmp/`, `dist/`, and `.wrangler/` are disposable and gitignored. Remove with `Remove-Item -Recurse -Force .tmp,dist,.wrangler` and rebuild. Do not keep local venvs or font subset artifacts in the repo.

## Security and delivery

`src/worker.ts` is the Worker entry. Non-loopback `http:` requests get a 301 to `https:` with the port and any username/password stripped; loopback hosts (`localhost`, `*.localhost`, `[::1]`, `127.0.0.0/8`) stay on HTTP so `wrangler dev` works without TLS. For GET/HEAD, `/`, `/examples`, `/supported`, and `/license` rewrite to the matching `.html` file with method, headers, and query preserved; everything else goes to `env.ASSETS.fetch`. `wrangler.jsonc` sets `assets.binding` to `ASSETS`, `run_worker_first` to `true`, and `html_handling` and `not_found_handling` to `none`, so every request reaches the Worker. On Workers Free, every Worker-first request counts toward the daily limit and returns 429 past it; a custom domain with Always Use HTTPS only avoids counting the HTTP redirects, because HTTPS asset requests still invoke the Worker. `_headers` applies only to static-asset responses, so the 301 redirects do not carry the security headers.

`public/_headers` carries the CSP, Permissions-Policy, COOP, CORP, HSTS, Referrer-Policy, X-Frame-Options, `X-Content-Type-Options: nosniff`, and cache rules. The CSP allows each page's one inline boot script and one inline boot style by SHA-256 hash. `scripts/verify-dist.ts`, run by `bun run build`, recomputes both hashes into `dist/_headers`, requires four pages with one inline script and one inline style each, and rejects third-party `<script>` and `<link>` URLs plus static inline `style=` attributes in built JS. When the inline HTML changes, update the source hashes in `public/_headers` to match and run `bun tests/security.test.ts`; `bun run build` refreshes `dist/_headers`.

## Gotchas

- The textarea is uncontrolled on purpose and has IME guards. Do not bind `value`.
- A sprite load failure is recoverable. Do not turn it into a dead end. Only `failed` render errors offer retry; the License page retries its license text fetch separately.
- The floating field label needs an opaque background or the border shows through.
- `src/css.d.ts` exists because TypeScript rejects undeclared side-effect imports. Extend it for any new non-TS import.
- Text input has no length cap. The 16384px limit is enough until abusive giant input becomes real.

## Reference

Dependency APIs: read the package in `node_modules`. Offline mirrors for TypeScript, Solid, Vite, and runner images are listed in the global `AGENTS.md`.
