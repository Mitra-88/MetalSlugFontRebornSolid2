# MetalSlugFontRebornSolid2

Metal Slug text to PNG. Type text, pick a font, color, and scale, then download a PNG. Runs entirely in the browser.

Live site: https://metalslugfontrebornsolid2.mitra88dev.workers.dev

Desktop shell: [MetalSlugFontRebornDesktop](https://github.com/Mitra-88/MetalSlugFontRebornDesktop)

Built with Solid 2, TypeScript, Vite 8, Tailwind CSS 4, and Material 3.

## Development

Requires Bun 1.4.5 or newer.

```
bun install
bun run dev
```

Runs on http://localhost:5173.

## Build

```
bun run build
bun run preview
```

`dist/` uses relative paths and works on any static host. For precompressed `.zst` and `.gz` files on hosts like nginx or Caddy, run `bun run build:static`. Not needed on Cloudflare, which compresses at the edge.

## Deploy

Cloudflare Worker with static assets. Connect the repo in Workers Builds, run `bun run build`, then `bunx wrangler deploy`, and set `BUN_VERSION=1.4.5`. Config lives in `wrangler.jsonc` and `public/_headers`.

## Checks

```
bun run typecheck
bun run test
```

Run `typecheck`, `test`, and `build` before committing.

## License

GNU General Public License v3.0. See [LICENSE](LICENSE).
