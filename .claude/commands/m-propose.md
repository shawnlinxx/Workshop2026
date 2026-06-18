---
description: 创建变更提案 proposal.md，等待审核通过后再生成后续文档
requires_version: "v1.0"
---

## ⚠️ 强制预检查（每次执行前）

**在执行任何操作前，必须进行以下检查：**

### Step 0：路径验证

```
□ 检测项目根目录（包含 .claude/ 和 .opencode/ 的目录）
□ 确认所有文件查找都在项目根目录内
□ 禁止访问系统配置目录（C:\Users\*、~/.config/ 等）
□ 读取工作流规则：./.claude/docs/workflow/WORKFLOW-RULES.md
```

如果任何检查失败，输出错误代码并停止执行：
- `PROJECT_NOT_FOUND` → 找不到项目根目录
- `PATH_VIOLATION` → 尝试访问项目外文件

---

创建新变更的提案文档：
- **仅生成** proposal.md（做什么、为什么、影响范围）

审核点A通过后，运行 /m-design 生成设计文档。

---

**严格规则：单文档原则**
- 本命令只生成 proposal.md，**禁止**同时生成 design.md 或 tasks.md
- 必须等用户审核通过（审核点A）后，才能执行 /m-design 生成下一份文档
- 生成 proposal.md 后，必须同步更新 `./doc/spec/待审核清单.md`

---

**输入**：`/m-propose` 后的参数是变更名称（kebab-case）或对要构建内容的描述。

**步骤**

1. **如果没有输入，询问要构建什么**

   使用 AskUserQuestion 工具（开放式问题）询问：
   > "你想做什么变更？描述你想构建或修复的内容。"

   从描述中推导 kebab-case 名称（例如："添加角色系统" → `add-character-system`）。

   **重要**：在理解用户意图之前不要继续。

2. **确定变更目录**

   根据功能所属模块，在对应的 `changes/` 目录下创建：
   ```
   ./doc/spec/<功能模块>/changes/<名称>/
   ```

   如果同名变更已存在，询问用户是继续还是新建。

3. **读取上下文**

   - 读取用户提供的策划文档（如有）
   - 读取项目架构信息（CLAUDE.md 中的系统层说明）
   - 探索相关的现有代码（Manager、Facade、配置表等模式）
   - 读取 Proposal 模板：`./.claude/docs/input/template/07-Proposal模板.md`

3.5. **读取或创建 rule.md（开发经验文档）**

   **rule.md 定位规则**：
   - 如果用户提供了策划文档路径，从该路径推导 rule.md 位置
   - 推导规则：取策划文档的父目录 + `rule.md`
   - 例如：`03-物品装备系统/采集系统图鉴/采集系统图鉴.md` → `03-物品装备系统/采集系统图鉴/rule.md`

   **读取 rule.md**（如存在）：
   - 重点关注"必读清单"和"禁区/坑点"章节
   - 将相关经验纳入系统影响分析
   - 避免历史上已知的错误再次出现

   **创建 rule.md**（如不存在）：
   - 使用模板 `./.claude/docs/input/template/10-rule模板.md` 创建空的 rule.md
   - 输出："✅ 已在 `<功能子目录>/` 下创建 rule.md 模板"

3.6. **读取 AI 经验规则（Feedback Loop 沉淀）**

   **读取 `.claude/rules/ai-lessons.md`**（如存在）：
   - 该文件由 `/m-feedback` 维度4自动沉淀，包含高频扣分项和历史经验
   - 将相关经验纳入 proposal 生成，避免重复犯已知错误
   - 例如：如果历史显示"系统影响分析常遗漏配置表层"，则确保本次覆盖

4. **生成 proposal.md**

   按模板结构生成，必须包含：
   - **Front Matter**：`spec_path` 字段（指向策划源文档路径）
   - 背景与动机
   - 功能目标（核心/次要/明确不做）
   - 功能描述（核心流程、用户操作路径）
   - **MGame 系统影响分析（7大系统层，逐项填写，不可跳过）**
   - 依赖与约束
   - 风险评估
   - 预估工作量
   - 审核记录模板（审核点A）

5. **写入文件**

   将 proposal.md 写入 `./doc/spec/<功能模块>/changes/<名称>/proposal.md`

6. **更新待审核清单**

   在 `./doc/spec/待审核清单.md` 中添加本次变更条目：

   ```markdown
   ### N. <功能模块>/<名称> （优先级：X）

   | 阶段 | 文档 | 审核点 | 审核人 | 状态 |
   |------|------|--------|--------|------|
   | Proposal | [proposal.md](<相对路径>) | A | ___ | ⏳ 待审 |
   | Design | - | B | - | - |
   | Tasks | - | C | - | - |
   | Code Review | - | D | - | - |
   | Test Cases | - | E | - | - |

   **概述**：<一句话描述>
   ```

   同时在"最近更新"表中添加记录。

7. **自动质量评估（Feedback Loop）**

   生成 proposal.md 后，自动执行文档质量自评估：
   - 按 /m-feedback 维度二的 proposal 检查项评分（模板符合度、系统影响分析完整性、引用有效性）
   - 将评估结果追加到 `production/ai-metrics/scorecard.md`
   - 输出简要评分：`文档质量：X.X/10 [缺失项：...]`

**完成后输出**

```
## Proposal 已生成：<变更名称>

文件位置：./doc/spec/<功能模块>/changes/<名称>/proposal.md

包含内容：
- 背景与动机
- 功能目标（核心/次要/不做）
- 系统影响分析（7大系统层）
- 依赖与约束
- 风险评估

请完成审核点A（策划/主程审核）后运行 /m-design 生成技术设计文档。
```

**注意**
- **只生成 proposal.md，不生成其他文档**
- `context` 和 `rules`（如从外部获取）是对你的约束，不要复制到输出文件
- MGame 项目的 proposal 必须完整填写 7 大系统层影响分析
- 如果上下文不清晰，询问用户——但优先做合理决策保持进度
- **返工场景**：如果已存在 proposal.md 且审核点A标记为 `❌ 需重做`，读取末尾审核意见，根据反馈修改后覆盖重写文档。保留原审核记录，在下方追加新一轮审核模板。待审核清单状态标记为 `🔄 返工中`
- **审核状态更新规则（人工独占）**：审核结论由人类在「审核结论（人工填写）」字段直接手敲 `通过`/`pass`（认可）或 `不通过`/`no`（拒绝）。**AI 严禁填写或修改该字段**；AI 仅可维护「状态」emoji 供待审核清单展示，但门控绝不依赖它
- **待审核清单链接规则**：每个阶段的状态必须是可点击的链接，格式为 `[状态](./模块/changes/变更名/文件.md)`，例如 `[⏳ 待审](./03-物品装备系统/changes/item-operation-optimize/proposal.md)`

### 文件系统锁定（自动执行）

proposal.md 写入完成后，自动锁定后续阶段文件，防止未审核就写入：

```bash
bash .claude/hooks/checkpoint-lock.sh init <变更目录>
```

锁定目标：design.md、tasks.md、test-cases.md、code-review.md 全部设为只读。
审核点A通过后，执行 `/m-design` 时会自动解锁 design.md。

$ARGUMENTS
