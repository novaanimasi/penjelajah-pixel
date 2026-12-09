#!/usr/bin/env bash
# Mengunduh Three.js (versi tetap) ke vendor/three.module.js agar game bisa jalan tanpa CDN.
set -euo pipefail
cd "$(dirname "$0")"
curl -fL -o three.module.js "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"
echo "OK: vendor/three.module.js"
