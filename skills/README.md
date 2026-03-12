# OpenClaw Skills 目录

> **定位声明**：此目录存放 **OpenClaw Agent 运行时调用的业务领域 Skills**。这些 Skills 是 OpenClaw 与外部系统交互的能力扩展。

---

## 目录定位

`openclaw/skills/` 是 **OpenClaw Agent 的工具箱**，用于在运行时执行具体的业务任务。

### 与 `.agent/skills/` 的区别

| 维度         | `openclaw/skills/` (此目录) | `.agent/skills/` (AI编码助手) |
| ------------ | --------------------------- | ----------------------------- |
| **使用者**   | OpenClaw Agent (运行时)     | Claude Code AI 编码助手       |
| **用途**     | 执行业务任务                | 辅助软件开发                  |
| **调用时机** | 运行时响应用户指令          | 开发时编写代码                |
| **示例**     | `spotify-player` 播放音乐   | `component-scaffold` 生成组件 |

---

## Skills 分类

### 1. 外部服务集成 (50+个)

与第三方平台和服务集成的 Skills。

| Skill             | 功能           | 依赖               |
| ----------------- | -------------- | ------------------ |
| `1password`       | 密码管理       | 1Password CLI      |
| `apple-notes`     | Apple 备忘录   | macOS              |
| `apple-reminders` | Apple 提醒事项 | macOS              |
| `bear-notes`      | Bear 笔记      | macOS              |
| `blucli`          | 蓝牙控制       | macOS              |
| `bluebubbles`     | iMessage 集成  | BlueBubbles Server |
| `discord`         | Discord 消息   | Discord API        |
| `github`          | GitHub 操作    | GitHub CLI         |
| `gh-issues`       | GitHub Issues  | GitHub CLI         |
| `spotify-player`  | Spotify 控制   | Spotify API        |
| `slack`           | Slack 集成     | Slack API          |
| `things-mac`      | Things 3       | macOS              |
| `trello`          | Trello 看板    | Trello API         |
| `obsidian`        | Obsidian 笔记  | Obsidian API       |
| `notion`          | Notion 工作区  | Notion API         |
| ...               | ...            | ...                |

### 2. 媒体与创作 (10+个)

音视频处理和生成相关的 Skills。

| Skill                | 功能             | 依赖            |
| -------------------- | ---------------- | --------------- |
| `canvas`             | 画布操作         | Canvas API      |
| `camsnap`            | 摄像头快照       | ffmpeg          |
| `gifgrep`            | GIF 搜索         | Giphy API       |
| `openai-image-gen`   | DALL-E 图像生成  | OpenAI API      |
| `nano-banana-pro`    | Nano Banana 图像 | Nano Banana API |
| `openai-whisper`     | 本地语音转录     | Whisper         |
| `openai-whisper-api` | API 语音转录     | OpenAI API      |
| `sherpa-onnx-tts`    | 本地 TTS         | Sherpa ONNX     |
| `video-frames`       | 视频帧提取       | ffmpeg          |
| `voice-call`         | 语音通话         | VOIP Stack      |

### 3. 系统与工具 (15+个)

系统操作和开发工具相关的 Skills。

| Skill          | 功能           | 依赖         |
| -------------- | -------------- | ------------ |
| `blogwatcher`  | 博客监控       | RSS          |
| `clawhub`      | OpenClaw 中心  | OpenClaw API |
| `camsnap`      | 摄像头控制     | macOS        |
| `eightctl`     | 8位控制台      | -            |
| `gemini`       | Google Gemini  | Google API   |
| `gog`          | GOG 游戏平台   | GOG API      |
| `goplaces`     | 地点搜索       | Maps API     |
| `healthcheck`  | 健康检查       | HTTP         |
| `himalaya`     | 邮件客户端     | Himalaya CLI |
| `imsg`         | iMessage       | macOS        |
| `mcporter`     | Minecraft 端口 | Minecraft    |
| `model-usage`  | 模型用量统计   | OpenClaw API |
| `nano-pdf`     | PDF 处理       | PDF Toolkit  |
| `ordercli`     | 订单 CLI       | -            |
| `oracle`       | Oracle 数据库  | Oracle       |
| `peekaboo`     | 图像处理       | -            |
| `sag`          | SAG 工具       | -            |
| `session-logs` | 会话日志       | OpenClaw     |
| `slack`        | Slack 集成     | Slack API    |
| `songsee`      | 歌曲搜索       | Music API    |
| `sonoscli`     | Sonos 控制     | Sonos API    |
| `summarize`    | 文本摘要       | LLM          |
| `tmux`         | Tmux 控制      | tmux         |
| `trello`       | Trello 看板    | Trello API   |
| `wacli`        | WA CLI         | -            |
| `weather`      | 天气查询       | Weather API  |
| `xurl`         | URL 处理       | -            |
| `coding-agent` | 编码 Agent     | OpenClaw     |

### 4. 核心联动 Skills

与 Cartooner 工作台的联动技能。

| Skill               | 功能                     | 依赖                 |
| ------------------- | ------------------------ | -------------------- |
| `cartooner-artisan` | 生成并落盘共享工作区资产 | `~/cartooner-shared` |

### 5. Creative Skills 持久化模式

Cartooner 创作链路相关的 Skills 已切换到统一的 shared workspace 持久化模式：

- `script-writing-expert`
- `art-director-expert`
- `storyboard-expert`
- `cartooner-artisan`

这类 Skill 现在遵循同一原则：

