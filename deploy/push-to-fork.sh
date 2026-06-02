#!/usr/bin/env bash
# Push the current branch to https://github.com/mikenicholls88/TerriaMap
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
BRANCH="${1:-$(git branch --show-current)}"
FORK_REMOTE="${FORK_REMOTE:-fork}"
FORK_URL="https://github.com/mikenicholls88/TerriaMap.git"

git remote get-url "$FORK_REMOTE" &>/dev/null || git remote add "$FORK_REMOTE" "$FORK_URL"

echo "Pushing ${BRANCH} → mikenicholls88/TerriaMap ..."
if command -v gh >/dev/null 2>&1; then
  env -u GH_TOKEN -u GITHUB_TOKEN gh auth switch --user mikenicholls88 2>/dev/null || true
fi

git push -u "$FORK_REMOTE" "${BRANCH}:main"

echo ""
echo "Fork: https://github.com/mikenicholls88/TerriaMap"
echo "Netlify: https://app.netlify.com/start/deploy?repository=https://github.com/mikenicholls88/TerriaMap"
echo "Vercel:  https://vercel.com/new/clone?repository-url=https://github.com/mikenicholls88/TerriaMap&project-name=terriamap&build-command=bash%20deploy%2Fbootstrap.sh&output-directory=wwwroot"