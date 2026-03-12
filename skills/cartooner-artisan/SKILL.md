---
name: cartooner-artisan
description: Cartooner 工匠技能。所有生成资产必须先读取 `~/cartooner-shared/paths.json`，再按配置分流写入共享目录，并伴随最小元数据文件。
---

# Cartooner Artisan

这个 skill 的职责不是把资产写回 Cartooner 项目数据库，而是把产物直接写入共享工作区。

## Config Bootstrap

开始前先读取 `~/cartooner-shared/paths.json`，并先展开 `shared_root` 中的 `~`。

解析规则：

- `audio_root = {shared_root}/{paths.audio}`
- `visual_dev_root = {shared_root}/{paths.visual_dev}`
- `production_animation_root = {shared_root}/{paths.production}`
- `production_root = dirname(production_animation_root)`
- `production_final_root = {production_root}/final`
- `metadata_file = {metadata.filename}`

如果配置不存在、字段缺失或无法解析，立即停止，不要回退到硬编码路径。

## Hard Rules

- 不把产物写到 Cartooner `output/`
- 不回写 project DB
- 不调用 CLI 或中间脚本做二次转存
- 每次产物写入都要同时写最小元数据文件

## Asset Routing Table

| 资产类型 | 目标目录                                           |
| -------- | -------------------------------------------------- |
| TTS 语音 | `{shared_root}/{paths.audio}/`                     |
| 视频     | `{shared_root}/{paths.production}/`                |
| 图片生成 | `{shared_root}/{paths.visual_dev}/`                |
| 音频合成 | `dirname({shared_root}/{paths.production})/final/` |

## Metadata Rule

每次写入一组资产时，都要在同目录写一个 `{metadata.filename}` 或 `asset.json`。

最小字段：

```json
{
  "id": "{stable_id}",
  "type": "{tts|video|image|audio_mix}",
  "created_at": "{timestamp_iso}",
  "files": ["file-a.ext", "file-b.ext"]
}
```

推荐额外字段：

```json
{
  "name": "{display_name}",
  "updated_at": "{timestamp_iso}",
  "source": "{prompt|segment|shot|episode}",
  "notes": ""
}
```

## Directory Guidance

### 1. TTS

- 目标：`{audio_root}/`
- 示例：
  - `{paths.audio}/ep01_line_01.mp3`
  - `{paths.audio}/{metadata.filename}`

### 2. Video

- 目标：`{production_animation_root}/`
- 示例：
  - `{paths.production}/ep01_shot_01.mp4`
  - `{paths.production}/{metadata.filename}`

### 3. Image Generation

- 目标：`{visual_dev_root}/`
- 示例：
  - `{paths.visual_dev}/hero-color-key.png`
  - `{paths.visual_dev}/{metadata.filename}`

### 4. Audio Mix / Final Audio

- 目标：`{production_final_root}/`
- 示例：
  - `dirname({paths.production})/final/ep01_mix.wav`
  - `dirname({paths.production})/final/{metadata.filename}`

## Write Discipline

- 所有媒体文件都先写临时文件，再 rename
- 先主资产，后元数据
- `files` 必须只列真实存在文件
- metadata 必须至少满足 `metadata.required_fields`

## Acceptance Checklist

- [ ] 已从 `~/cartooner-shared/paths.json` 解析共享目录
- [ ] 资产按类型写入正确目录
- [ ] 每次输出都有最小元数据文件
- [ ] `files` 字段与真实文件一致
- [ ] 没有回写 Cartooner output / project DB
- [ ] 没有使用 CLI 二次搬运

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
