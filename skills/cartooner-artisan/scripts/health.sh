#!/usr/bin/env bash
set -euo pipefail

base_url="${CARTOONER_API_URL:-http://localhost:18321}"
curl -sS "${base_url}/health"
