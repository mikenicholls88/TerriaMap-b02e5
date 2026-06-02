#!/usr/bin/env bash
# One-step TerriaMap build for Netlify, Vercel, and local setup.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

TERRIAJS_REF="${TERRIAJS_REF:-8.12.2}"
TERRIAJS_REPO="${TERRIAJS_REPO:-https://github.com/TerriaJS/terriajs.git}"

ensure_terriajs() {
  if [[ -f "$ROOT/terriajs/package.json" ]]; then
    echo "TerriaJS: ./terriajs (submodule or symlink)"
    return
  fi

  if [[ -f "$ROOT/../terriajs/package.json" ]]; then
    echo "Linking ../terriajs → ./terriajs"
    ln -sfn "../terriajs" "$ROOT/terriajs"
    return
  fi

  if [[ -d "$ROOT/.git" ]] && git submodule status terriajs &>/dev/null; then
    echo "Initializing terriajs submodule..."
    git submodule update --init --recursive terriajs
    if [[ -f "$ROOT/terriajs/package.json" ]]; then
      return
    fi
  fi

  echo "Cloning TerriaJS ${TERRIAJS_REF} into ./terriajs ..."
  rm -rf "$ROOT/terriajs"
  git clone --depth 1 --branch "$TERRIAJS_REF" "$TERRIAJS_REPO" "$ROOT/terriajs"
}

ensure_terriajs

export NODE_OPTIONS="${NODE_OPTIONS:---max_old_space_size=8192}"

if command -v corepack >/dev/null 2>&1; then
  corepack enable 2>/dev/null || true
  corepack prepare yarn@1.22.22 --activate 2>/dev/null || true
fi

YARN_CMD="yarn"
if ! command -v yarn >/dev/null 2>&1; then
  YARN_CMD="npx --yes yarn@1.22.22"
fi

echo "Installing dependencies..."
$YARN_CMD install --network-timeout 600000

echo "Building production bundle..."
$YARN_CMD gulp release

echo "Done. Static site: wwwroot/"