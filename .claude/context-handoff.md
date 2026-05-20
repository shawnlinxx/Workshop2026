# 上下文交接 — 临时（可删除）

> 生成时间：2026-05-20
> 上一个会话：在 /Users/shawnlin/Downloads/小闪/commands/ 中研读 18 个命令文件，然后创建了完整的工程骨架

---

## 我们做了什么

1. **评审了 18 个 `/m-*` command 文件**（OpenSpec 工作流系统）
   - 整体评分 8/10，最大问题：Step 0 路径验证在所有文件中逐字重复，rule.md 读取逻辑也重复
   - 还发现 m-feedback.md 中 scorecard/ai-lessons 路径与其他命令冲突（已修复）

2. **创建了完整的工程骨架**（项目根 = `/Users/shawnlin/sw/Workshop/`）：
   - `.claude/commands/` — 18 个命令文件
   - `.claude/hooks/checkpoint-lock.sh` — 文件锁脚本
   - `.claude/rules/ai-lessons.md` — AI 经验积累（初始为空）
   - `doc/.claude/docs/workflow/WORKFLOW-RULES.md` — 工作流规则
   - `doc/.claude/docs/input/template/` — 7 个模板 + 6 个测试子模板
   - `doc/.claude/skills/m-psd-to-prefab/` — SKILL.md + 4 个空脚本占位
   - `doc/.opencode/` — 路径验证标志目录
   - `doc/spec/` — spec 目录骨架（8 个功能模块 + 19-技术文档 + 20-QA）
   - `production/ai-metrics/scorecard.md`
   - `CLAUDE.md`

3. **修复了 m-feedback.md** 的路径冲突：
   - `doc/spec/00-工作流/scorecard.md` → `production/ai-metrics/scorecard.md`
   - `doc/spec/00-工作流/ai-lessons.md` → `.claude/rules/ai-lessons.md`

---

## 下一步可以做的事

### 优先级高
- **解决重复冗余问题**（之前提到的最大问题）：
  - 方案：把 Step 0 路径验证提取到 `WORKFLOW-RULES.md`，所有命令改为"读取 WORKFLOW-RULES.md"而非内嵌重复文字
  - 影响文件：全部 18 个 `.claude/commands/m-*.md`
  - 同样可以抽取 rule.md 定位逻辑

### 优先级中
- 补充 `CLAUDE.md` 中的"编码规范"和"MGame 7层架构"章节（需要用户提供实际代码结构）
- 补充 `doc/spec/19-技术文档/客户端/` 下的技术文档（`m-design` 会读取这里）
- 实现 PSD/Prefab 转换脚本（`doc/.claude/skills/m-psd-to-prefab/scripts/`）

### 优先级低
- 给 `doc/spec/` 下各功能模块添加示例 `rule.md`
- 补充 `doc/spec/02-战斗技能系统/`、`03-物品装备系统/` 等的内部结构

---

## 当前目录结构（完整）

```
/Users/shawnlin/sw/Workshop/
├── .claude/
│   ├── commands/   (18 个 m-*.md)
│   ├── hooks/checkpoint-lock.sh
│   └── rules/ai-lessons.md
├── doc/
│   ├── .claude/
│   │   ├── CLAUDE.md
│   │   ├── docs/workflow/WORKFLOW-RULES.md
│   │   ├── docs/input/template/  (7 个模板 + 6 个子模板)
│   │   └── skills/m-psd-to-prefab/
│   ├── .opencode/.gitkeep
│   └── spec/
│       ├── 待审核清单.md
│       ├── 00-工作流/
│       ├── 02-战斗技能系统/
│       ├── 03-物品装备系统/
│       ├── 06-大道赐福/
│       ├── 07-社交系统/
│       ├── 08-地图场景系统/
│       ├── 09-玩法系统/
│       ├── 19-技术文档/服务端/03-通用设计坑点/
│       ├── 19-技术文档/客户端/
│       └── 20-QA/bug分析/
├── production/ai-metrics/scorecard.md
└── CLAUDE.md
```
