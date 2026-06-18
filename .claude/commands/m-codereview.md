---
description: Generate code-review.md for a change — review JS/C/Python code quality and write results directly to the change directory
requires_version: "v1.0"
---

## ⚠️ 强制预检查（每次执行前）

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

# /m-codereview - 生成代码审查报告

对变更涉及的代码进行质量审查，并将结果直接写入变更目录下的 `code-review.md`。

**用法**：
- `/m-codereview <变更名称>` — 审查指定变更的 git diff 文件
- `/m-codereview <变更名称> <文件或目录>` — 审查指定路径
- `/m-codereview <变更名称> --git` — 审查所有未提交变更

---

## Steps

### Step 1：选择变更

如果提供了变更名称，直接使用。否则：
- 从对话上下文推断
- 如有歧义，列出 `doc/spec/**/changes/` 下的变更供选择

定位变更目录：`doc/spec/<功能模块>/changes/<名称>/`

### Step 2：确定待审查文件

- 如果指定了文件/目录路径，直接使用
- 如果指定了 `--git` 或未指定路径：
  ```bash
  git diff --name-only HEAD
  git diff --name-only --cached
  ```
  过滤出 `.js` / `.ts` / `.jsx` / `.tsx` / `.c` / `.h` / `.py` 文件

如果没有找到可审查的文件，输出提示并停止。

### Step 3：读取上下文

- 读取 `proposal.md` 和 `design.md`（了解变更意图）
- 读取 `rule.md`（如存在，关注"禁区/坑点"章节）
- 读取 `.claude/rules/ai-lessons.md`（已知高频问题）

### Step 4：逐文件审查

读取每个文件，按对应语言的检查项执行审查：

#### JavaScript / TypeScript

| 类别 | 检查项 | 严重级别 |
|------|--------|---------|
| **异步判空** | await 后返回值未判空、Promise.then 数据未验证、fetch/axios 响应未检查 | HIGH |
| **异常处理** | async 函数缺少 try/catch、Promise 未处理 rejection（缺 .catch）| HIGH |
| **事件清理** | addEventListener 未配对 removeEventListener、定时器（setTimeout/setInterval）未清理 | HIGH |
| **空值访问** | 可选链缺失（`obj.a.b` 而非 `obj?.a?.b`）、未检查 null/undefined | HIGH |
| **内存泄漏** | 闭包持有大对象、模块级变量持续增长、循环引用 | HIGH |
| **类型安全** | `==` 代替 `===`、any 类型滥用、类型断言过多 | MEDIUM |
| **性能** | 循环内重复查询 DOM、循环内创建函数、同步阻塞操作 | MEDIUM |
| **命名规范** | 不符合 camelCase / PascalCase 约定 | LOW |

#### C

| 类别 | 检查项 | 严重级别 |
|------|--------|---------|
| **内存管理** | malloc/calloc 返回值未判空、free 后指针未置 NULL、double free 风险 | HIGH |
| **缓冲区安全** | 使用 strcpy/sprintf（应用 strncpy/snprintf）、数组越界风险、未校验输入长度 | HIGH |
| **空指针解引用** | 指针使用前未判空、函数返回指针未检查 | HIGH |
| **资源泄漏** | fopen 后未 fclose、socket 未关闭、文件描述符泄漏 | HIGH |
| **整数溢出** | 有符号整数运算溢出风险、类型截断（long → int）| MEDIUM |
| **未初始化变量** | 局部变量未初始化即使用 | MEDIUM |
| **并发安全** | 共享数据未加锁、竞态条件风险 | MEDIUM |
| **命名规范** | 不符合 snake_case 约定 | LOW |

#### Python

