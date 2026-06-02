# One-step Fly.io image — see fly.toml (fly deploy from repo root).
FROM node:22-bookworm AS builder

WORKDIR /app

RUN apt-get update && apt-get install -y git \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable \
  && corepack prepare yarn@1.22.22 --activate

COPY . .

RUN bash deploy/bootstrap.sh

FROM node:20-bookworm

RUN mkdir -p /usr/src/app/component
WORKDIR /usr/src/app/component

COPY --from=builder /app/ .

ENV NODE_ENV=production
EXPOSE 3001

CMD ["node", "./node_modules/terriajs-server/lib/app.js", "--config-file", "serverconfig.json"]