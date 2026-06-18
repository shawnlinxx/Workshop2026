<!--
  CLAUDE.md 渲染模板（/m-init Step 3.1 从 schema.yaml 渲染生成根 CLAUDE.md）。

  · {{token}} 由 schema 对应字段替换：
      {{project.name}} {{prefix}} {{ai_annotation}}
      {{tech_stack.client_language}} {{tech_stack.engine}} {{tech_stack.server_language}}
      {{tech_stack.protocol}} {{tech_stack.config_tool}} {{tech_stack.ui_framework}}
      {{naming.config_table_prefix}} {{naming.proto_message}}
  · {{layer_count}}  = layers 数量
  · {{layers_table}} = 由 layers 渲染的 markdown 表（层级 | 名称 | 职责 | 代表性类/接口）

  本文件是【模板源】，不要直接当成项目 CLAUDE.md 使用；根 CLAUDE.md 由 /m-init 生成。
-->

# {{project.name}} OpenSpec 项目

> **工具**：Claude Code  
> **工作流**：OpenSpec（提案 → 设计 → 任务 → 实现 → 测试 → 归档）

## 项目概述

本项目使用 OpenSpec 工作流管理开发。所有功能变更都通过 `/{{prefix}}-*` 系列命令驱动，每个阶段有明确的审核门控。

## 快速开始

```bash
/{{prefix}}-explore   # 探索需求，思考方案，禁止写代码
/{{prefix}}-propose   # 创建变更提案 → 等待审核点A
/{{prefix}}-design    # 生成技术设计文档 → 等待审核点B
/{{prefix}}-task      # 生成任务清单+测试用例 → 等待审核点C/E
/{{prefix}}-apply     # 实现代码 → 等待审核点D
/{{prefix}}-test      # 执行测试验证 → 等待审核点D+E
/{{prefix}}-archive   # 归档变更
```

## 目录结构

```
.claude/commands/   — AI 命令（/{{prefix}}-* 系列）
.claude/docs/       — 工作流规则、模板、专家知识库
.claude/hooks/      — 文件锁脚本
.claude/rules/      — AI 经验积累（ai-lessons.md）
.claude/skills/     — 可复用技能包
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

### 语言与框架

- 客户端：{{tech_stack.client_language}} / {{tech_stack.engine}}
- 服务端：{{tech_stack.server_language}}
- 通信协议：{{tech_stack.protocol}}
- 配置表：{{tech_stack.config_tool}}
- UI 框架：{{tech_stack.ui_framework}}

### 命名规范

| 类型 | 规则 | 示例 |
|------|------|------|
| 类名 | PascalCase + 功能描述 | `XxxManager`、`XxxProxy` |
| 方法名 | PascalCase / camelCase | `InitManager`、`OnItemUsed` |
| 私有字段 | _camelCase | `_battleData`、`_skillFactory` |
| 常量 | UPPER_SNAKE 或 PascalCase | `MAX_LEVEL`、`DefaultTimeout` |
| 配置表 | {{naming.config_table_prefix}} | `g_hero`、`t_activity` |
| 协议消息 | {{naming.proto_message}} | `LoginReq`、`BattleResultNtf` |

### 关键约定

- async 方法返回值必须判空（对象可能在 await 期间被销毁）
- 事件订阅必须在 OnDestroy / Dispose 中解绑
- 禁止在 Update / 热路径中使用 GetComponent、LINQ、字符串拼接
- 配置表数据通过 Manager 层统一访问，禁止直接读表
- AI 生成代码添加标注：`{{ai_annotation}}`

## 系统层架构（{{layer_count}}层）

{{layers_table}}

### 层间依赖规则

- 上层可依赖下层，禁止反向依赖
- 同层模块间通过事件/消息通信，禁止直接引用
- UI 层只通过 Facade / Manager 访问业务层，禁止越级调用

### 专家知识库

> 渐进式披露：执行 `/{{prefix}}-design`、`/{{prefix}}-apply` 前，**必读** `.claude/docs/architecture.md` + `.claude/docs/patterns.md`。
> 各领域专家文档**按需读取**——关键词命中才读对应专家，避免上下文膨胀；完整「关键词→专家」路由表见 `.claude/docs/experts/index.md`（由 `/{{prefix}}-init` Step 6 生成）。
> 项目特有注意事项写入各专家文档（`.claude/docs/experts/`）的「手工补充」节。
