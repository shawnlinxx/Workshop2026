#!/bin/bash
# session-start.sh — 会话启动时加载上下文
# 用途：显示项目状态、待审核项、AI经验提醒

set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

echo "═══════════════════════════════════════════════════"
echo "  BattleCity OpenSpec — 会话启动"
echo "═══════════════════════════════════════════════════"

# 显示待审核变更数量
PENDING_FILE="$PROJECT_ROOT/doc/spec/待审核清单.md"
if [ -f "$PENDING_FILE" ]; then
  PENDING=$(grep -c "⏳" "$PENDING_FILE" 2>/dev/null || echo "0")
  echo "  待审核项：$PENDING"
fi

# 显示活跃变更
ACTIVE=$(find "$PROJECT_ROOT/doc/spec" -path "*/changes/*/proposal.md" -not -path "*/archive/*" 2>/dev/null | wc -l | tr -d ' ')
echo "  活跃变更：$ACTIVE"

# AI经验提醒
LESSONS="$PROJECT_ROOT/.claude/rules/ai-lessons.md"
if [ -f "$LESSONS" ] && [ "$(wc -l < "$LESSONS")" -gt 7 ]; then
  LESSON_COUNT=$(grep -c "^###" "$LESSONS" 2>/dev/null || echo "0")
  echo "  AI经验：已积累 $LESSON_COUNT 条（建议回顾 .claude/rules/ai-lessons.md）"
fi

echo "═══════════════════════════════════════════════════"
echo ""
echo "  可用命令："
echo "    /m-explore   探索需求（只读）"
echo "    /m-propose   创建提案 → 审核点A"
echo "    /m-design    技术设计 → 审核点B"
echo "    /m-task      任务+用例 → 审核点C/E"
echo "    /m-apply     代码实现 → 审核点D"
echo "    /m-test      测试验证"
echo "    /m-archive   归档变更"
echo ""
