#!/bin/bash
# validate-commit.sh — 提交前验证只读文件
# 用途：检查是否尝试修改被审核点锁定的文件（配合 checkpoint-lock.sh/ps1）
# 注意：Windows NTFS 上 [ ! -w "$FILE" ] 可能不可靠，建议配合 PowerShell IsReadOnly 检查

set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

# 检查 staged 文件中是否有只读文件
READONLY_FILES=""
while IFS= read -r f; do
  [ -z "$f" ] && continue
  FULL_PATH="$PROJECT_ROOT/$f"
  if [ -f "$FULL_PATH" ] && [ ! -w "$FULL_PATH" ]; then
    READONLY_FILES="$READONLY_FILES\n  - $f"
  fi
done < <(git -C "$PROJECT_ROOT" diff --cached --name-only 2>/dev/null)

if [ -n "$READONLY_FILES" ]; then
  echo "⛔ 以下文件被审核点锁定（只读），不可提交："
  echo -e "$READONLY_FILES"
  echo ""
  echo "请先通过对应审核点，然后执行："
  echo "  # Unix:"
  echo "  bash .claude/hooks/checkpoint-lock.sh unlock <change-dir> <stage>"
  echo "  # Windows:"
  echo "  powershell .claude/hooks/checkpoint-lock.ps1 unlock <change-dir> <stage>"
  exit 1
fi

exit 0