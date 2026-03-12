---
name: script-formatter
description: 剧本格式化专家 - 将任意文本转换为标准 Fountain 格式
---

# Script Formatter Skill

将文本转换为标准的 Fountain 剧本格式。

## 前置条件

- Cartooner Worker 必须运行（默认：`http://localhost:18321`）
- 在 `~/.openclaw/.env` 中设置 `CARTOONER_API_URL`

## 使用方式

### 格式化剧本

```bash
curl -X POST ${CARTOONER_API_URL}/api/script/format-script \
  -H "Content-Type: application/json" \
  -d '{
    "text": "你的剧本内容..."
  }'
```

### 流式格式化

```bash
curl -X POST ${CARTOONER_API_URL}/api/script/format-script-stream \
  -H "Content-Type: application/json" \
  -d '{
    "text": "你的剧本内容...",
    "session_id": "session_001"
  }'
```

## Fountain 格式规则

1. **场景标题**: 必须以 `INT.` 或 `EXT.` 开头，大写
2. **角色名**: 大写
3. **对话**: 角色名后直接跟台词
4. **动作描述**: 标准段落文本
5. **转场**: 大写，右对齐（用 `>` 开头）

## 示例

输入：
```
第一场，室内，日。
小明走进房间，他看起来很疲惫。
小明：好累啊。
```

输出：
```
INT. ROOM - DAY

XIAO MING enters the room, looking exhausted.

XIAO MING
I'm so tired.
```

## 注意事项

- 保留原始语言（中文等），只转换格式结构
- 自动清理冗余内容（介绍文字、章节编号等）
- 不输出 Markdown 格式
