---
name: video-merge
description: 视频合并技能 - 合并视频片段，添加音频，生成最终视频。作为视频制作流程的最后一步，输出成品 MP4。
version: 1.0.0
---

# video-merge - 视频合并

## 概述

合并视频片段，添加音频，生成最终视频。这是视频制作流程的最后一步，负责将所有分镜视频片段和音频层合并为成品 MP4。

## 使用场景

- 合并多个分镜视频片段
- 添加音频轨道
- 添加转场效果
- 输出最终成品视频

## 使用方式

### 通过 VideoClaw CLI

```bash
videoclaw merge --project my-project
```

### 通过 Cartooner API

```python
from src.services.videoclaw import VideoClawClient

client = VideoClawClient()
result = await client.merge_videos(project_name="my-project")
```

## 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `--project, -p` | string | 是 | 项目名称 |

## 前置条件

需要先完成 `video:audio`，即音频已生成。

## 片段拼接工作流

### 输入文件结构

```
data/output/my-project/
├── frame_01.mp4      # 分镜 1 视频
├── frame_02.mp4      # 分镜 2 视频
├── frame_03.mp4      # 分镜 3 视频
├── frame_04.mp4      # 分镜 4 视频
├── frame_05.mp4      # 分镜 5 视频
├── frame_06.mp4      # 分镜 6 视频
└── audio.mp3         # 合并后的音频
```

### 合并流程

```python
async def merge_project_videos(project_name: str) -> VideoGenerationResult:
    """
    合并项目视频
    
    流程:
    1. 收集所有分镜视频片段
    2. 按顺序排列
    3. 添加转场效果
    4. 合并音频轨道
    5. 输出最终视频
    """
    client = VideoClawClient()
    
    # 检查前置条件
    if not check_audio_completion(project_name):
        return VideoGenerationResult(
            success=False,
            task_id="",
            error_message="Audio generation not complete"
        )
    
    # 执行合并
    result = await client.merge_videos(project_name)
    
    return result
```

## 转场效果

### 支持的转场类型

| 转场 | 说明 | 适用场景 |
|------|------|----------|
| cut | 硬切 | 快节奏、动作场景 |
| dissolve | 叠化 | 时间流逝、回忆 |
| fade | 淡入淡出 | 场景开始/结束 |
| wipe | 划像 | 对比、并列 |

### 转场配置

```json
{
  "transitions": [
    {"from": 1, "to": 2, "type": "cut", "duration": 0},
    {"from": 2, "to": 3, "type": "dissolve", "duration": 0.5},
    {"from": 3, "to": 4, "type": "cut", "duration": 0},
    {"from": 4, "to": 5, "type": "fade", "duration": 1.0},
    {"from": 5, "to": 6, "type": "cut", "duration": 0}
  ]
}
```

## 音频同步

### 同步策略

1. **时间码对齐**: 使用视频片段的时间码对齐音频
2. **节拍同步**: BGM 与画面节拍对齐 (可选)
3. **对话同步**: 确保对话与口型/动作同步

### 音量控制

```json
{
  "audio_mix": {
    "voice": {"volume": 1.0, "ducking": false},
    "sfx": {"volume": 0.6, "ducking": false},
    "bgm": {"volume": 0.4, "ducking": true, "ducking_level": 0.2}
  }
}
```

## 输出规范

### 视频规格

| 参数 | 默认值 | 说明 |
|------|--------|------|
| 格式 | MP4 | H.264 编码 |
| 分辨率 | 1280x720 | 可配置 |
| 帧率 | 30fps | 可配置 |
| 码率 | 5Mbps | 可配置 |

### 文件命名

```
{project_name}_final.mp4
{project_name}_final_{timestamp}.mp4  # 带时间戳版本
```

## PM 回调点

### 最终审核

合并前触发最终审核:

1. **片段完整性**: 确认所有分镜片段已生成
2. **音频完整性**: 确认音频层已生成
3. **时长检查**: 确认总时长符合预期

### 确认流程

```python
async def confirm_final_merge(project_name: str) -> bool:
    """确认最终合并"""
    
    # 收集项目信息
    info = {
        "video_clips": count_video_clips(project_name),
        "total_duration": calculate_total_duration(project_name),
        "audio_ready": check_audio_completion(project_name),
        "transitions": get_transition_config(project_name)
    }
    
    # 关键项目触发确认
    if is_critical_project(project_name):
        return await request_human_approval(
            f"请确认最终视频配置:\n"
            f"- 视频片段数: {info['video_clips']}\n"
            f"- 总时长: {info['total_duration']}s\n"
            f"- 音频就绪: {info['audio_ready']}\n"
            f"- 转场配置: {info['transitions']}"
        )
    
    return True
```

## 错误处理

| 错误类型 | 处理方式 |
|----------|----------|
| 视频片段缺失 | 使用占位片段或报错 |
| 音频文件缺失 | 生成无声视频或报错 |
| 编码失败 | 尝试备用编码参数 |
| 磁盘空间不足 | 提前检查并报错 |

## 示例

```python
# 完整合并流程
async def finalize_video_project(project_name: str):
    """完成视频项目"""
    client = VideoClawClient()
    
    # 1. 检查所有前置条件
    checks = {
        "videos": check_video_completion(project_name),
        "audio": check_audio_completion(project_name),
    }
    
    if not all(checks.values()):
        missing = [k for k, v in checks.items() if not v]
        raise ValueError(f"前置条件未满足: {', '.join(missing)}")
    
    # 2. 最终确认
    if not await confirm_final_merge(project_name):
        print("合并已取消")
        return
    
    # 3. 执行合并
    result = await client.merge_videos(project_name)
    
    if result.success:
        print(f"✅ 最终视频已生成: {result.output_path}")
        
        # 4. 验证输出
        duration = get_video_duration(result.output_path)
        file_size = get_file_size(result.output_path)
        
        print(f"   时长: {duration}s")
        print(f"   大小: {file_size}MB")
        
        # 5. 推送到存储
        await upload_to_storage(result.output_path)
    else:
        print(f"❌ 合并失败: {result.error_message}")
```

## 性能优化

### 分段合并策略

对于大量片段，采用分段合并:

```python
async def merge_in_batches(
    client: VideoClawClient,
    project_name: str,
    batch_size: int = 10
) -> VideoGenerationResult:
    """分批合并视频"""
    
    clips = get_video_clips(project_name)
    
    if len(clips) <= batch_size:
        return await client.merge_videos(project_name)
    
    # 分批合并
    batches = [clips[i:i+batch_size] for i in range(0, len(clips), batch_size)]
    batch_outputs = []
    
    for i, batch in enumerate(batches):
        batch_project = f"{project_name}_batch_{i}"
        result = await client.merge_videos(batch_project)
        batch_outputs.append(result.output_path)
    
    # 最终合并
    return await client.merge_videos(project_name)
```

### 硬件加速

- 使用 GPU 加速视频编码 (如果可用)
- 多线程处理音频混合
