---
name: script-writing-expert
description: 编剧专家技能。生成 Fountain 剧本内容后，调用本地 writer helper，把剧本安全写入 `~/cartooner-shared` 的 script 工作区。
---

# Script Writing Expert

Use this skill when the user wants a draft script or a formal episode script saved to the shared workspace.

## Required Workflow

1. Read `~/cartooner-shared/paths.json` for the shared workspace layout.
2. Generate valid Fountain content.
3. Decide whether this write is `draft` or `active`.
4. Persist the final result only through the local helper:

```bash
node scripts/write_script_asset.mjs <<'JSON'
{
  "episode_id": "ep01",
  "title": "Pilot",
  "status": "active",
  "timestamp": "2026-03-12T08:00:00Z",
  "content": "INT. STUDIO - DAY\n\nThe story begins."
}
JSON
```

5. Report the helper JSON output back to the user.

## Helper Contract

- `title`: required
- `status`: `draft | active`
- `timestamp`: required ISO-8601 UTC timestamp
- `content`: required Fountain text
- `episode_id`: required for `active`
- `version`: optional for `active`

The helper will:

- resolve shared paths from `paths.json`
- write the `.fountain` file
- write `_meta.json`
- update `_current` for active versions
- return the final relative paths as JSON

## Hard Rules

- Do not manually construct final shared workspace paths.
- Do not manually write `_meta.json`.
- Do not manually update `_current`.
- Final persistence must go through `scripts/write_script_asset.mjs`.

## Quality Bar

- 动作描述必须可拍摄，避免抽象心理描写。
- 对话尽量有潜台词，不要说明书式对白。
- Fountain 语法必须能直接被标准解析器读取。
- 结构化转折点可保留在文本注释中，但不要破坏 Fountain 有效性。
