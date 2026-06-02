#!/usr/bin/env bash
# Netlify build: ensure terriajs sibling exists, install, release bundle → wwwroot
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

TERRIAJS_DIR="${TERRIAJS_PATH:-$(cd "$ROOT/.." && pwd)/terriajs}"

if [[ ! -f "$TERRIAJS_DIR/package.json" ]]; then
  echo "Cloning TerriaJS (required for file:../terriajs dependency)..."
  TERRIAJS_DIR="$(dirname "$ROOT")/terriajs"
  rm -rf "$TERRIAJS_DIR"
  git clone --depth 1 --branch "8.12.2" https://github.com/TerriaJS/terriajs.git "$TERRIAJS_DIR"
fi

if [[ ! -f "$TERRIAJS_DIR/package.json" ]]; then
  echo "ERROR: terriajs not found at $TERRIAJS_DIR"
  exit 1
fi

echo "Using terriajs at: $TERRIAJS_DIR"

export NODE_OPTIONS="${NODE_OPTIONS:---max_old_space_size=8192}"

# Netlify/build images: ensure Yarn 1 is available (terriajs postinstall needs it).
if command -v corepack >/dev/null 2>&1; then
  corepack enable 2>/dev/null || true
  corepack prepare yarn@1.22.22 --activate 2>/dev/null || true
fi

YARN_CMD="yarn"
if ! command -v yarn >/dev/null 2>&1; then
  YARN_CMD="npx --yes yarn@1.22.22"
fi

$YARN_CMD install --frozen-lockfile --network-timeout 600000 --ignore-optional
$YARN_CMD gulp release

echo "Build complete. wwwroot size:"
du -sh wwwroot