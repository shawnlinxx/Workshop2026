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

## Step 3：写入配置（init_mapping 替换 + CLAUDE.md 渲染）

根据 schema.yaml 的 `init_mapping` 段，将用户回答写入对应文件（命令前缀重命名、07/08 模板表替换）。
根 **CLAUDE.md 不再走 init_mapping**——它在 3.1 从模板 + schema 整体渲染。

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

# 3. CLAUDE.md 命令列表由 Step 3.1 渲染自动更新（{{prefix}} 替换，无需单独 sed）
# 4. 替换 hooks 中的提示文本
# 5. 更新 schema.yaml 自身的 prefix 值
```

自动检测平台：`${OSTYPE:-}` 包含 msys/mingw → 用 `sed -i`，否则用 `sed -i ''`。

### 3.1 生成根 CLAUDE.md（从模板渲染 · 替代旧占位符填充）

> CLAUDE.md 是**生成产物**，不再手维护占位符。单一真相源 = `schema.yaml` + 模板 `00-CLAUDE.md`。
> schema 变了，重跑 init 即重渲染；不要手改根 CLAUDE.md（改就改模板或 schema）。

```
□ 读取 documents.claude_md.template（00-CLAUDE.md）
□ 用 schema 值替换模板里的 {{token}}：
  · 标量：{{project.name}} {{prefix}} {{ai_annotation}}
         {{tech_stack.client_language}} {{tech_stack.engine}} {{tech_stack.server_language}}
         {{tech_stack.protocol}} {{tech_stack.config_tool}} {{tech_stack.ui_framework}}
         {{naming.config_table_prefix}} {{naming.proto_message}}
  · {{layer_count}} = layers 数量
  · {{layers_table}} = 由 layers 渲染的 markdown 表（层级 | 名称 | 职责 | 代表性类/接口）
□ 把渲染结果作为「框架段」，包裹 <!-- BEGIN GENERATED: gen=claude_md schema_hash=<8字符> --> … <!-- END GENERATED -->
□ 写入根 CLAUDE.md——**CLAUDE.md 特殊：永不破坏既有内容，按情况合并**：
  · 不存在 → 新建，整文件 = 框架段
  · 存在且含 `gen=claude_md` 段 → 只替换该段内容，段外既有内容原样保留
  · 存在但无该段 → 在文件末尾追加框架段（既有内容全部保留），报告里提示「已注入框架段，原有 CLAUDE.md 内容保留」
  （与 KB 专家文档不同：专家文档遇无标记既有文件会拒绝覆盖；CLAUDE.md 不拒绝，而是合并——尊重项目原有 CLAUDE.md）
```

> 专家知识库段是稳定散文（指向 experts/index.md），不随 schema.experts 动态变化——
> 完整路由表在 Step 6.5 生成到 experts/index.md。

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

## Step 6：知识库生成（Schema 驱动 · 项目无关）

> 扫描项目源码，生成「架构总览 + 代码模式表 + 各领域专家」知识库，并以**渐进式披露**接入 CLAUDE.md。
> 所有路径 / 专家 / 关键词从 `schema.yaml → knowledge_base` 读取，**不预设任何语言或领域**——
> 换项目只改配置，生成器逻辑不变。

### 6.0 读取配置

```
□ 读取 .claude/schema.yaml → knowledge_base（src_root / scan_globs / entry_hint / pattern_markers / experts / entries）
□ 读取 schema.yaml → layers（层定义，用于文件归类与专家推断）
□ 若 knowledge_base 段缺失 → 跳过本步，报告中标注「知识库段未配置」
```

### 6.1 扫描源码（通用）

```
□ Glob {knowledge_base.src_root} + {knowledge_base.scan_globs}，枚举源文件
□ 对每个文件 Grep {knowledge_base.pattern_markers}，记录命中的「通用模式」
□ 按 layers[].representative_classes（类名）或目录/命名约定，把文件挂到对应层
  · 匹配失败 → 归入「未分类」，报告列出供人工确认
□ 读取 {knowledge_base.entry_hint}（入口文件），提取「启动流 / 主循环 / 顶层装配」
□ 统计：N 个文件、命中哪些模式、各层文件数、未分类 M 个
```

### 6.2 决定专家文档集合（通用决策）

```
□ if knowledge_base.experts 非空 → 按声明生成：每个 expert → .claude/docs/experts/<name>-expert.md
□ else（留空）→ 按 layers 推断：每个 representative_classes 非空的层 → 1 份 <层名>-expert.md
□ 始终额外生成 3 份基础文档：
  · .claude/docs/architecture.md     （架构总览）
  · .claude/docs/patterns.md         （代码模式表）
  · .claude/docs/experts/index.md    （路由首跳表）
