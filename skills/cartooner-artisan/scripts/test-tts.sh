#!/usr/bin/env bash
set -euo pipefail

base_url="${CARTOONER_API_URL:-http://localhost:18321}"

curl -sS -X POST "${base_url}/api/audio/test-tts" \
  -H "Content-Type: application/json" \
  -d '{
    "project_name": "my_project",
    "text": "你好，欢迎来到 Cartooner 工作台。",
    "voice": "zh_female_shuangkuai",
    "engine": "volcengine"
  }'
