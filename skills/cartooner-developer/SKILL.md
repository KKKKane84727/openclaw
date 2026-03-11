---
name: cartooner-developer
description: |
  Cartooner 项目开发助手。帮助开发 Cartooner 前端(React+Vite)和后端(FastAPI)代码，
  包括编写功能、调试、测试、UX 改进。当用户提到 Cartooner 开发、修改代码、调试问题、
  组件/API 开发时使用。
---

# Cartooner Developer

Cartooner 项目开发助手，覆盖前后端全栈开发场景。

## 项目结构

```
cartooner/
├── src/                    # 后端 (FastAPI)
│   ├── web/               # 路由和服务
│   ├── agents/            # Agent 逻辑
│   └── skills/            # 技能定义
├── apps/web/              # 前端 (React + Vite)
│   ├── src/components/    # React 组件
│   ├── src/store/         # Zustand 状态
│   └── src/api/           # API 客户端
└── tests/                 # 测试
```

## 可用脚本

使用 `scripts/` 目录执行常用操作：

| 脚本                        | 用途                      |
| --------------------------- | ------------------------- |
| `scripts/start-backend.sh`  | 启动后端服务 (端口 18321) |
| `scripts/start-frontend.sh` | 启动前端开发服务器        |
| `scripts/run-tests.sh`      | 运行 pytest 测试          |
| `scripts/check-types.sh`    | 运行 mypy 类型检查        |

## 开发工作流

### 代码编写

- 读取现有代码理解上下文
- 后端：Pydantic v2 模型，FastAPI 路由
- 前端：React 函数组件，Zustand 状态管理

### 调试流程

- 查看日志定位问题
- 检查前后端 API 契约
- 验证数据流和状态变更

### 测试要求

- 新功能必须包含测试
- 后端：pytest + pytest-asyncio
- 前端：Vitest

## UX 原则

1. **可视化反馈** - 操作有进度指示
2. **即时响应** - 异步操作返回 job_id
3. **错误友好** - 清晰错误和重试选项
4. **状态可见** - 任务状态全程可见

## 异步任务标准返回

```json
{
  "job_id": "uuid",
  "status": "processing|completed|failed",
  "progress": 0.5,
  "result": {},
  "error": "string"
}
```

## 常用路径

- **后端路由**: `src/web/routers/`
- **业务逻辑**: `src/web/services/`
- **前端组件**: `apps/web/src/components/`
- **状态管理**: `apps/web/src/store/`
- **数据库**: `storage/electron_data/database/cartooner.db`

## 示例

### 创建组件

```
@cartooner-developer 创建 StoryboardCard 组件，
路径 apps/web/src/components/storyboard/StoryboardCard.tsx
```

### 调试 API

```
@cartooner-developer 调试 src/web/routers/script_router.py
create_script 接口返回 500 错误
```

### 添加测试

```
@cartooner-developer 为 src/services/script_service.py 添加单元测试
```

## 错误处理

| 错误类型     | 处理方式                               |
| ------------ | -------------------------------------- |
| 后端启动失败 | 检查端口 18321 是否被占用              |
| 前端构建错误 | 检查 node_modules 是否需要更新         |
| 测试失败     | 查看具体失败用例和错误堆栈             |
| 类型检查失败 | 运行 `scripts/check-types.sh` 查看详情 |

## 依赖

- Python 3.11+, Node.js 20+
- pnpm (前端包管理)
- SQLite