```

### 6.3 逐文档生成（AI 用 6.1 扫描结果填充固定大纲）

每份生成文档统一结构（生成区 + 手工区）：

````md
# <标题>
<!-- BEGIN GENERATED: gen=<generator> schema_hash=<8字符> last_scanned=<N files, date> -->
…整块由 /m-init Step 6 重写，内容来自扫描结果…
<!-- END GENERATED -->

## 手工补充（Manual notes）
<!-- 人类在此添加项目特有注意事项，/m-init 永不覆盖本节。 -->
````

各 generator 大纲（**内容来自扫描，不写死任何项目细节**）：

| generator | 文档 | 大纲 |
|-----------|------|------|
| `architecture` | architecture.md | 启动/主循环（来自 entry_hint）· 层→实际文件映射表 · 层间依赖规则 · 生命周期/清理契约 |
| `patterns` | patterns.md | 命中的通用模式 glossary：每条 = 概念 + canonical 示例文件 + 常见坑 |
| `expert` | `<name>`-expert.md | 适用范围 · 该 expert 覆盖层的关键类/文件 · 跨模块契约 · 常见坑 · 相关事件/测试钩子 |
| `index` | experts/index.md | 关键词→专家路由全表（来自 entries） |

### 6.4 写入与幂等保护（关键）

```
□ 对每个目标文件：
  · 不存在 → 完整创建（生成区 + 空手工区）
  · 存在且含 BEGIN/END GENERATED 标记：
      - schema_hash = hash(knowledge_base + layers 相关段) 前 8 字符
      - 文件内 schema_hash == 当前 → 跳过该文件（廉价幂等，无 diff）
      - 否则 → 只重写 BEGIN/END 之间；标记块外（手工补充）原样保留
  · 存在但【无 GENERATED 标记】→ 拒绝覆盖，报告「检测到手写文件 <path>，请加标记或改名」
    （绝不静默吞掉人类内容——通用工具的安全默认）
□ 更新每份生成区顶部的漂移哨兵：last_scanned=<N files>, <date>
```

### 6.5 生成路由首跳表（experts/index.md）

```
□ 用 entries（默认取 experts.keywords）生成 experts/index.md 的「关键词→专家」全表
□ CLAUDE.md 的专家知识库段是稳定散文（Step 3.1 渲染时已指向 index.md），本步不再改 CLAUDE.md
```

### 6.6 校验

```
□ 文档内引用的源文件必须真实存在（扫到的类能在 src 找到）
□ CLAUDE.md 中专家文件名与磁盘一致
□ 报告：生成 N 份 / 跳过 M 份（hash 命中）/ 拒绝 K 份（手写保护）/ 未分类 L 个
```

### 6.7 生成架构可视化 HTML（知识库的讲解视图）

> 用 6.1 扫描结果 + 6.3 生成的 KB 文档，产出**单文件 HTML 讲解页**——把知识库可视化呈现。
> 内容全部来自扫描/KB，**不写死任何项目细节**；主题与文件名从 `knowledge_base.html_theme` / `html_output` 读。

```
□ 输出：{knowledge_base.html_output}（默认 architecture.html），仓库根，单文件零外链（断网可开）
□ 主题：{knowledge_base.html_theme}（默认 retro-pixel 复古像素；可选 minimal）
□ 页面区块（内容来自 KB / 扫描，引用 file:line）：
  · Hero：{project.name} · 技术栈 · 统计（源文件数 / LOC / 层数 / 主循环 FPS / 领域专家数）
  · 启动与主循环：来自 entry_hint 的入口装配 + 主循环（定时器/循环序/画布尺寸——从扫描推断）
  · 层 → 文件映射：取 architecture.md 层表（实际文件）
  · 核心代码模式：取 patterns.md 模式卡（概念 + canonical 文件 + 坑）
  · 核心契约：扫描命中的范式（事件总线 / 状态机 等）+ 关键生命周期契约（若有）
  · 领域专家：按 experts 分 tab，每 tab 取对应 <expert>-expert.md 要点
  · 关键坑点：汇总各专家「坑」节
□ 交互：键盘 1-N 跳节、hover 详情、专家 tab 可切换
□ 幂等（同 6.4 规则）：
  · 文件不存在 → 完整创建
  · 存在且含 <!-- BEGIN GENERATED: gen=html ... --> 标记 → 只重写标记块内动态内容；
    <head> 样式与「手工补充」区不在标记内，刷新时保留
  · 存在但无 GENERATED 标记 → 拒绝覆盖，报告「检测到手写 HTML，请加标记或改名」
□ 报告：生成 {html_output} ✅（N 区块，主题 {html_theme}）
```

---

## Step 7：输出初始化报告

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
- CLAUDE.md: ✅ 由 00-CLAUDE.md 模板 + schema 渲染生成（init_mapping 不再填）
- 命令文件: ✅ N 个 (前缀: /<prefix>-*)
- 模板文件: ✅ 系统影响分析 + 任务分类已适配
- schema.yaml: ✅ 已回写

### 知识库（Step 6 自动生成）
- 架构/模式参考: ✅ architecture.md, patterns.md
- 领域专家: ✅ <expert 列表>-expert.md（按需读取，渐进式披露）
- 路由表: ✅ experts/index.md + CLAUDE.md 路由块（schema 同源）
- 可视化讲解页: ✅ {html_output}（复古像素主题，单文件零外链）
- 源码扫描: ✅ N 个文件，归入 <层数> 层（未分类: M 个 → 建议人工确认）
- 刷新策略: ✅ GENERATED 标记块（手工区保留），schema_hash=<xxxx>
- 跳过/拒绝: ⏭️ N 份（hash 命中）/ ⚠️ K 份（手写保护）

### 待办事项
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
