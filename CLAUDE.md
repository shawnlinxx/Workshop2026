# MGame OpenSpec 项目

> **工具**：Claude Code  
> **工作流**：OpenSpec（提案 → 设计 → 任务 → 实现 → 测试 → 归档）

## 项目概述

本项目使用 OpenSpec 工作流管理游戏功能开发。所有功能变更都通过 `/m-*` 系列命令驱动，每个阶段有明确的审核门控。

## 快速开始

```bash
/m-explore   # 探索需求，思考方案，禁止写代码
/m-propose   # 创建变更提案 → 等待审核点A
/m-design    # 生成技术设计文档 → 等待审核点B
/m-task      # 生成任务清单+测试用例 → 等待审核点C/E
/m-apply     # 实现代码 → 等待审核点D
/m-test      # 执行测试验证 → 等待审核点D+E
/m-archive   # 归档变更
```

## 目录结构

```
.claude/commands/   — AI 命令（/m-* 系列）
.claude/hooks/      — 文件锁脚本
.claude/rules/      — AI 经验积累（ai-lessons.md）
doc/.claude/        — 工作流规则和模板
doc/spec/           — 所有功能规格文档
production/         — AI 质量指标
```

## 审核点说明

| 审核点 | 时机 | 审核人 |
|--------|------|--------|
| A | Proposal 完成后 | 策划 + 主程序 |
| B | Design 完成后 | 策划 + 制作人 + 主程序 |
| C | Tasks 完成后 | 客户端 + 服务端 + 策划 |
| D | 代码实现后 | 功能负责程序 |
| E | 测试用例完成后 | QA |

## 编码规范

> 根据项目具体情况补充（语言、框架、命名规范等）

## 系统层架构（MGame 7层）

> 根据实际代码结构补充
