#!/bin/bash
# Run as root on the VPS after deploying the matching site.
set -euo pipefail
cd /opt/mobiussystems/repo
target=/etc/caddy/mobiussystems.caddy
test -f /var/www/mobiussystems.be/assets/measurement.js
cmp static/assets/measurement.js /var/www/mobiussystems.be/assets/measurement.js
echo "2b397f08f48d6dbb282fcde144b11c138145f80581a7e3e844ffa6d3876fe8f6  $target" | sha256sum -c - || {
  echo "Lokale Caddy-configuratie wijkt af. Controleer het verschil eerst."
  exit 1
}
backup="$target.bak-$(date +%Y%m%d%H%M%S)"
cp -p "$target" "$backup"
trap 'cp -p "$backup" "$target"' ERR
install -m 644 deploy/mobiussystems.caddy "$target"
sudo -u caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
systemctl reload caddy
trap - ERR
echo "Caddy herladen. Back-up in $backup"
