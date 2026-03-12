#!/bin/bash
# OpenClaw 强制重启脚本
# 完全杀掉所有 OpenClaw 进程并重启 Gateway

set -e

echo "🦞 OpenClaw 重启脚本"
echo "===================="

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. 查找并停止 LaunchAgent（如果存在）
echo -e "${YELLOW}步骤 1: 停止 LaunchAgent...${NC}"
if launchctl list | grep -q "ai.openclaw.gateway"; then
    launchctl bootout gui/$UID ~/Library/LaunchAgents/ai.openclaw.gateway.plist 2>/dev/null || true
    echo -e "${GREEN}✓ LaunchAgent 已停止${NC}"
else
    echo "  LaunchAgent 未运行"
fi

# 2. 查找所有 OpenClaw 相关进程
echo -e "${YELLOW}步骤 2: 查找 OpenClaw 进程...${NC}"
PIDS=$(pgrep -f "openclaw|openclaw-gateway|node scripts/run-node.mjs gateway" || true)

if [ -n "$PIDS" ]; then
    echo "  发现进程: $PIDS"
    
    # 先尝试优雅停止
    echo -e "${YELLOW}步骤 3: 尝试优雅停止进程...${NC}"
    for PID in $PIDS; do
        kill $PID 2>/dev/null || true
    done
    
    # 等待 3 秒
    sleep 3
    
    # 检查是否还有残留进程
    REMAINING_PIDS=$(pgrep -f "openclaw|openclaw-gateway|node scripts/run-node.mjs gateway" || true)
    
    if [ -n "$REMAINING_PIDS" ]; then
        echo -e "${RED}  发现残留进程，强制杀死...${NC}"
        for PID in $REMAINING_PIDS; do
            kill -9 $PID 2>/dev/null || true
        done
        sleep 1
    fi
    
    echo -e "${GREEN}✓ 所有进程已停止${NC}"
else
    echo "  未发现运行中的进程"
fi

# 3. 清理端口占用
echo -e "${YELLOW}步骤 4: 检查端口 18789...${NC}"
PORT_PID=$(lsof -ti:18789 2>/dev/null || true)
if [ -n "$PORT_PID" ]; then
    echo "  端口被占用 (pid: $PORT_PID)，强制释放..."
    kill -9 $PORT_PID 2>/dev/null || true
    sleep 1
    echo -e "${GREEN}✓ 端口已释放${NC}"
else
    echo "  端口 18789 未被占用"
fi

# 4. 清理可能的锁文件
echo -e "${YELLOW}步骤 5: 清理锁文件...${NC}"
rm -f ~/.openclaw/gateway.lock 2>/dev/null || true
rm -f ~/.openclaw/agents/*/sessions/*.lock 2>/dev/null || true
echo -e "${GREEN}✓ 锁文件已清理${NC}"

# 5. 等待端口完全释放
echo -e "${YELLOW}步骤 6: 等待端口释放...${NC}"
for i in {1..5}; do
    if ! lsof -i:18789 >/dev/null 2>&1; then
        echo -e "${GREEN}✓ 端口 18789 已可用${NC}"
        break
    fi
    echo "  等待中... ($i/5)"
    sleep 1
done

# 6. 启动 Gateway
echo ""
echo -e "${GREEN}步骤 7: 启动 OpenClaw Gateway...${NC}"
echo "===================="
cd /Users/k/coding/openclaw

# 使用 exec 替换当前进程，让 Gateway 接管终端
exec pnpm dev gateway