1. `SKILL.md` 只保留触发场景、输入契约、helper 调用示例和硬规则。
2. 最终写入不再由模型手工拼路径、写 `_meta.json`、维护 `_current`。
3. 最终落盘统一交给 Skill 自带的 `scripts/write_*_asset.mjs`。
4. 所有共享目录都从 `~/cartooner-shared/paths.json` 解析。

公共写入库位于：

```text
skills/_shared/cartooner-shared-writer/
```

当前 helper 映射如下：

| Skill                   | Local writer helper                  | 目标工作区                             |
| ----------------------- | ------------------------------------ | -------------------------------------- |
| `script-writing-expert` | `scripts/write_script_asset.mjs`     | `narrative/script/`                    |
| `art-director-expert`   | `scripts/write_character_asset.mjs`  | `characters/`                          |
| `storyboard-expert`     | `scripts/write_storyboard_asset.mjs` | `storyboard/static/` 或 `_draft/`      |
| `cartooner-artisan`     | `scripts/write_artisan_asset.mjs`    | `audio/`、`visual-dev/`、`production/` |

实现约束：

- shared writer helper 负责版本目录、原子写入、metadata/manifest 和 `_current`。
- creative `SKILL.md` 不再重复描述低层文件系统协议细节。
- 若需要新增 Cartooner 创作 Skill，优先复用 `skills/_shared/cartooner-shared-writer/`，不要再把最终持久化逻辑写回纯 prompt 文档。

---

## 从 `.agent/skills/` 迁移而来的 Skills

以下 Skills 原本错误地存放在 `.agent/skills/`，现已迁移至此目录：

| Skill                   | 迁移日期   | 原位置                                | 说明         |
| ----------------------- | ---------- | ------------------------------------- | ------------ |
| `video-t2i`             | 2026-03-11 | `.agent/skills/video-t2i`             | 文生图技能   |
| `video-i2v`             | 2026-03-11 | `.agent/skills/video-i2v`             | 图生视频技能 |
| `video-i2i`             | 2026-03-11 | `.agent/skills/video-i2i`             | 图生图技能   |
| `video-audio`           | 2026-03-11 | `.agent/skills/video-audio`           | 音频处理技能 |
| `video-merge`           | 2026-03-11 | `.agent/skills/video-merge`           | 视频合并技能 |
| `storyboard-expert`     | 2026-03-11 | `.agent/skills/storyboard-expert`     | 故事板专家   |
| `script-writing-expert` | 2026-03-11 | `.agent/skills/script-writing-expert` | 剧本写作专家 |
| `art-director-expert`   | 2026-03-11 | `.agent/skills/art-director-expert`   | 艺术指导专家 |
| `copywriting-workflow`  | 2026-03-11 | `.agent/skills/copywriting-workflow`  | 文案工作流   |

### 迁移原因

这些 Skills 被错误地归类为 AI 编码助手的开发工具，但实际上：

1. **使用方不同**：它们是 **OpenClaw Agent** 运行时调用的，不是给我（Claude Code 编码助手）用的
2. **调用时机不同**：它们在 **运行时** 响应用户指令，不是在 **开发时** 编写代码
3. **职责边界**：`.agent/skills/` 应该只包含辅助软件开发的工具，而非业务功能

---

## 新增 Skill 指南

### 审查清单

在向此目录添加新 Skill 前，确认：

- [ ] 此 Skill 是 **OpenClaw Agent 运行时** 调用的
- [ ] 此 Skill 执行 **具体的业务功能**（而非辅助开发）
- [ ] 此 Skill 需要 **与外部系统交互**（API、CLI、服务）
- [ ] 此 Skill 不适用于 `.agent/skills/`（纯开发工具）

### 目录结构

```
openclaw/skills/
└── your-skill/
    ├── SKILL.md          # 必需：技能定义文档
    ├── scripts/          # 可选：可执行脚本
    ├── references/       # 可选：参考文档
    └── assets/           # 可选：资源文件
```

### SKILL.md 模板

```yaml
---
name: your-skill
description: |
  简要描述此 Skill 的功能。
  说明触发条件和使用场景。
---

# Your Skill

## 概述

详细描述此 Skill 的功能、用途和工作原理。

## 使用场景

- 场景 1：...
- 场景 2：...

## 使用方式

### 通过 OpenClaw

```

@your-skill 参数

````

### 直接调用

```bash
# 如果有脚本
openclaw skills:run your-skill --args
````

## 参数

| 参数       | 类型   | 必填 | 说明     |
| ---------- | ------ | ---- | -------- |
| `--param1` | string | 是   | 参数说明 |

## 依赖

- 外部服务：XXX API
- 工具：xxx-cli
- 环境变量：XXX_TOKEN

## 输出

描述 Skill 的输出格式和内容。

## 错误处理

| 错误类型 | 处理方式        |
| -------- | --------------- |
| API 失败 | 重试 3 次后报错 |
| 参数缺失 | 返回使用说明    |

## 安全注意事项

- 不记录敏感信息
- token 存储在系统 keychain

## 示例

### 示例 1：基本用法

```
@your-skill --param1="value"
```

### 示例 2：复杂场景

```
@your-skill --param1="value" --param2="value2"
```

## 变更日志

### v1.0.0 (YYYY-MM-DD)

- 初始版本
- 功能：...

```

---

## 相关文档

- `../.agent/skills/README.md` - AI 编码助手开发工具 Skills 目录
- `../../CLAUDE.md` - 工作区全局规则
- `../../docs/` - OpenClaw 文档
```
