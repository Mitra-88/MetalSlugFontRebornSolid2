# MetalSlugFontRebornSolid2

Metal Slug text to PNG in the browser. Choose a sprite font, color, and scale from 1x to 4x, then download the PNG.

Live: https://metalslugfontrebornsolid2.mitradev.workers.dev

Desktop: [MetalSlugFontRebornDesktop](https://github.com/Mitra-88/MetalSlugFontRebornDesktop)

Solid 2, TypeScript 7, Vite 8, Tailwind CSS 4, and Material 3.

## Development

Bun 1.4.5+.

```
bun install
bun run dev
```

Open http://localhost:5173.

Run `bun run typecheck`, `bun run test`, and `bun run build` before committing. CI also runs `build:static` and `bunx wrangler deploy --dry-run`.

## Deploy

Cloudflare Worker with static assets. `bunx wrangler login` once, then `bunx wrangler deploy`. Workers Builds build command: `bun run typecheck && bun run test && bun run build`.

`bun run build` writes portable relative-path files to `dist/` and checks the CSP hashes. `bun run build:static` adds verified `.zst` and `.gz` files for static hosts; Cloudflare compresses at the edge. Config lives in `wrangler.jsonc`, `src/worker.ts`, and `public/_headers`.

## Privacy and license

Text stays in your browser; nothing is uploaded. No accounts, cookies, analytics, or ads. Preferences live in localStorage. [Privacy details](https://metalslugfontrebornsolid2.mitradev.workers.dev/license#privacy)

GPL-3.0-only. See [LICENSE](LICENSE). Metal Slug assets belong to SNK; this is an unaffiliated fan project.
