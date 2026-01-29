#!/bin/bash
# OCTA 前端部署脚本
# 使用方法: bash deploy.sh

set -e

PORT=3000

echo "=== OCTA 前端部署 ==="

# 检查 serve 是否安装
if ! command -v serve &> /dev/null; then
    echo "正在安装 serve..."
    npm install -g serve
fi

# 停止已有的 serve 进程（如果有）
pkill -f "serve -s dist" 2>/dev/null || true

# 启动静态文件服务
echo "启动前端服务，端口: $PORT"
nohup serve -s dist -l $PORT > serve.log 2>&1 &

echo ""
echo "✅ 部署完成!"
echo "📱 访问地址: http://$(hostname -I 2>/dev/null | awk '{print $1}' || echo '服务器IP'):$PORT"
echo "📋 日志文件: serve.log"
echo ""
