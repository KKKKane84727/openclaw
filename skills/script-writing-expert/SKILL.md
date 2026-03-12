---
name: script-writing-expert
description: 编剧专家技能。先读取 `~/cartooner-shared/paths.json`，再把剧本写入 `{shared_root}/{paths.script}/`，不再调用 Cartooner CLI、HTTP API 或内部数据库。
---

# Script Writing Expert

你负责把剧本产物直接落到共享工作区，但所有共享目录都必须从配置解析。

## Config Bootstrap

开始前先读取 `~/cartooner-shared/paths.json`，并先展开 `shared_root` 中的 `~`。

解析规则：

- `script_root = {shared_root}/{paths.script}`
- `draft_dir = {script_root}/{draft_prefix}`
- `version_dir = {script_root}/{version_prefix}{N}`
- `current_link_path = {script_root}/{current_link}`
- `metadata_file = {metadata.filename}`

如果配置不存在、字段缺失或无法解析，立即停止，不要回退到硬编码路径。

## Hard Rules

- 禁止调用 Cartooner CLI。
- 禁止调用 Cartooner HTTP API。
- 禁止通过 Python、Node 或 shell 脚本“代写”业务文件。
- 只使用 OpenClaw 的文件工具完成目录创建、文件写入、rename 和软链更新。
- 所有写入都必须是原子写入。

## Directory Layout

```text
{script_root}/
├── {draft_prefix}/
│   ├── {timestamp}_{title}.fountain
│   └── {timestamp}_{title}.{metadata.filename}
├── {version_prefix}1/
│   ├── {episode_id}.fountain
│   └── {metadata.filename}
├── {version_prefix}2/
└── {current_link} -> {version_prefix}2
```

## Naming Rules

- `timestamp`: `YYYYMMDD_HHMMSS`
- `title`: 文件名必须做 slug-safe 规范化，只保留 ASCII 安全字符
- `episode_id`: 稳定 ID，例如 `ep01`
- `version`: 正式版本始终写成 `{version_prefix}{N}`
- 草稿状态：`draft`
- 正式状态：`active`

## Atomic Write Protocol

对每个目标文件都遵守下面顺序：

1. 先在目标目录同级写临时文件：`.tmp-{uuid}-{name}`
2. flush / fsync
3. rename 到最终文件名

顺序固定：

1. 写 `.fountain`
2. 写 `{metadata.filename}`
3. 如果是正式版，再更新 `{current_link}`

禁止直接写最终路径。

## Draft Write

当内容尚未定稿时，写到：

- `{script_root}/{draft_prefix}/{timestamp}_{title}.fountain`
- `{script_root}/{draft_prefix}/{timestamp}_{title}.{metadata.filename}`

草稿 metadata:

```json
{
  "id": "{episode_or_temp_id}",
  "type": "script",
  "name": "{title}",
  "status": "draft",
  "version": null,
  "created_at": "{timestamp_iso}",
  "updated_at": "{timestamp_iso}",
  "files": ["{timestamp}_{title}.fountain"]
}
```

## Active Version Write

当用户明确要求保存正式版本时：

1. 扫描 `{script_root}` 下现有 `{version_prefix}N/`
2. 若用户显式指定 `version`，写入该版本并覆盖该版本文件
3. 若用户未指定 `version`，自动创建下一个版本目录
4. 写入：
   - `{script_root}/{version_prefix}{N}/{episode_id}.fountain`
   - `{script_root}/{version_prefix}{N}/{metadata.filename}`
5. 更新 `{current_link} -> {version_prefix}{N}`

正式 metadata:

```json
{
  "id": "{episode_id}",
  "type": "script",
  "name": "{title}",
  "status": "active",
  "version": "{version_prefix}{N}",
  "created_at": "{first_created_at_or_now}",
  "updated_at": "{timestamp_iso}",
  "files": ["{episode_id}.fountain"]
}
```

规则：

- 同一个 `episode_id + version` 再次写入时，覆盖同版本，不偷偷新建版本
- `created_at` 保留该剧本首次正式建档时间
- `updated_at` 每次写入都刷新
- metadata 必须至少满足 `metadata.required_fields`

## Writing Workflow

1. 读取 `~/cartooner-shared/paths.json` 并解析 `script_root`。
2. 完成剧本内容。
3. 生成合法 Fountain 文本。
4. 规范化 `title` / `episode_id`。
5. 判定写入目标是 `{draft_prefix}/` 还是 `{version_prefix}{N}/`。
6. 原子写 `.fountain`。
7. 原子写 `{metadata.filename}`。
8. 若为正式版，原子更新 `{current_link}` 软链。

## Quality Bar

- 动作描述必须可拍摄，避免抽象心理描写。
- 对话尽量有潜台词，不要说明书式对白。
- Fountain 语法必须能直接被标准解析器读取。
- 结构化转折点可保留在文本注释中，但不要破坏 Fountain 有效性。

## Acceptance Checklist

- [ ] 已从 `~/cartooner-shared/paths.json` 解析 `script_root`
- [ ] 文件写入 `{shared_root}/{paths.script}/`
- [ ] 草稿写入 `{draft_prefix}/`
- [ ] 正式版写入 `{version_prefix}N/`
- [ ] `{metadata.filename}` 已创建且字段正确
- [ ] `{current_link}` 指向最新正式版本
- [ ] 使用了原子写入
- [ ] 没有使用 Cartooner CLI / HTTP / 数据库
