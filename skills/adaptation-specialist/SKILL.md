---
name: adaptation-specialist
description: 改编专家 - 将长篇小说深度改编为剧本系统
---

# Adaptation Specialist Skill

将小说或文本深度改编为剧本系统，包含世界观提取、角色映射、章节拆分等。

## 前置条件

- Cartooner Worker 必须运行（默认：`http://localhost:18321`）
- 在 `~/.openclaw/.env` 中设置 `CARTOONER_API_URL`

## 使用方式

### 启动改编扫描

```bash
curl -X POST ${CARTOONER_API_URL}/api/writers-room/scan \
  -H "Content-Type: application/json" \
  -d '{
    "project_name": "my_project",
    "source_text": "小说内容..."
  }'
```

### 获取改编章节

```bash
curl "${CARTOONER_API_URL}/api/writers-room/adaptation/scan_results/my_project"
```

### 保存改编映射

```bash
curl -X POST ${CARTOONER_API_URL}/api/writers-room/adaptation/save_mapping \
  -H "Content-Type: application/json" \
  -d '{
    "project_name": "my_project",
    "mappings": {
      "chapter_1": {
        "scene_id": "scene_001",
        "summary": "章节概要"
      }
    }
  }'
```

## 改编流程

### 1. 扫描分析 (Scan)
- 分析源文本结构
- 提取章节/场景
- 识别关键情节点

### 2. 映射创建 (Mapping)
- 小说章节 → 剧本场景
- 角色映射（同名角色、隐含角色）
- 时间线整理

### 3. 世界观提取 (Bible)
- 生成角色 Bible
- 提取世界观设定
- 创建场景数据库

## 输出示例

```json
{
  "chapters": [
    {
      "id": "chapter_1",
      "title": "起始",
      "scenes": ["scene_001", "scene_002"],
      "key_moments": ["激励事件", "第一次转折"]
    }
  ],
  "characters": [
    {
      "name": "主角",
      "role": "protagonist",
      "arc": "成长型"
    }
  ],
  "locations": [
    {
      "name": "场景A",
      "type": "interior",
      "mood": "紧张"
    }
  ]
}
```

## 最佳实践

1. **先扫描再细化**: 先用 `/scan` 获取初步结构，再手动调整映射
2. **保持章节对应**: 初期尽量保持 1:1 映射，后续再优化
3. **提取核心冲突**: 每个场景必须有明确的戏剧冲突
