#!/bin/bash
# checkpoint-lock.sh — 审核点文件锁管理
# 用途：根据审核点锁定/解锁变更目录内的文档文件，防止未审核就写入
#
# 用法：
#   bash checkpoint-lock.sh init <变更目录>              — 初始化锁（全部设为只读）
#   bash checkpoint-lock.sh unlock <变更目录> <审核点>    — 按审核点解锁对应文件
#   bash checkpoint-lock.sh re-lock <变更目录> <审核点>   — 需求变更：从该审核点起重新锁定下游（本点及之后全部）
#
# 审核点 → 文件映射：
#   unlock A → design.md             | re-lock A → design + tasks + test-cases + code-review
#   unlock B → tasks.md + test-cases | re-lock B → tasks + test-cases + code-review
#   unlock C → code-review.md        | re-lock C → code-review

set -euo pipefail

ACTION="${1:-}"
CHANGE_DIR="${2:-}"
CHECKPOINT="${3:-}"

if [[ -z "$ACTION" || -z "$CHANGE_DIR" ]]; then
  echo "Usage: checkpoint-lock.sh <init|unlock|re-lock> <变更目录> [审核点]" >&2
  exit 1
fi

if [[ ! -d "$CHANGE_DIR" ]]; then
  echo "Error: 变更目录不存在: $CHANGE_DIR" >&2
  exit 1
fi

lock_file() {
  local f="$CHANGE_DIR/$1"
  if [[ -f "$f" ]]; then
    chmod 444 "$f"
    echo "  🔒 locked: $1"
  fi
}

unlock_file() {
  local f="$CHANGE_DIR/$1"
  if [[ -f "$f" ]]; then
    chmod 644 "$f"
    echo "  🔓 unlocked: $1"
  else
    # 文件不存在时只打印提示，不报错（后续命令会创建）
    echo "  ⏭  not found (will be created): $1"
  fi
}

case "$ACTION" in
  init)
    echo "🔒 初始化文件锁: $CHANGE_DIR"
    lock_file "design.md"
    lock_file "tasks.md"
    lock_file "test-cases.md"
    lock_file "code-review.md"
    echo "✅ 锁定完成。审核点A通过后运行 unlock A 解锁 design.md。"
    ;;
  unlock)
    if [[ -z "$CHECKPOINT" ]]; then
      echo "Error: unlock 需要指定审核点 (A/B/C)" >&2
      exit 1
    fi
    echo "🔓 解锁审核点 $CHECKPOINT: $CHANGE_DIR"
    case "$CHECKPOINT" in
      A) unlock_file "design.md" ;;
      B) unlock_file "tasks.md"; unlock_file "test-cases.md" ;;
      C) unlock_file "code-review.md" ;;
      *)
        echo "Error: 未知审核点: $CHECKPOINT (支持 A/B/C)" >&2
        exit 1
        ;;
    esac
    echo "✅ 解锁完成。"
    ;;
  re-lock)
    if [[ -z "$CHECKPOINT" ]]; then
      echo "Error: re-lock 需要指定审核点 (A/B/C)" >&2
      exit 1
    fi
    echo "🔒 需求变更：重新锁定审核点 $CHECKPOINT 及其下游: $CHANGE_DIR"
    case "$CHECKPOINT" in
      A) lock_file "design.md"; lock_file "tasks.md"; lock_file "test-cases.md"; lock_file "code-review.md" ;;
      B) lock_file "tasks.md"; lock_file "test-cases.md"; lock_file "code-review.md" ;;
      C) lock_file "code-review.md" ;;
      *)
        echo "Error: 未知审核点: $CHECKPOINT (支持 A/B/C)" >&2
        exit 1
        ;;
    esac
    echo "✅ 重新锁定完成。该审核点及下游文档需重新走审核流程（审核结论字段由 /m-change 清空）。"
    ;;
  *)
    echo "Error: 未知操作: $ACTION (支持 init/unlock/re-lock)" >&2
    exit 1
    ;;
esac
