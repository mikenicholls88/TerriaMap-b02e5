#!/usr/bin/env bash
# Local one-step install: TerriaJS + TerriaMap build + instructions to run.
set -euo pipefail
cd "$(dirname "$0")/.."
bash deploy/bootstrap.sh
echo ""
echo "Install complete."
echo "  Development:  yarn gulp dev    (terminal 1)"
echo "                yarn start        (terminal 2)  → http://localhost:3001"
echo "  Production:   yarn start        (after bootstrap, serves wwwroot)"