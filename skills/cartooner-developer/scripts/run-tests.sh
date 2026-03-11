#!/bin/bash
# 运行 Cartooner 测试

cd /Users/k/coding/cartooner || exit 1

# 检查虚拟环境
if [ -f "venv/bin/activate" ]; then
    source venv/bin/activate
fi

echo "🧪 运行后端测试..."
pytest "$@"
