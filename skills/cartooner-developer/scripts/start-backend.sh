#!/bin/bash
# 启动 Cartooner 后端服务

cd /Users/k/coding/cartooner || exit 1

# 检查虚拟环境
if [ -f "venv/bin/activate" ]; then
    source venv/bin/activate
fi

# 启动后端
echo "🚀 启动 Cartooner 后端服务 (端口 18321)..."
python -m uvicorn src.web.main_fastapi:final_app --port 18321 --reload
