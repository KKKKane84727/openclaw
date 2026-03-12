---
name: video-i2v
description: 图生视频技能 - 将图片转换为视频片段。核心技能，用于根据分镜参考图生成单片段视频，支持自定义 prompt 和机位词汇映射。
version: 1.0.0
---

# video-i2v - 图生视频（通用模式）

## 概述

将图片转换为视频片段，支持自定义 prompt。这是 VideoClaw 最核心的技能，负责将静态分镜图转化为动态视频片段。

## 使用场景

- 根据分镜参考图生成视频片段
- 批量生成多帧分镜视频
- 支持机位、光影、动作的精确控制

## 使用方式

### 通过 VideoClaw CLI

```bash
# 一张图片生成一个视频
videoclaw i2v --project my-project -i image.png -t "角色向前行走"

# 多张图片生成多个视频（用同一个 prompt）
videoclaw i2v --project my-project -i image1.png -i image2.png -t "角色向前行走"
```

### 通过 Cartooner API

```python
from src.services.videoclaw import VideoClawClient, StoryboardFrame

client = VideoClawClient()

# 创建分镜帧数据
frame = StoryboardFrame(
    frame=1,
    shot_type="CU",
    angle="Low",
    movement="Dolly In",
    action="角色抬头凝视",
    prompt_injection="特写镜头，仰视角度，推镜，角色抬头凝视，高对比度侧逆光",
    reference_image="frame_01.png"
)

# 生成视频
result = await client.generate_video(
    project_name="my-project",
    frame=frame
)
```

## 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `--project, -p` | string | 是 | 项目名称 |
| `--image, -i` | string | 是 | 图片路径（可多次指定） |
| `--prompt, -t` | string | 是 | 传给视频模型的 prompt |
| `--provider` | string | 否 | 模型提供商 |
| `--resolution, -r` | string | 否 | 分辨率 |

## 机位词汇映射表

### 景别 (Shot Type)

| Storyboard 值 | Prompt 映射 | 说明 |
|---------------|-------------|------|
| WS | wide shot | 全景，展示环境 |
| MS | medium shot | 中景，腰部以上 |
| CU | close up | 特写，面部或细节 |
| ECU | extreme close up | 大特写，眼睛等 |
| POV | point of view shot | 主观视角 |

### 机位角度 (Camera Angle)

| Storyboard 值 | Prompt 映射 | 说明 |
|---------------|-------------|------|
| Eye Level | eye level angle | 平视，中性视角 |
| High | high angle looking down | 俯视，弱化主体 |
| Low | low angle looking up | 仰视，强化主体 |
| Dutch | dutch angle tilted | 荷兰角，不稳定感 |
| Bird's Eye | bird's eye view from above | 鸟瞰，上帝视角 |
| Worm's Eye | worm's eye view from below | 虫视，压迫感 |

### 镜头运动 (Camera Movement)

| Storyboard 值 | Prompt 映射 | 说明 |
|---------------|-------------|------|
| Static | static camera | 静止，稳定感 |
| Pan | panning camera movement | 摇镜头，水平扫视 |
| Tilt | tilting camera movement | 俯仰，垂直扫视 |
| Dolly In | dolly in camera movement | 推镜，聚焦主体 |
| Dolly Out | dolly out camera movement | 拉镜，展示环境 |
| Truck | trucking camera movement | 横移，跟随主体 |
| Crane | crane camera movement | 升降，宏大感 |
| Handheld | handheld camera movement | 手持，纪实感 |

## 与 Storyboard Expert 的输出格式对接

### Storyboard Expert JSON 格式

```json
{
  "frame": 1,
  "shot_type": "CU",
  "angle": "Low",
  "movement": "Dolly In",
  "action": "角色抬头凝视",
  "dialogue": "我不会放弃的",
  "prompt_injection": "特写镜头，仰视角度，推镜，角色抬头凝视，高对比度侧逆光，克莱因蓝点缀"
}
```

### 转换为 i2v Prompt

