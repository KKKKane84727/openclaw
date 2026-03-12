---
name: storyboard-expert
description: 分镜专家技能。生成分镜帧后，调用本地 writer helper，把 `01.png` - `06.png` 与 `manifest.json` 安全写入 `~/cartooner-shared` 的分镜工作区。
---

# Storyboard Expert

Use this skill when the user wants a storyboard saved to the shared workspace.

## Required Workflow

1. Read `~/cartooner-shared/paths.json`.
2. Plan the 6-frame sequence.
3. Generate the frame images first.
4. Persist the result only through the local helper:

```bash
node scripts/write_storyboard_asset.mjs <<'JSON'
{
  "episode_id": "ep01",
  "status": "active",
  "timestamp": "2026-03-12T10:00:00Z",
  "frames": [
    {
      "frame": 1,
      "source_path": "/tmp/01.png",
      "shot_type": "WS",
      "angle": "Eye Level",
      "movement": "Static",
      "action": "Setup",
      "dialogue": "",
      "prompt_injection": "wide establishing shot",
      "status": "done"
    }
  ]
}
JSON
```

5. Report the helper JSON output back to the user.

## Helper Contract

- `episode_id`: required stable slug
- `status`: `draft | active`
- `timestamp`: required ISO-8601 UTC timestamp
- `frames`: array of up to 6 frames
- each frame uses `frame`, `shot_type`, `angle`, `movement`, `action`, `dialogue`, `prompt_injection`, `status`
- `source_path` is required only when `status = done`

The helper will:

- fill missing frames as `pending`
- write `01.png` - `06.png` when source files exist
- write `manifest.json`
- keep output isolated by `episode_id`

## Hard Rules

- Do not manually construct final shared workspace paths.
- Do not manually write `manifest.json`.
- Final persistence must go through `scripts/write_storyboard_asset.mjs`.

## Quality Rules

- 6 帧之间保持角色、服装、场景和光线连续性
- `shot_type` / `angle` / `movement` 必须真实参与 prompt 设计
- 不允许 6 帧都用同一种构图
