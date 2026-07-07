# GPX/FIT → 3D Print

Turn a cycling ride's GPX or FIT file into a printable 3D elevation model, with a live web preview. Runs entirely client-side — no backend, no upload, your ride data never leaves the browser.

- Upload a `.gpx` or `.fit` file
- View the route as a 3D terrain ribbon in 3D or top-down 2D
- Color by gradient (steepness) or by elevation, with 1-4 user-picked colors banded at sharp height cuts (print-friendly for multi-color/AMS printers)
- Optional map base layer (Street/Satellite/Terrain) draped under the model, with adjustable resolution
- See time, distance, total climbing, max gradient, and normalized power
- Adjust ribbon width, height exaggeration, model size, and printer bed size (with common presets)
- Export a binary STL sized to fit your print bed
- Export a printable map (PNG) with the route and ride stats for a paper companion to the print

## Development

```
npm install
npm run dev
```

## Build

```
npm run build
```

## Deploy (Cloudflare Workers)

This repo includes `wrangler.jsonc`, configured to serve the built `dist/` folder as static assets under the Workers name `gpx-to-3d`.

```
npm run build
npx wrangler deploy
```

If deploying via Cloudflare's dashboard CI (connected to this GitHub repo):
- **Build command**: `npm run build`
- **Deploy command**: `npx wrangler deploy`
- Cloudflare auto-injects a scoped API token for `wrangler deploy` in this context, so no manual token setup is needed.

Note: `wrangler pages deploy` is a different product (classic Cloudflare Pages) and requires a separately-scoped API token with Pages edit permission — use `wrangler deploy` instead, which matches this project's Workers-based static-assets setup.
