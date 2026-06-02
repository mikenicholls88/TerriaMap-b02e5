# Deploy TerriaMap (one step)

No database. Every host needs:

1. **TerriaJS** at build time (`./terriajs` submodule, symlink, or `deploy/bootstrap.sh` clones it)
2. **Production build** → `wwwroot/`
3. **Proxy + serverconfig** so catalog layers can reach external map services

---

## Netlify

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/TerriaJS/TerriaMap)

| Setting | Value |
|---------|--------|
| Build command | `bash deploy/bootstrap.sh` (from `netlify.toml`) |
| Publish directory | `wwwroot` |
| Functions | `netlify/functions` |

**CLI**

```bash
yarn gulp release
npx netlify deploy --prod --dir wwwroot --functions netlify/functions
```

**Notes:** Build ~5–10 min, ~8 GB RAM. Ensure the site is **public** (some team plans restrict access).

---

## Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/TerriaJS/TerriaMap&project-name=terriamap&build-command=bash%20deploy%2Fbootstrap.sh&output-directory=wwwroot)

| Setting | Value |
|---------|--------|
| Build | `deploy/bootstrap.sh` (`vercel.json`) |
| Output | `wwwroot` |
| API | `api/proxy.js`, `api/serverconfig.js`, `api/mcp.js` |

**CLI**

```bash
npx vercel deploy --prod
```

---

## Fly.io

Full **terriajs-server** in Docker (simplest “real server” deploy).

```bash
fly auth login
fly launch --no-deploy    # pick app name & region; uses deploy/fly/Dockerfile
yarn deploy:fly           # or: fly deploy
```

Open the URL Fly prints (`https://<app>.fly.dev`).

| File | Role |
|------|------|
| [`fly.toml`](../fly.toml) | App config, port 3001 |
| [`deploy/fly/Dockerfile`](fly/Dockerfile) | Builds TerriaJS + wwwroot in image |

---

## Cloudflare Workers

Static `wwwroot` on Workers Assets + edge proxy (`/proxy`, `/serverconfig`, `/api/mcp`).

```bash
npx wrangler login
cp deploy/cloudflare/wrangler.example.toml deploy/cloudflare/wrangler.toml
# Edit wrangler.toml: account_id, optional custom_domain
yarn deploy:cloudflare
```

Or manually:

```bash
yarn gulp release
cd deploy/cloudflare && npx wrangler deploy
```

**Custom domain:** add `[[routes]]` in `wrangler.toml` and point DNS at Cloudflare.

---

## AWS

Docker → ECR → single EC2 (demo / small traffic):

```bash
yarn deploy:aws
```

See [doc/deploying/deploying-to-aws.md](../doc/deploying/deploying-to-aws.md).

---

## Local one-step install

```bash
git clone --recursive https://github.com/TerriaJS/TerriaMap.git
cd TerriaMap
yarn setup
yarn start
```

If TerriaJS already lives at `../terriajs`, `bootstrap.sh` symlinks it to `./terriajs`.

---

## Which host?

| Goal | Pick |
|------|------|
| Fastest public demo, edge CDN | **Cloudflare** or **Netlify** |
| Git-connected SaaS, minimal ops | **Vercel** or **Netlify** |
| Full server, no serverless limits | **Fly.io** or **AWS Docker** |
| Custom domain you already use on CF | **Cloudflare** |

---

## Fork checklist

1. Push your fork to GitHub.
2. Swap `TerriaJS/TerriaMap` → `YOUR_USER/TerriaMap` in deploy button URLs.
3. Optional: `git submodule update --init --recursive` before first platform build.