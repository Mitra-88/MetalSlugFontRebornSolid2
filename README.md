# MetalSlugFontRebornSolid2

Metal Slug text to PNG. Type text, pick a font, color, and scale, then download a PNG. Runs entirely in the browser.

Live site: https://metalslugfontrebornsolid2.mitradev.workers.dev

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

Cloudflare Worker with static assets. Connect the repo in Workers Builds, set the build command to `bun run typecheck && bun run test && bun run build`, then `bunx wrangler deploy`. `package.json` pins `bun@1.4.5` via `packageManager`; Workers Builds defaults to Bun 1.4.4, so keep `BUN_VERSION=1.4.5` if the project overrides it. Config lives in `wrangler.jsonc` and `public/_headers`.

## Checks

```
bun run typecheck
bun run test
```

Run `typecheck`, `test`, and `build` before committing.

## Privacy

Everything runs in your browser. There are no accounts, cookies, analytics, tracking pixels, ads, or third-party scripts. Your text never leaves your device, and network requests are limited to loading this site's own static files from the same origin. Preferences are stored only in your browser's localStorage: `msfb-theme`, `msfb-palette`, `msfb-settings`, and `msfb-perf`. See the Privacy section on the live License page for details.

## License

GNU General Public License v3.0. See [LICENSE](LICENSE).
