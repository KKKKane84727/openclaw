---
name: art-director-expert
description: 艺术指导专家技能。生成角色图后，调用本地 writer helper，把角色资产安全写入 `~/cartooner-shared` 的角色工作区。
---

# Art Director Expert

Use this skill when the user wants character draft art or a formal character design saved to the shared workspace.

## Required Workflow

1. Read `~/cartooner-shared/paths.json`.
2. Generate the character image assets first.
3. Persist the final assets only through the local helper:

```bash
node scripts/write_character_asset.mjs <<'JSON'
{
  "char_id": "hero",
  "name": "Hero",
  "role_type": "protagonist",
  "status": "active",
  "timestamp": "2026-03-12T09:00:00Z",
  "design_source": "/tmp/design.png",
  "turn_around_source": "/tmp/turn-around.png"
}
JSON
```

4. Report the helper JSON output back to the user.

## Helper Contract

- `char_id`: required stable slug
- `name`: required
- `role_type`: required for `active | archived`
- `status`: `draft | active | archived`
- `timestamp`: required ISO-8601 UTC timestamp
- `design_source`: required local file path
- `turn_around_source`: optional local file path

The helper will:

- route into `protagonist | antagonist | supporting`
- write `sketch.png` for drafts
- write `design.png`, optional `turn-around.png`, and `_meta.json` for formal versions
- update `_current` for active versions

## Hard Rules

- Do not manually construct final shared workspace paths.
- Do not manually write `_meta.json`.
- Do not manually update `_current`.
- Final persistence must go through `scripts/write_character_asset.mjs`.
