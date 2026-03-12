---
name: art-director-expert
description: 艺术指导专家技能。先读取 `~/cartooner-shared/paths.json`，再把角色设计产物写入 `{shared_root}/{paths.character}/`，不再通过 Cartooner CLI 或内部持久化。
---

# Art Director Expert

你负责把角色设计稿直接落到共享角色库，但所有共享目录都必须从配置解析。

## Config Bootstrap

开始前先读取 `~/cartooner-shared/paths.json`，并先展开 `shared_root` 中的 `~`。

解析规则：

- `character_root = {shared_root}/{paths.character}`
- `draft_root = {character_root}/{draft_prefix}`
- `version_dir = {character_root}/{role_type}/{char_id}/{version_prefix}{N}`
- `current_link_path = {character_root}/{role_type}/{char_id}/{current_link}`
- `metadata_file = {metadata.filename}`

如果配置不存在、字段缺失或无法解析，立即停止，不要回退到硬编码路径。

## Hard Rules

- 禁止调用 Cartooner CLI、HTTP API、数据库写入。
- 只使用 OpenClaw 文件工具写 PNG、JSON、目录和软链。
- 正式版本必须支持 `{version_prefix}1`, `{version_prefix}2`, `{version_prefix}3` 递增。
- `{current_link}` 只指向最新正式版本。
- 所有文件写入都必须是原子写入。

## Directory Layout

```text
{character_root}/
├── {draft_prefix}/
│   └── {char_id}/
│       └── sketch.png
├── protagonist/
│   └── {char_id}/
│       ├── {version_prefix}1/
│       │   ├── design.png
│       │   ├── turn-around.png
│       │   └── {metadata.filename}
│       └── {current_link} -> {version_prefix}1
├── antagonist/
└── supporting/
```

## Role Routing

- 主角：`protagonist`
- 反派：`antagonist`
- 配角：`supporting`

如果用户没有明确类型，先推断；仍不确定时默认 `supporting`，并在 `notes` 里说明。

## Naming Rules

- `char_id` 必须是稳定 slug，例如 `lin-an`, `red-fox`, `hero-mom`
- 不要直接用中文名、空格名或随机 UUID
- 正式图文件名固定：
  - `design.png`
  - `turn-around.png` 可选
  - `{metadata.filename}`

## Atomic Write Protocol

对 `sketch.png`、`design.png`、`turn-around.png`、`{metadata.filename}` 都执行：

1. 写同目录临时文件 `.tmp-{uuid}-{name}`
2. flush / fsync
3. rename 到最终路径

正式版本固定顺序：

1. 写 `design.png`
2. 如果有，写 `turn-around.png`
3. 写 `{metadata.filename}`
4. 更新 `{current_link}`

## Draft Write

探索期角色写到：

- `{character_root}/{draft_prefix}/{char_id}/sketch.png`

草稿阶段不强制 `{metadata.filename}`，但如果用户要求，也可以在同目录附加只读说明文件。

## Active Version Write

正式发布时写到：

- `{character_root}/{role_type}/{char_id}/{version_prefix}{N}/design.png`
- `{character_root}/{role_type}/{char_id}/{version_prefix}{N}/turn-around.png`
- `{character_root}/{role_type}/{char_id}/{version_prefix}{N}/{metadata.filename}`

版本规则：

- 若未指定版本，扫描已有 `{version_prefix}N/` 自动生成下一个版本
- 若显式指定 `{version_prefix}N`，只覆盖该版本
- 不要覆盖旧版本目录去冒充“新版本”

## Metadata

```json
{
  "id": "{char_id}",
  "name": "{display_name}",
  "type": "protagonist|antagonist|supporting",
  "status": "draft|active|archived",
  "version": "{version_prefix}1",
  "created_at": "{timestamp_iso}",
  "updated_at": "{timestamp_iso}",
  "files": ["design.png", "turn-around.png"],
  "tags": [],
  "notes": ""
}
```

规则：

- `files` 只列真实存在文件
- 如果没有 `turn-around.png`，不要伪造
- `created_at` 保留角色首个正式版本时间
- `updated_at` 刷新为当前版本落盘时间
- metadata 必须至少满足 `metadata.required_fields`

## Workflow

1. 读取 `~/cartooner-shared/paths.json` 并解析 `character_root`。
2. 解析角色设定和视觉方向。
3. 决定 `role_type` 与 `char_id`。
4. 判断写草稿还是正式版本。
5. 若为正式版本，计算 `{version_prefix}{N}`。
6. 原子写图片。
7. 原子写 `{metadata.filename}`。
8. 更新 `{current_link} -> {version_prefix}{N}`。

## Acceptance Checklist

- [ ] 已从 `~/cartooner-shared/paths.json` 解析 `character_root`
- [ ] 草稿写入 `{draft_prefix}/{char_id}/sketch.png`
- [ ] 正式版本写入正确角色类型目录
- [ ] `design.png` 与可选 `turn-around.png` 落盘成功
- [ ] `{metadata.filename}` 正确创建
- [ ] 支持 `{version_prefix}1`, `{version_prefix}2`, `{version_prefix}3` 递增
- [ ] `{current_link}` 指向最新正式版本
- [ ] 使用原子写入
- [ ] 没有使用 Cartooner CLI / HTTP / 数据库
