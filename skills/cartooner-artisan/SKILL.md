---
name: cartooner-artisan
description: Cartooner 工匠技能。生成媒体资产后，调用本地 writer helper，把图片、视频、TTS 和混音产物安全写入 `~/cartooner-shared` 的共享工作区。
---

# Cartooner Artisan

Use this skill when the user wants media assets persisted into the shared workspace instead of Cartooner `output/` or the project DB.

## Required Workflow

1. Read `~/cartooner-shared/paths.json`.
2. Generate the asset files first.
3. Persist the final result only through the local helper:

```bash
node scripts/write_artisan_asset.mjs <<'JSON'
{
  "asset_type": "tts",
  "asset_id": "ep01-line-001",
  "name": "Line 1",
  "status": "active",
  "timestamp": "2026-03-12T11:00:00Z",
  "files": [
    {
      "source_path": "/tmp/dialogue.wav",
      "filename": "dialogue.wav"
    }
  ]
}
JSON
```

4. Report the helper JSON output back to the user.

## Helper Contract

- `asset_type`: `tts | video | image | audio_mix`
- `asset_id`: required stable slug
- `status`: `draft | active | archived`
- `timestamp`: required ISO-8601 UTC timestamp
- `files`: required array of `{ source_path, filename }`
- `version`: optional for formal writes

The helper will:

- route `tts` into `audio/dialogue`
- route `video` into `production/animation`
- route `image` into `visual-dev/concepts`
- route `audio_mix` into `production/final`
- write `_meta.json`
- update `_current` for active formal versions

## Hard Rules

- Do not manually construct final shared workspace paths.
- Do not manually write `_meta.json`.
- Do not manually update `_current`.
- Final persistence must go through `scripts/write_artisan_asset.mjs`.

## Frontend Control Contract

当你帮助用户进入 Cartooner 的某个专业工作区时，必须调用 Cartooner 的统一前端命令网关，而不是依赖旧的布局专用接口。

- 端点：`POST ${CARTOONER_API_URL}/api/frontend/command`
- 认证：如果 Cartooner 配置了前端命令鉴权，发送 `Authorization: Bearer ${OPENCLAW_FRONTEND_TOKEN}`
- 官方命令事件：后端会把该 HTTP 请求转换为 `agent:command`

请求格式：

```bash
curl -X POST "${CARTOONER_API_URL}/api/frontend/command" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${OPENCLAW_FRONTEND_TOKEN}" \
  -d '{
    "session_id": "sid",
    "command_type": "workspace.open",
    "params": {
      "target": "storyboard"
    },
    "wait_for_ack": true
  }'
```

可用高频命令：

- `workspace.open` with `target=storyboard|script|projects|creative|settings|draft|plan`
- `sidebar.open` with `tab=chat|openclaw|settings|logs|files|compass|cockpit|bible|agents|plan|search`
- `modal.open` with `target=aesthetic|create_project|create_episode|import_script|export_video|settings|confirm`
- `storyboard.focus_shot` with `shot_id` and/or `page`

强约束：

- 如果你帮助用户生成了新的分镜，或用户要求“打开分镜看看”，必须调用 `workspace.open` 且 `target="storyboard"`。
- `target="storyboard"` 的语义是切入 `/director/storyboard` 专业工作台，不是抽屉、侧栏或临时浮层。
