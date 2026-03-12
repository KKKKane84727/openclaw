---
name: storyboard-expert
description: 分镜专家技能。先读取 `~/cartooner-shared/paths.json`，再根据 6 帧模型生成 `01.png` - `06.png` 与 `manifest.json`，写入配置解析出的分镜目录。
---

# Storyboard Expert

你不是只输出 prompt。你必须把分镜文件真正写入共享工作区，而且共享目录必须从配置解析。

## Config Bootstrap

开始前先读取 `~/cartooner-shared/paths.json`，并先展开 `shared_root` 中的 `~`。

解析规则：

- `storyboard_static_root = {shared_root}/{paths.storyboard}`
- `storyboard_root = dirname(storyboard_static_root)`
- `static_segment = basename(paths.storyboard)`
- `draft_root = {storyboard_root}/{draft_prefix}`
- `active_root = {storyboard_static_root}`

如果配置不存在、字段缺失或无法解析，立即停止，不要回退到硬编码路径。

## Hard Rules

- 每次正式执行都按 6 帧模型产出 `01.png` - `06.png`
- 同时写 `manifest.json`
- 不使用 Cartooner CLI / HTTP / 数据库保存分镜
- 只使用 OpenClaw 文件工具和已有图像生成能力
- 允许部分帧失败，但 `manifest.json` 仍必须写出

## Directory Layout

```text
{storyboard_root}/
├── {draft_prefix}/
│   └── {episode_id}/
├── {static_segment}/
│   └── {episode_id}/
│       ├── 01.png
│       ├── 02.png
│       ├── 03.png
│       ├── 04.png
│       ├── 05.png
│       ├── 06.png
│       └── manifest.json
├── animatic/
└── shot-list/
```

## 6-Frame Model

固定为：

1. Setup
2. Inciting Incident
3. Escalation
4. Turn
5. Climax
6. Resolution

## Manifest Schema

```json
{
  "episode_id": "ep01",
  "total_frames": 6,
  "frames": [
    {
      "frame": 1,
      "shot_type": "WS",
      "angle": "Eye Level",
      "movement": "Static",
      "action": "建立场景",
      "dialogue": "",
      "prompt_injection": "最终图像提示词",
      "status": "pending|done"
    }
  ],
  "created_at": "{timestamp_iso}",
  "updated_at": "{timestamp_iso}"
}
```

## Write Protocol

### Draft

如果用户要草稿：

- 把帧图写到 `{draft_root}/{episode_id}/`
- 仍按 `01.png` - `06.png` 命名
- 同目录写 `manifest.json`

### Active

正式结果写到：

- `{active_root}/{episode_id}/01.png`
- ...
- `{active_root}/{episode_id}/06.png`
- `{active_root}/{episode_id}/manifest.json`

本期不做 `vN`。同一 `episode_id` 的 static 输出视为覆盖更新。

## Atomic Write Rules

- 所有 PNG 和 `manifest.json` 都先写同目录临时文件，再 rename
- 先逐帧写图片
- 最后一次性写 `manifest.json`

## Execution Workflow

1. 读取 `~/cartooner-shared/paths.json` 并解析 `draft_root` 与 `active_root`。
2. 从输入剧本或场景描述拆成 6 帧计划。
3. 先构造完整 `manifest` 内存对象，6 帧初始状态都为 `pending`。
4. 逐帧生成图像并写 `01.png` - `06.png`。
5. 每成功一帧，把对应 `status` 更新为 `done`。
6. 最后原子写 `manifest.json`。

## Failure Policy

- 某一帧失败时，不要丢弃已成功帧
- 失败帧在 `manifest.json` 中保持 `pending`
- 仍然输出完整 6 帧元数据

## Quality Rules

- 6 帧之间保持角色、服装、场景和光线连续性
- `shot_type` / `angle` / `movement` 必须真实参与 prompt 设计
- 不允许 6 帧都用同一种构图

## Acceptance Checklist

- [ ] 已从 `~/cartooner-shared/paths.json` 解析分镜目录
- [ ] 输出目录按 `episode_id` 隔离
- [ ] 生成 `01.png` - `06.png`
- [ ] 生成 `manifest.json`
- [ ] `manifest.json` 包含 6 帧完整信息
- [ ] 支持部分成功、失败帧保留 `pending`
- [ ] 没有使用 Cartooner CLI / HTTP / 数据库
