#!/bin/bash
# 运行类型检查

cd /Users/k/coding/cartooner || exit 1

# 检查虚拟环境
if [ -f "venv/bin/activate" ]; then
    source venv/bin/activate
fi

echo "🔍 运行类型检查..."
mypy src/
