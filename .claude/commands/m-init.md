---
description: 初始化项目——读取 schema.yaml，引导配置，自动填充所有占位符
requires_version: "v1.0"
---

## 项目初始化（Schema 驱动）

> 首次接入或环境变更时执行。读取 `.claude/schema.yaml`，逐项收集配置，自动写入所有目标文件。

---

## Step 0：加载 Schema

读取 `.claude/schema.yaml`。这是整个项目的**唯一配置源**。

```
□ 读取 .claude/schema.yaml
□ 解析所有 [适配占位符] 标记的字段 → 这些是需要用户填写的项
□ 解析 init_mapping → 知道每个字段要写入哪些文件的哪些位置
□ 统计待填写项数量，准备逐项询问
```

如果 schema.yaml 不存在，报告错误并终止。

---

## Step 1：环境检查

```bash
□ node --version     # v18+
□ git --version      # Git
□ claude --version   # Claude Code CLI
```

逐项检测，❌ 未安装时输出安装命令。

---

## Step 2：收集配置（按 schema 定义逐项询问）

根据 schema.yaml 中的 `[适配占位符]` 标记，按以下分组询问用户。

使用 AskUserQuestion 工具，每组 2~3 个问题：

### 第 1 组：基础信息

| schema 字段 | 问题 |
|------------|------|
| `project.name` | "项目叫什么名字？" |
| `project.prefix` | "命令前缀？（当前 m → /m-*，可改为 xxx → /xxx-*）" |

### 第 2 组：技术栈

| schema 字段 | 问题 |
|------------|------|
| `tech_stack.engine` | "引擎版本？（如 Unity 2022.3）" |
| `tech_stack.server_language` | "服务端语言？（如 Go / Java / 无独立服务端）" |
| `tech_stack.config_tool` | "配置表工具？（如 Luban / FlatBuffers）" |
| `tech_stack.ui_framework` | "UI 框架？（如 PureMVC / Yoka / UGUI）" |

### 第 3 组：系统层

读取 `schema.yaml → layers` 定义，询问每层：

| schema 字段 | 问题 |
|------------|------|
| `layers[N].representative_classes` | "第 N 层（{layer.name}）的代表性类名？如已确认可跳过" |

用户可以选择：
- 填写真实类名
- 跳过（保持通用描述）
- 增减层数

### 第 4 组：命名规范

| schema 字段 | 问题 |
|------------|------|
| `naming.config_table_prefix` | "配置表前缀规则？（如 g_/t_/war）" |

**规则**：用户跳过 → 保持 `[适配占位符]` 标记不变。

---

## Step 3：写入配置（按 init_mapping 自动填充）

根据 schema.yaml 的 `init_mapping` 段，将用户回答写入对应文件。

**写入规则**：
1. 读取 init_mapping 中每条规则
2. 对每个 target_file，找到 pattern 位置
3. 用用户回答替换 pattern
4. 如果是 rename 类型（命令前缀变更），同时重命名文件

**命令前缀变更的特殊处理**：

如果 `project.prefix` 从 "m" 改为其他值：

```bash
# 1. 重命名命令文件
for f in .claude/commands/m-*.md; do
  mv "$f" "${f/m-/<新前缀>-}"
done

# 2. 替换命令文件内容
for f in .claude/commands/<新前缀>-*.md; do
  sed -i '' "s|/m-|/<新前缀>-|g" "$f"   # macOS
  # 或 sed -i "s|/m-|/<新前缀>-|g" "$f"  # Windows Git Bash
done

# 3. 替换 CLAUDE.md 中的命令列表
# 4. 替换 hooks 中的提示文本
# 5. 更新 schema.yaml 自身的 prefix 值
```

自动检测平台：`${OSTYPE:-}` 包含 msys/mingw → 用 `sed -i`，否则用 `sed -i ''`。

---

## Step 4：更新 schema.yaml

将用户填写的结果回写到 `.claude/schema.yaml`，替换所有 `[适配占位符]` 为实际值。

**写入后 schema.yaml 中不应再有 `[适配占位符]`**（除非用户跳过了某些项）。

---

## Step 5：验证目录结构

根据 schema 中的路径定义，检查所有必要目录和文件：

```
.claude/
├── schema.yaml          ← Step 3 已更新
├── settings.json
├── agents/executor.md, evaluator.md
├── commands/<prefix>-*.md  ← Step 3 可能已重命名
├── hooks/*.sh
├── rules/ai-lessons.md
doc/
├── .claude/docs/input/template/*.md
├── .claude/docs/workflow/WORKFLOW-RULES.md
├── .opencode/
└── spec/待审核清单.md
```

缺失目录 → `mkdir -p` 自动创建。
缺失文件 → 报告缺失。
Hooks 无执行权限 → `chmod +x` 自动修复。

---

## Step 6：输出初始化报告

```
## 项目初始化完成

### 环境
- Node.js: ✅ vXX.X.X
- Git: ✅ vXX.X
- Claude Code: ✅ vX.X.X

### 配置摘要（从 schema.yaml 读取）
- 项目名称: <name>
- 命令前缀: /<prefix>-*
- 系统层数: N 层
- 技术栈: <engine> + <server> + <config_tool>

### 文件写入
- CLAUDE.md: ✅ N 处已填充 / ⚠️ N 处保持占位
- 命令文件: ✅ N 个 (前缀: /<prefix>-*)
- 模板文件: ✅ 系统影响分析 + 任务分类已适配
- schema.yaml: ✅ 已回写

### 待办事项
- [ ] 建立专家知识库（doc/.claude/docs/experts/）
- [ ] 首次 /m-propose 时会自动创建 rule.md
- [ ] 安装 MCP 服务器（可选，settings.json 中配置）

### 下一步
1. 将策划文档放入 doc/spec/<模块名>/
2. /<prefix>-explore 探索需求
3. /<prefix>-propose 创建第一个变更提案
```

---

## 注意事项

- **幂等**：重复执行不会破坏已填写的内容
- **Schema 驱动**：所有写入目标从 `init_mapping` 读取，不在命令中硬编码文件路径
- **增量更新**：只修改 `[适配占位符]` 标记的位置，不覆盖用户手动修改的内容
- **零安装**：不安装任何 npm 包

$ARGUMENTS