```python
def build_i2v_prompt(frame: dict) -> str:
    """将 Storyboard Expert 输出转换为 i2v prompt"""
    
    # 机位词汇映射
    shot_map = {
        "WS": "wide shot",
        "MS": "medium shot", 
        "CU": "close up",
        "ECU": "extreme close up",
        "POV": "point of view shot"
    }
    
    angle_map = {
        "Eye Level": "eye level angle",
        "High": "high angle looking down",
        "Low": "low angle looking up",
        "Dutch": "dutch angle tilted",
        "Bird's Eye": "bird's eye view from above",
        "Worm's Eye": "worm's eye view from below"
    }
    
    movement_map = {
        "Static": "static camera",
        "Pan": "panning camera movement",
        "Tilt": "tilting camera movement",
        "Dolly In": "dolly in camera movement",
        "Dolly Out": "dolly out camera movement",
        "Truck": "trucking camera movement",
        "Crane": "crane camera movement",
        "Handheld": "handheld camera movement"
    }
    
    parts = [
        shot_map.get(frame["shot_type"], frame["shot_type"]),
        angle_map.get(frame["angle"], frame["angle"]),
        movement_map.get(frame["movement"], frame["movement"]),
        frame["action"]
    ]
    
    # 添加光影和色彩（来自 Art Director）
    if frame.get("lighting_style"):
        parts.append(f"with {frame['lighting_style']}")
    
    if frame.get("visual_palette"):
        colors = ", ".join(frame["visual_palette"][:3])
        parts.append(f"color palette: {colors}")
    
    return ", ".join(parts)
```

## 180度法则提示

在多人对话场景中，确保摄影机位保持在轴线同一侧:

```python
# 在 prompt 中添加轴线提示
if scene_type == "dialogue" and len(characters) > 1:
    prompt += ", maintaining 180-degree rule camera placement"
```

## 与 Art Director 的视觉 DNA 融合

### 光影风格注入

```python
# 从 Art Director 获取光影设置
lighting_style = art_director.get_lighting_style(scene_name)
visual_palette = art_director.get_visual_palette(character_name)

# 注入到 prompt
prompt = build_i2v_prompt(frame)
prompt += f", {lighting_style}"
prompt += f", color palette: {', '.join(visual_palette)}"
```

### 材质感保留

确保 prompt 中包含 Art Director 设定的材质描述:

```python
# Art Director 设定的材质
materials = "matte black velvet, oxidized copper, translucent silicone skin"

# 注入到 prompt
prompt += f", materials: {materials}"
```

## PM 回调点

### 自动审核

VFX Director 在提交任务前进行自动审核:

1. **提示词完整性检查**: 确保包含机位、角度、运动、动作
2. **视觉一致性检查**: 对比 Art Director 的色盘和光影设置
3. **180度法则检查**: 多人对话场景验证

### 人工确认触发条件

以下情况触发人工确认:

1. **关键帧**: 故事板的转折点 (Frame 3 - 危机升级, Frame 5 - 高潮)
2. **复杂机位**: Dutch Angle、Crane 等非常规机位
3. **风格偏差**: 自动检测到的视觉风格偏差

## 批量生成工作流

```python
async def generate_storyboard_videos(
    project_name: str,
    storyboard_data: list,
    art_director_config: dict
) -> list:
    """
    批量生成分镜视频
    
    Args:
        project_name: 项目名称
        storyboard_data: Storyboard Expert 输出的分镜表
        art_director_config: Art Director 的视觉配置
    
    Returns:
        视频生成结果列表
    """
    client = VideoClawClient()
    frames = []
    
    # 构建 StoryboardFrame 列表
    for data in storyboard_data:
        frame = StoryboardFrame(
            frame=data["frame"],
            shot_type=data["shot_type"],
            angle=data["angle"],
            movement=data["movement"],
            action=data["action"],
            dialogue=data.get("dialogue"),
            prompt_injection=data["prompt_injection"],
            reference_image=data.get("reference_image"),
            lighting_style=art_director_config.get("lighting_style"),
            visual_palette=art_director_config.get("visual_palette"),
            duration=data.get("duration", 3.0)
        )
        frames.append(frame)
    
    # 批量生成（自动受 max_concurrent 限制）
    results = await client.generate_videos_batch(project_name, frames)
    
    return results
```

## 错误处理与重试

### 重试策略

```python
async def generate_with_retry(
    client: VideoClawClient,
    project_name: str,
    frame: StoryboardFrame,
    max_retries: int = 3
) -> VideoGenerationResult:
    """带重试的视频生成"""
    
    for attempt in range(max_retries):
        result = await client.generate_video(project_name, frame)
        
        if result.success:
            return result
        
        # 检查是否需要重试
        if "rate_limit" in result.error_message.lower():
            await asyncio.sleep(2 ** attempt)  # 指数退避
            continue
        
        # 其他错误直接返回
        return result
    
    # 重试耗尽
    return VideoGenerationResult(
        success=False,
        task_id="",
        error_message=f"Failed after {max_retries} attempts"
    )
```

## 性能优化

### 并发控制

- 默认最大并发: 5 个任务
- 可通过 `VIDEOCLAW_MAX_CONCURRENT` 环境变量调整
- 使用 asyncio.Semaphore 实现

### 超时设置

- 默认超时: 300 秒 (5 分钟)
- 可通过 `VIDEOCLAW_TASK_TIMEOUT` 环境变量调整
- 超时后自动清理进程
