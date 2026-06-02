# TerriaMap on Netlify

TerriaMap does **not** use a database. It is a static map app (`wwwroot`) plus small server routes for CORS proxying and config (`/proxy`, `/serverconfig`). Catalog layers call external WMS/ArcGIS/GeoJSON services through the proxy.

## One-time setup

1. Push this repo to GitHub (or GitLab/Bitbucket Netlify supports).
2. In [Netlify](https://app.netlify.com/): **Add new site** → **Import an existing project** → select the repo.
3. Build settings (auto-detected from `netlify.toml`):
   - **Build command:** `bash deploy/netlify/build.sh`
   - **Publish directory:** `wwwroot`
   - **Functions directory:** `netlify/functions`
4. Set **Node 22** if not picked up from `netlify.toml`.
5. Deploy. Every push to the default branch auto-deploys.

## Custom domain

Netlify → **Domain management** → add e.g. `terriamaps.venture88.com` and set DNS per Netlify instructions.

## Optional environment variables

| Variable | Purpose |
|----------|---------|
| `TERRIAJS_PATH` | Path to a custom TerriaJS checkout (default: sibling `../terriajs`, else cloned at build) |
| `TRANSPORT_NSW_API_KEY` | Not wired by default; update GTFS headers in `wwwroot/init/simple.json` or extend `build.sh` |

## CLI deploy (manual)

```bash
cd /path/to/TerriaMap
npx netlify-cli login
npx netlify-cli init    # link site
npx netlify-cli deploy --build --prod
```

## vs Cloudflare

Same architecture: static assets + proxy allowlist. Fix catalog asset paths via `wwwroot/.assetsignore` (include demo CSV/GeoJSON, exclude only huge files).