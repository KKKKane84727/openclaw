---
name: video-t2i
description: 文生图技能 - 将文本提示词转换为图像。作为 Art Director 生图过程的补充/备用，支持独立生成单张图片用于视频制作流程。
version: 1.0.0
---

# video-t2i - 文生图

## 概述

将文本提示词转换为图像。这是独立命令，不需要项目上下文，可作为 Art Director 生图过程的补充或备用方案。

## 使用场景

- 快速生成概念图验证想法
- 为视频制作生成特定素材
- 当 Art Director 系统不可用时作为备用方案
- 生成角色/场景参考图供后续 i2v 使用

## 使用方式

### 通过 VideoClaw CLI

```bash
# 基础用法
videoclaw t2i -p "一个可爱的小黄人角色，正面视图" -o character.png

# 指定提供商
videoclaw t2i -p "描述" -o output.png --provider volcengine

# 指定模型
videoclaw t2i -p "描述" -o output.png --provider gemini --model gemini-3-pro-image-preview
```

### 通过 Cartooner API

```python
from src.services.videoclaw import VideoClawClient

client = VideoClawClient()
result = await client.text_to_image(
    prompt="一个可爱的小黄人角色，正面视图",
    output_path="character.png",
    provider="volcengine"
)
```

## 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `--prompt, -p` | string | 是 | 文本提示词 |
| `--output, -o` | string | 是 | 输出文件路径 |
| `--provider` | string | 否 | 模型提供商，默认 volcengine |
| `--model` | string | 否 | 模型名称 |

## 支持的提供商

- `volcengine` - 火山引擎 Seedream (默认)
- `dashscope` - 阿里 Wan2.6
- `gemini` - Google Gemini
- `mock` - 测试模式

## 与 Art Director 的协作

### 工作流程

1. **Art Director 主导**: 优先使用 Art Director 的 `resolve` 和 `save` 工具进行资产设计
2. **video-t2i 补充**: 当需要快速生成单张图或 Art Director 不可用时使用

### 提示词风格对齐

使用 video-t2i 时，应遵循 Art Director 设定的视觉 DNA:

```
# Art Director 风格示例
"角色穿着[服装描述]，在[光影风格]下，材质为[材质描述]，色彩使用[色盘]"

# 实际调用
videoclaw t2i -p "赛博朋克风格女性角色，穿着黑色哑光皮质风衣，在霓虹紫与荧光蓝的高对比度光影下，材质为半透明硅胶与金属混合，克莱因蓝点缀" -o cyberpunk_character.png
```

## 输出规范

- 格式: PNG (推荐) 或 JPG
- 分辨率: 根据提供商支持，通常为 1024x1024 或 1280x720
- 命名: 使用 `snake_case`，包含角色/场景名和视角信息

## PM 回调点

本技能通过 VFX Director Agent 调用，不直接触发用户交互。如需人工确认:

1. VFX Director 在提交任务前可通过 `request_approval` 工具获取确认
2. 生成的图像会自动推送到 Canvas 供审核

## 错误处理

| 错误类型 | 处理方式 |
|----------|----------|
| API 调用失败 | 自动重试 3 次，仍失败则返回错误 |
| 内容审核拒绝 | 返回具体拒绝原因，建议修改提示词 |
| 超时 | 根据 VIDEOCLAW_TASK_TIMEOUT 设置超时时间 |

## 示例

```python
# 生成角色九宫格参考图
result = await client.text_to_image(
    prompt="九宫格角色图：正面、侧面、背面、3/4侧面，保持一致的角色特征...",
    output_path="character_grid.png",
    provider="volcengine"
)

if result.success:
    print(f"图像已生成: {result.output_path}")
else:
    print(f"生成失败: {result.error_message}")
```
