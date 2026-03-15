# OpenClaw 常用功能说明书

> 🦞 OpenClaw - 个人 AI 助手快速入门指南

---

## 目录

1. [简介](#1-简介)
2. [快速入门](#2-快速入门)
3. [常用 CLI 命令](#3-常用-cli-命令)
4. [配置文件详解](#4-配置文件详解)
5. [聊天命令与工作流](#5-聊天命令与工作流)
6. [常见问题](#6-常见问题)

---

## 1. 简介

OpenClaw 是一个运行在你设备上的个人 AI 助手，可以通过 WhatsApp、Telegram、Slack、Discord、iMessage 等多种渠道与你对话。

### 核心功能

- **多渠道支持**：支持 20+ 种即时通讯平台
- **本地优先**：Gateway 运行在本地，数据完全可控
- **Agent 调度**：支持多种 AI Agent（Pi、Claude、Codex 等）
- **技能扩展**：通过 Skills 系统扩展功能
- **语音对话**：支持 Voice Wake 和 Talk Mode
- **Canvas 可视化**：支持 AI 驱动的视觉工作区

---

## 2. 快速入门

### 2.1 前置要求

- Node.js >= 22.16.0
- pnpm 或 npm
- 至少一个 AI 模型提供商（OpenAI、Anthropic 等）

### 2.2 安装

```bash
# 使用 npm 全局安装
npm install -g openclaw@latest

# 或使用 pnpm
pnpm add -g openclaw@latest
```

### 2.3 初始化配置

使用向导完成设置：

```bash
openclaw onboard --install-daemon
```

这个命令会：

- 引导你配置模型提供商
- 设置工作区目录
- 安装守护进程（可选）

### 2.4 启动 Gateway

```bash
# 启动 Gateway（默认端口 18789）
openclaw gateway --port 18789 --verbose

# 开发模式（带自动重载）
cd /Users/k/coding/openclaw && pnpm gateway:watch
```

### 2.5 测试 Agent

```bash
# 直接与 Agent 对话
openclaw agent --message "你好，请介绍一下你自己" --thinking high
```

---

## 3. 常用 CLI 命令

### 3.1 核心命令

| 命令               | 说明           | 示例                                |
| ------------------ | -------------- | ----------------------------------- |
| `openclaw onboard` | 初始化配置向导 | `openclaw onboard --install-daemon` |
| `openclaw gateway` | 启动 Gateway   | `openclaw gateway --port 18789`     |
| `openclaw agent`   | 与 Agent 对话  | `openclaw agent --message "任务"`   |
| `openclaw status`  | 检查状态       | `openclaw status --all`             |
| `openclaw doctor`  | 诊断问题       | `openclaw doctor`                   |

### 3.2 Gateway 管理

```bash
# 启动 Gateway（verbose 模式）
openclaw gateway --port 18789 --verbose

# 在项目中开发模式运行
cd /Users/k/coding/openclaw
pnpm gateway:watch

# 查看 Gateway 健康状态
openclaw health --json
```

### 3.3 Agent 交互

```bash
# 发送消息给 Agent
openclaw agent --message "帮我写一个 Python 脚本"

# 设置思考级别
openclaw agent --message "深度分析这个问题" --thinking high

# RPC 模式（JSON 输出）
openclaw agent --mode rpc --json --message "处理这个任务"
```

### 3.4 状态与诊断

```bash
# 查看本地状态
openclaw status

# 完整诊断
openclaw status --all

# 深度检查（包含渠道健康）
openclaw status --deep

# 运行诊断
openclaw doctor
```

### 3.5 会话管理

```bash
# 清理会话（预览）
openclaw sessions cleanup --dry-run

# 执行清理
openclaw sessions cleanup --enforce
```

### 3.6 渠道登录

```bash
# 登录渠道（显示 QR 码）
openclaw channels login
```

---

## 4. 配置文件详解

### 4.1 配置文件位置

- 主要配置：`~/.openclaw/openclaw.json`（JSON5 格式）
- 工作区目录：`~/.openclaw/workspace/`
- 会话数据：`~/.openclaw/agents/{agentId}/sessions/`

### 4.2 最小配置示例

```json5
{
  agent: {
    model: "anthropic/claude-sonnet-4-6",
    workspace: "~/.openclaw/workspace",
  },
}
```

### 4.3 常用配置项

#### 模型配置

```json5
{
  agent: {
    model: {
      primary: "anthropic/claude-sonnet-4-6",
      // 可选：备用模型
      fallback: ["openai/gpt-4o"],
    },
  },
}
```

#### Gateway 配置

```json5
{
  gateway: {
    host: "127.0.0.1",
    port: 18789,
    // Tailscale 配置（可选）
    tailscale: {
      mode: "off", // off | serve | funnel
    },
  },
}
```

#### 会话配置

```json5
{
  session: {
    scope: "per-sender",
    resetTriggers: ["/new", "/reset"],
    reset: {
      mode: "daily",
      atHour: 4,
    },
    // 线程绑定
    threadBindings: {
      enabled: true,
      idleHours: 24,
      maxAgeHours: 168, // 7天
    },
  },
}
```

#### ACP 配置（当前项目使用）

```yaml
acp:
  enabled: true
  dispatch:
    enabled: true
  backend: "acpx"
  defaultAgent: "codex"
  allowedAgents: ["pi", "claude", "codex", "opencode", "gemini", "kimi"]
  maxConcurrentSessions: 8
```

#### Agent 列表配置

```yaml
agents:
  defaults:
    model:
      primary: "anthropic/claude-sonnet-4-6"
  list:
    - id: "codex"
      name: "Codex"
      runtime:
        type: "acp"
        acp:
          agent: "codex"
          backend: "acpx"
          mode: "persistent"
    - id: "claude"
      name: "Claude"
      runtime:
        type: "acp"
        acp:
          agent: "claude"
          backend: "acpx"
          mode: "persistent"
```

---

## 5. 聊天命令与工作流

### 5.1 常用聊天命令

在聊天中发送以下命令：

| 命令                 | 说明                                              |
| -------------------- | ------------------------------------------------- | -------------------------- | -------------- |
| `/status`            | 查看会话状态（模型、token 使用情况）              |
| `/new` 或 `/reset`   | 重置会话                                          |
| `/compact`           | 压缩会话上下文                                    |
| `/think <level>`     | 设置思考级别（off/minimal/low/medium/high/xhigh） |
| `/verbose on         | off`                                              | 切换详细输出               |
| `/usage off          | tokens                                            | full`                      | 切换使用量显示 |
| `/restart`           | 重启 Gateway（群组中仅限所有者）                  |
| `/activation mention | always`                                           | 群组激活模式切换（仅群组） |

### 5.2 工作区文件

OpenClaw 从工作区读取配置文件：

```
~/.openclaw/workspace/
├── AGENTS.md      # Agent 配置
├── SOUL.md        # 个性设定
├── TOOLS.md       # 工具定义
├── IDENTITY.md    # 身份设定
├── USER.md        # 用户信息
├── HEARTBEAT.md   # 心跳任务
├── BOOTSTRAP.md   # 引导文件（仅首次创建）
└── skills/        # 自定义技能
    └── my-skill/
        └── SKILL.md
```

### 5.3 常见工作流

#### 工作流 1：日常对话

1. 启动 Gateway：`openclaw gateway`
2. 通过你喜欢的渠道（WhatsApp/Telegram 等）发送消息
3. 使用 `/status` 查看状态，使用 `/new` 开启新会话

#### 工作流 2：开发模式

```bash
cd /Users/k/coding/openclaw

# 启动带自动重载的 Gateway
pnpm gateway:watch

# 在另一个终端测试
pnpm openclaw agent --message "测试"
```

#### 工作流 3：使用技能

1. 在工作区创建技能目录：`~/.openclaw/workspace/skills/my-skill/`
2. 编写 `SKILL.md`
3. 重启 Gateway 加载技能

---

## 6. 常见问题

### Q: Gateway 启动失败怎么办？

A: 运行 `openclaw doctor` 诊断问题，检查端口 18789 是否被占用。

### Q: 如何查看日志？

A: 日志默认位于 `/tmp/openclaw/openclaw-YYYY-MM-DD.log`

### Q: 如何更新 OpenClaw？

```bash
openclaw update --channel stable
```

### Q: 会话数据在哪里？

A: 会话数据存储在 `~/.openclaw/agents/{agentId}/sessions/`

### Q: 如何重置所有配置？

```bash
openclaw reset
```

---

## 附录：快速参考卡片

### 启动命令速查

```bash
# 1. 启动 OpenClaw Gateway
cd /Users/k/coding/openclaw && pnpm dev

# 2. 测试 Agent
pnpm openclaw agent --message "你好"

# 3. 查看状态
pnpm openclaw status
```

### 项目特定命令（本工作区）

```bash
# 进入 OpenClaw 目录
cd /Users/k/coding/openclaw

# 开发模式启动 Gateway
pnpm gateway:watch

# 使用本地编译的 openclaw
pnpm openclaw <command>
```

---

_文档版本：1.0 | 更新日期：2026-03-16_
