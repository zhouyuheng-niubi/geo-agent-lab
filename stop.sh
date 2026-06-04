#!/bin/bash
# ============================================
# GEO Agent 管理系统 - 一键停止
# ============================================

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
PID_DIR="$PROJECT_DIR/.pids"

BACKEND_PORT=42580
FRONTEND_PORT=42581

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo ""
echo -e "${CYAN}========================================${NC}"
echo -e "${CYAN}  GEO Agent 管理系统 - 停止中...${NC}"
echo -e "${CYAN}========================================${NC}"
echo ""

STOPPED=0

# --- 通过 PID 文件停止 ---
if [ -f "$PID_DIR/backend.pid" ]; then
    PID=$(cat "$PID_DIR/backend.pid")
    if kill "$PID" 2>/dev/null; then
        echo -e "${GREEN}  [后端] 已停止 (PID: $PID)${NC}"
        STOPPED=$((STOPPED + 1))
    fi
    rm -f "$PID_DIR/backend.pid"
fi

if [ -f "$PID_DIR/frontend.pid" ]; then
    PID=$(cat "$PID_DIR/frontend.pid")
    if kill "$PID" 2>/dev/null; then
        echo -e "${GREEN}  [前端] 已停止 (PID: $PID)${NC}"
        STOPPED=$((STOPPED + 1))
    fi
    rm -f "$PID_DIR/frontend.pid"
fi

# --- 通过端口号兜底清理 ---
BACKEND_PIDS=$(lsof -ti:$BACKEND_PORT 2>/dev/null || true)
if [ -n "$BACKEND_PIDS" ]; then
    echo "$BACKEND_PIDS" | xargs kill -9 2>/dev/null
    echo -e "${YELLOW}  [后端] 已强制清理端口 $BACKEND_PORT 上的进程${NC}"
    STOPPED=$((STOPPED + 1))
fi

FRONTEND_PIDS=$(lsof -ti:$FRONTEND_PORT 2>/dev/null || true)
if [ -n "$FRONTEND_PIDS" ]; then
    echo "$FRONTEND_PIDS" | xargs kill -9 2>/dev/null
    echo -e "${YELLOW}  [前端] 已强制清理端口 $FRONTEND_PORT 上的进程${NC}"
    STOPPED=$((STOPPED + 1))
fi

if [ "$STOPPED" -eq 0 ]; then
    echo -e "${YELLOW}  没有发现正在运行的 GEO Agent 服务${NC}"
fi

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  GEO Agent 已停止${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "  ${YELLOW}提示: Docker 中的 PostgreSQL 和 Redis 仍在运行${NC}"
echo -e "  ${YELLOW}如需停止数据库: docker stop geoagent-postgres geoagent-redis${NC}"
echo ""
