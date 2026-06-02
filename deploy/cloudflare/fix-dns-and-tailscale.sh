#!/bin/bash
# Fix public DNS (venture88.com, Cloudflare apps) while keeping Tailscale for OVH/tailnet only.
set -euo pipefail

echo "==> Tailscale: stop overriding system DNS (public sites use normal DNS)"
tailscale set --accept-dns=false
tailscale up --accept-dns=false --accept-routes

echo "==> Tailscale: verify OVH still reachable"
if tailscale ping -c 1 ovh-ca-db >/dev/null 2>&1; then
  echo "    ovh-ca-db OK via tailnet (use: ssh user@100.121.233.78 or tailscale ping ovh-ca-db)"
else
  echo "    WARNING: ovh-ca-db not reachable — check Tailscale is connected"
fi

echo "==> macOS: flush DNS cache and use Cloudflare DNS on Wi-Fi (needs admin once)"
osascript <<'APPLESCRIPT'
do shell script "dscacheutil -flushcache; killall -HUP mDNSResponder; networksetup -setdnsservers Wi-Fi 1.1.1.1 1.0.0.1" with administrator privileges
APPLESCRIPT

echo "==> Test resolution"
if host terriamaps.venture88.com >/dev/null 2>&1; then
  echo "    terriamaps.venture88.com resolves OK"
  curl -4 -sI https://terriamaps.venture88.com/ | head -3
else
  echo "    Still failing — wait 2–5 min for ISP negative-cache TTL, then re-run this script"
fi

echo ""
echo "Optional (Tailscale admin, all devices): disable 'Override local DNS' at:"
echo "  https://login.tailscale.com/admin/dns"
echo "Keep MagicDNS on if you want short names like ovh-ca-db inside the tailnet."