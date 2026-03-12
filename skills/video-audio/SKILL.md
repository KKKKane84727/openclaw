---
name: video-audio
description: 音频生成技能 - 生成 TTS 语音、音效和背景音乐。用于为视频片段添加音频层，与 VoiceWeaver 协作完成音频合成。
version: 1.0.0
---

# video-audio - 音频生成

## 概述

生成 TTS 语音、音效和背景音乐。为视频片段添加完整的音频层，与 VoiceWeaver 系统协作完成音频合成。

## 使用场景

- 为视频片段生成角色配音 (TTS)
- 添加环境音效
- 生成背景音乐
- 与视频片段同步音频

## 使用方式

### 通过 VideoClaw CLI

```bash
videoclaw audio --project my-project
```

### 通过 Cartooner API

```python
from src.services.videoclaw import VideoClawClient

client = VideoClawClient()
result = await client.generate_audio(project_name="my-project")
```

## 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `--project, -p` | string | 是 | 项目名称 |

## 前置条件

需要先完成 `video:i2v`，即视频片段已生成。

## 与 VoiceWeaver 的协作

### 职责划分

| 系统 | 职责 |
|------|------|
| VoiceWeaver | 角色配音 (TTS)、音色管理、情感表达 |
| video-audio | 音效、背景音乐、音频混合 |

### 工作流程

```
1. VoiceWeaver 生成角色配音
   ↓
2. video-audio 生成音效和背景音乐
   ↓
3. video-audio 混合所有音频层
   ↓
4. video-merge 将音频与视频合并
```

### 数据交换

VoiceWeaver 输出:
```json
{
  "character_voices": [
    {
      "character": "主角",
      "voice_file": "hero_voice.mp3",
      "timestamps": [0.0, 3.5, 8.2]
    }
  ]
}
```

video-audio 读取 VoiceWeaver 输出，添加:
- 环境音效 (根据场景)
- 背景音乐 (根据情绪)
- 转场音效

## 音频层结构

### 1. 对话层 (Voice)

- 来源: VoiceWeaver
- 格式: MP3
- 通道: 单声道或立体声

### 2. 音效层 (SFX)

- 环境音: 根据场景类型 (室内、室外、科幻等)
- 动作音: 脚步声、物体碰撞等
- 转场音: 场景切换音效

### 3. 音乐层 (BGM)

- 情绪匹配: 根据场景情绪选择
- 音量控制: 对话时降低，无对话时提升
- 循环点: 支持无缝循环

## PM 回调点

### 音频审核

以下情况触发人工确认:

1. **音量平衡**: 自动检测音量是否平衡
2. **音质问题**: 检测到音质异常
3. **情绪匹配**: BGM 与场景情绪不符

### 确认流程

```python
# VFX Director 在音频生成前确认
async def confirm_audio_generation(project_name: str) -> bool:
    # 检查 VoiceWeaver 输出是否就绪
    if not voice_weaver.is_ready(project_name):
        return False
    
    # 获取音频配置
    config = get_audio_config(project_name)
    
    # 关键项目触发确认
    if config["is_critical_scene"]:
        return await request_human_approval(
            f"请确认音频配置: {config}"
        )
    
    return True
```

## 配置格式

### 音频配置文件

```json
{
  "project": "my-project",
  "audio_layers": {
    "voice": {
      "source": "voiceweaver_output",
      "volume": 1.0
    },
    "sfx": {
      "environment": "cyberpunk_city",
      "actions": ["footsteps", "door_open"],
      "volume": 0.6
    },
    "bgm": {
      "mood": "tense",
      "tempo": "medium",
      "volume": 0.4,
      "ducking": true
    }
  },
  "sync_points": [
    {"time": 0.0, "event": "scene_start"},
    {"time": 3.5, "event": "dialogue_start"},
    {"time": 8.2, "event": "action_peak"}
  ]
}
```

## 错误处理

| 错误类型 | 处理方式 |
|----------|----------|
| VoiceWeaver 输出缺失 | 等待或跳过语音层 |
| 音效文件缺失 | 使用默认音效或跳过 |
| 音频混合失败 | 返回分层音频供手动混合 |

## 示例

```python
# 完整音频生成流程
async def generate_full_audio(project_name: str):
    client = VideoClawClient()
    
    # 1. 检查前置条件
    video_result = check_video_completion(project_name)
    if not video_result.ready:
        raise ValueError("Video generation not complete")
    
    # 2. 获取 VoiceWeaver 输出
    voice_config = load_voiceweaver_config(project_name)
    
    # 3. 生成音频
    result = await client.generate_audio(project_name)
    
    if result.success:
        print(f"音频已生成: {result.output_path}")
        
        # 4. 验证音频时长与视频匹配
        audio_duration = get_audio_duration(result.output_path)
        video_duration = get_video_duration(video_result.output_path)
        
        if abs(audio_duration - video_duration) > 0.5:
            logger.warning(f"音频时长 ({audio_duration}) 与视频时长 ({video_duration}) 不匹配")
    else:
        print(f"音频生成失败: {result.error_message}")
```