| 类别 | 检查项 | 严重级别 |
|------|--------|---------|
| **异常处理** | 裸 `except:`（应指定异常类型）、吞掉异常（except pass）、未处理的异常链 | HIGH |
| **资源管理** | 文件/连接未使用 `with` 语句、手动 close 未在 finally 中 | HIGH |
| **异步判空** | `await` 后结果未验证、async 函数未 try/except | HIGH |
| **可变默认参数** | 函数参数默认值为 list/dict（`def f(x=[]):`）| HIGH |
| **类型检查** | 用 `type(x) ==` 代替 `isinstance(x, ...)`、隐式类型转换风险 | MEDIUM |
| **线程安全** | 共享状态未加锁、全局变量在多线程中修改 | MEDIUM |
| **性能** | 循环内字符串拼接（应用 join）、重复计算未缓存、生成器 vs 列表 | MEDIUM |
| **命名规范** | 不符合 PEP8（snake_case / UPPER_SNAKE）| LOW |

### Step 5：生成问题清单

整理所有发现的问题，按 HIGH → MEDIUM → LOW 排序。

### Step 6：写入 code-review.md

在变更目录下创建（或覆盖）`code-review.md`，使用以下格式：

```markdown
---
generated_by: /m-codereview
generated_at: {datetime}
---

# Code Review：{变更名称}

> **审核人**：AI 初审 → 待功能负责人签字
> **关联 tasks.md**：`{路径}`

---

## 审核概况

| 项目 | 内容 |
|------|------|
| 变更名称 | {名称} |
| 审查文件数 | {N} 个 |
| 审查语言 | {JS/TS/C/Python} |
| HIGH 问题 | {N} 个 |
| MEDIUM 问题 | {N} 个 |
| LOW 问题 | {N} 个 |

---

## 代码质量检查

{按语言输出对应的检查表，每项标注 ✅/❌/N/A}

---

## 发现的问题

| # | 严重度 | 文件:行号 | 问题描述 | 建议修改 | 状态 |
|---|--------|---------|---------|---------|------|
{逐条填写，状态默认为"待修复"}

---

## 审核记录

### 审核点D - Code Review

- **AI 初审时间**：{datetime}
- **AI 初审结论**：{通过 / 存在 HIGH 问题需修复}
- **代码冻结基线**：{git rev-parse HEAD 前 12 位} @ {ISO 时间}（由 /m-codereview 自动填写；审核点D 通过签字后，代码以此为准，/m-test 据此检测是否被改动）
- **状态**：⏳ 待人工签字

#### 批准意见（功能负责人填写）

> ⚠️ **以下「审核结论」字段仅限人工填写，AI 严禁写入此字段。** 门控检查只认此字段，不认上方「状态」字段。

- **审核结论（人工填写）**：通过 / pass / 不通过 / no
- 额外建议：
```

### Step 7：更新待审核清单

在 `doc/spec/待审核清单.md` 中：
- 将本变更的 Code Review 阶段更新为 `⏳ 待审`（链接到 code-review.md）
- 在"最近更新"表中添加记录

### Step 8：输出摘要

```
## Code Review 已生成：{变更名称}

文件位置：doc/spec/{功能模块}/changes/{名称}/code-review.md

审查结果：
- 审查文件：N 个
- HIGH：X 个
- MEDIUM：Y 个
- LOW：Z 个

{如果有 HIGH 问题}
⚠️ 存在 HIGH 级问题，建议修复后再提交人工签字。

{如果没有 HIGH 问题}
✅ 无 HIGH 问题，可提交给功能负责人签字（在 code-review.md「审核结论（人工填写）」字段手敲 通过/pass）。
签字完成后运行 /m-test。
```

---

## Guardrails

- 发现 HIGH 问题时不阻止写入，继续生成完整报告
- code-review.md 写入后不自动标记审核点D通过，必须等人工在「审核结论（人工填写）」字段手敲 通过/pass
- 对于跨语言文件（如 `.ts` 同时含 C 接口调用），两套检查项都执行
- 单次审查文件数建议 ≤ 20 个，超出时提示用户分批

$ARGUMENTS
