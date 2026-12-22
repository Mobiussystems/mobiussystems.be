#!/bin/bash
# Run as root on the VPS after deploying the matching site.
set -euo pipefail
cd /opt/mobiussystems/repo
target=/etc/caddy/mobiussystems.caddy
test -f /var/www/mobiussystems.be/assets/measurement.js
cmp static/assets/measurement.js /var/www/mobiussystems.be/assets/measurement.js
cmp "$target" <(git show 8a68403504f066b888cd310178c8df2e143ef1e0:deploy/mobiussystems.caddy) || {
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
