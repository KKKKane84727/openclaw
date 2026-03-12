---
name: video-i2i
description: 图生图技能 - 使用 AI 转换或编辑图像。用于根据 Anchor 图衍生特定分镜的图片，支持风格转换、视角变化等。
version: 1.0.0
---

# video-i2i - 图生图

## 概述

使用 AI 转换或编辑图像。独立命令，用于根据参考图像 (Anchor) 衍生特定分镜的图片，支持风格转换、视角变化、细节增强等。

## 使用场景

- 根据角色 Anchor 图生成特定分镜视角的角色图
- 风格转换 (如将素描转为彩色)
- 视角变化 (如正面转侧面)
- 细节增强和修复

## 使用方式

### 通过 VideoClaw CLI

```bash
# 基础用法
videoclaw i2i -i input.png -p "转换为九宫格角色图" -o output.png

# 指定提供商
videoclaw i2i -i input.png -p "描述" -o output.png --provider volcengine

# 指定模型
videoclaw i2i -i input.png -p "描述" -o output.png --provider gemini --model gemini-3-pro-image-preview
```

### 通过 Cartooner API

```python
from src.services.videoclaw import VideoClawClient

client = VideoClawClient()
result = await client.image_to_image(
    input_path="anchor_character.png",
    prompt="角色侧面视角，保持相同服装和光影",
    output_path="character_side.png",
    provider="volcengine"
)
```

## 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `--input, -i` | string | 是 | 输入图像路径 |
| `--prompt, -p` | string | 是 | 转换提示词 |
| `--output, -o` | string | 是 | 输出文件路径 |
| `--provider` | string | 否 | 模型提供商，默认 volcengine |
| `--model` | string | 否 | 模型名称 |

## 支持的提供商

- `volcengine` - 火山引擎 Seedream (默认)
- `dashscope` - 阿里 Wan2.6
- `gemini` - Google Gemini
- `mock` - 测试模式

## Anchor 图衍生工作流

### 场景 1: 角色多视角生成

```python
# 1. 从 Art Director 获取角色 Anchor 图
anchor_path = "data/output/character_dna/hero_anchor.png"

# 2. 生成各分镜所需视角
views = ["正面", "侧面", "3/4侧面", "背面"]
for view in views:
    result = await client.image_to_image(
        input_path=anchor_path,
        prompt=f"角色{view}视角，保持相同服装、光影和材质",
        output_path=f"hero_{view}.png",
        provider="volcengine"
    )
```

### 场景 2: 分镜特定构图

```python
# 根据 Anchor 生成分镜特定的构图
result = await client.image_to_image(
    input_path="anchor.png",
    prompt="Low angle shot, character looking up with determined expression, dramatic lighting from below",
    output_path="frame_03_low_angle.png",
    provider="volcengine"
)
```

## 与 Storyboard Expert 的协作

### 提示词模板

Storyboard Expert 在分镜表中指定视角需求，VFX Director 将其转换为 i2i 提示词:

```json
// Storyboard Expert 输出
{
  "frame": 3,
  "shot_type": "CU",
  "angle": "Low",
  "movement": "Static",
  "action": "角色抬头凝视"
}

// 转换为 i2i 提示词
"Close up shot, low angle looking up, character looking up with determined expression, static camera"
```

## 视觉一致性保障

### 关键要素保留

使用 i2i 时，确保以下要素与 Anchor 图保持一致:

1. **角色特征**: 面部特征、发型、体型
2. **服装**: 款式、颜色、材质
3. **光影风格**: 光源方向、对比度、氛围
4. **色彩调性**: 色盘、饱和度

### 提示词策略

```python
# 好的提示词 - 明确指定保留要素
"角色侧面视角，保持相同的黑色哑光风衣、赛博朋克霓虹光影、克莱因蓝点缀"

# 避免 - 过于笼统
"角色侧面图"  # 可能丢失服装和光影细节
```

## PM 回调点

本技能通过 VFX Director Agent 调用。在以下情况下触发人工确认:

1. **风格漂移检测**: 当生成图像与 Anchor 图差异过大时
2. **关键帧确认**: 故事板的关键转折点需要人工确认

## 错误处理

| 错误类型 | 处理方式 |
|----------|----------|
| 输入文件不存在 | 返回 FileNotFoundError |
| 图像格式不支持 | 自动转换为支持格式或返回错误 |
| 风格漂移过大 | 触发人工确认或重试 |

## 示例

```python
# 完整工作流示例
async def generate_frame_images(anchor_path: str, storyboard_frames: list):
    """根据 Anchor 图和分镜表生成所有分镜图像"""
    client = VideoClawClient()
    results = []
    
    for frame in storyboard_frames:
        # 构建提示词
        prompt = build_i2i_prompt(frame)
        
        # 生成图像
        result = await client.image_to_image(
            input_path=anchor_path,
            prompt=prompt,
            output_path=f"frame_{frame['frame']:02d}.png",
            provider="volcengine"
        )
        results.append(result)
    
    return results

def build_i2i_prompt(frame: dict) -> str:
    """根据分镜数据构建 i2i 提示词"""
    parts = [
        f"{frame['shot_type']} shot",
        f"{frame['angle']} angle",
        frame['action'],
        "保持角色服装、光影和材质一致"
    ]
    return ", ".join(parts)
```
