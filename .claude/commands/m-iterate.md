---
description: 迭代循环命令 — 执行Agent产出 → 评估Agent审核 → 执行Agent修复 → 反复循环直到收敛
argument-hint: "<任务描述|--review-code|--review-doc>"
user-invocable: true
---

## ⚠️ 强制预检查（每次执行前）

**在执行任何操作前，必须进行以下检查：**

### Step 0：路径验证

```
□ 检测项目根目录（包含 doc/.claude/ 和 doc/.opencode/ 的目录）
□ 确认所有文件查找都在项目根目录内
□ 禁止访问系统配置目录（C:\Users\*、~/.config/ 等）
```

如果任何检查失败，输出错误代码并停止执行：
- `PROJECT_NOT_FOUND` → 找不到项目根目录
- `PATH_VIOLATION` → 尝试访问项目外文件

---

迭代循环命令。启动执行Agent与评估Agent的双向循环，反复迭代直到产出质量达到收敛标准。

---

**输入**：
- `/m-iterate <任务描述>` — 执行新任务并迭代
- `/m-iterate --review-code` — 评估现有代码修改
- `/m-iterate --review-doc` — 评估现有文档

---

## 迭代循环流程

```
┌─────────────────────────────────────────┐
│                                         │
│  ┌──────────┐      ┌──────────┐         │
│  │ Executor │ ──→ │ Evaluator │         │
│  │ 执行Agent│      │ 评估Agent │         │
│  └──────────┘      └──────────┘         │
│       ↑                  │              │
│       │                  ↓              │
│       │           评估报告              │
│       │              │                  │
│       └──────────────┘                  │
│           迭代修复                       │
│                                         │
│  最大迭代次数: 4                         │
│  收敛条件: 无HIGH + 分数≥8              │
│                                         │
└─────────────────────────────────────────┘
```

---

## 编排机制

**两种运行模式**：

### 模式A：自驱动循环（默认，推荐）

主会话只需调用一次 Agent，Executor 和 Evaluator 之间通过 Agent 工具**自行交接**，无需主会话编排：

```
主会话
  ├─ 调用 Executor（一次）
  │     ├─ 产出代码/文档
  │     ├─ 调用 Evaluator → 评估报告
  │     ├─ 解析报告 → 需迭代？
  │     │     ├─ 是 → 修复问题 → 再调 Evaluator
  │     │     └─ 否 → 返回最终结果
  │     └─ 达到4轮上限 → 返回强制结束
  └─ 收到最终结果
```

或者从 Evaluator 侧发起：

```
主会话
  ├─ 调用 Evaluator（一次）
  │     ├─ 评估产出
  │     ├─ 需迭代 → 调用 Executor 修复
  │     ├─ Executor 返回 → 再次评估
  │     ├─ 循环直到收敛
  │     └─ 返回最终评估结果
  └─ 收到最终结果
```

**防止无限递归**：当 Evaluator 调用 Executor 时，会在 prompt 中明确告知 Executor "修复后直接返回，不要再调 evaluator"。循环控制权始终在发起方。

### 模式B：主会话编排（备选）

如果模式A的子Agent嵌套深度超出限制，退回到主会话编排模式（见下方伪代码）。

### 报告传递约定

Agent 之间通过文件传递信息，**不依赖内存上下文**：

```
production/ai-metrics/iteration-logs/<变更名称>/
├── eval_1.md      ← Evaluator 第1轮写入
├── eval_2.md      ← Evaluator 第2轮写入
├── eval_3.md
├── eval_4.md
└── summary.md     ← 收敛后写入
```

### 备选编排伪代码（模式B）

如果自驱动循环不可用，主会话按以下逻辑编排：

```
iteration = 0
max_iterations = 4
threshold = 8.0
report_dir = "production/ai-metrics/iteration-logs/<变更名称>/"

executor_result = Agent(executor, prompt="<任务描述>")

WHILE iteration < max_iterations:
    iteration++
    Agent(evaluator, prompt="评估产出，报告写入 {report_dir}/eval_{iteration}.md")
    report = Read("{report_dir}/eval_{iteration}.md")
    IF 无HIGH AND score >= threshold: BREAK
    Agent(executor, prompt="读取 {report_dir}/eval_{iteration}.md 修复问题")

Write("{report_dir}/summary.md", 收敛总结)
```

### 5. 输出迭代总结

---

## 模式说明

### 模式一：执行新任务（默认）

```
/m-iterate 实现 ArenaModule 的匹配逻辑
```

流程：
1. 执行Agent理解任务 → 实现代码
2. 评估Agent审核 → 输出问题清单
3. 执行Agent修复 → 评估Agent再审核
4. 循环直到收敛

### 模式二：评估现有代码（--review-code）

```
/m-iterate --review-code
```

流程：
1. 读取 `git diff` 中的代码修改
2. 评估Agent审核现有修改
3. 如有问题，启动执行Agent修复
4. 循环直到收敛

### 模式三：评估现有文档（--review-doc）

```
/m-iterate --review-doc <文档路径>
```

流程：
1. 读取指定文档
2. 评估Agent审核文档完整性
3. 如有问题，启动执行Agent修复
4. 循环直到收敛

---

## 与 OpenSpec 集成

`/m-iterate` 自动集成到以下 OpenSpec 命令：

| 命令 | 集成点 | 说明 |
|------|--------|------|
| `/m-apply` | 代码实现后 | 自动启动迭代循环评估代码质量 |
| `/m-design` | 文档生成后 | 自动启动迭代循环评估文档完整性 |
| `/m-propose` | 文档生成后 | 自动启动迭代循环评估文档完整性 |
| `/m-task` | 文档生成后 | 自动启动迭代循环评估文档完整性 |

集成逻辑（在对应命令末尾添加）：

```markdown
### 自动迭代循环（可选）

代码/文档完成后，自动启动迭代循环：

1. 评估Agent审核产出
2. 如有HIGH问题，执行Agent修复
3. 循环直到无HIGH + 分数≥8
4. 输出"可提交审核"状态

用户可跳过迭代循环：`/m-apply --no-iterate`
```

---

## 输出格式

### 迭代过程输出

```
## 迭代循环启动

### 任务
[任务描述]

### 迭代 1
- 执行Agent: 产出完成
- 评估Agent: 分数 6.5/10, HIGH:2 MEDIUM:3
- 状态: 需迭代

### 迭代 2
- 执行Agent: 修复 HIGH:2 MEDIUM:2
- 评估Agent: 分数 8.2/10, HIGH:0 MEDIUM:1
- 状态: 已收敛 ✅

### 最终产出
- 文件1: [路径]
- 文件2: [路径]

### 迭代总结
- 迭代次数: 2/4
- 最终评分: 8.2/10
- 遗留问题: 1个MEDIUM（不阻塞）
- 状态: 可提交审核
```

### 强制结束输出

```
## 迭代循环强制结束

### 迭代次数
达到上限: 4/4

### 最终评分
7.5/10

### 遗留问题
| 问题 | 严重度 | 说明 |
|------|--------|------|
| [问题] | MEDIUM | [未修复原因] |

### 建议
- 遗留问题为MEDIUM级别，不阻塞审核
- 可手动修复或接受当前版本
```

---

## 参数说明

### --no-iterate

跳过迭代循环，直接产出：
```
/m-apply --no-iterate
```

适用于：
- 快速原型验证
- 用户明确不需要迭代
- 时间紧急场景

### --max-iterations=N

设置最大迭代次数（默认4）：
```
/m-iterate --max-iterations=2 实现 ArenaModule
```

### --threshold=N

设置收敛阈值（默认8.0）：
```
/m-iterate --threshold=9.0 实现 ArenaModule
```

---

## 记录存档

每次迭代循环的评估报告存档到：
```
production/ai-metrics/iteration-logs/<变更名称>_<迭代N>.md
```

存档内容包括：
- 评估报告全文
- 执行Agent修复记录
- 收敛状态

---

## 注意事项

1. **迭代不替代人工审核** — 只是提升产出质量，最终仍需人工审核
2. **收敛标准客观** — 无HIGH + 分数≥8 是客观指标
3. **迭代有上限** — 防止无限循环消耗资源
4. **评估独立** — 评估Agent不依赖执行Agent的判断
5. **修复最小化** — 执行Agent只修复评估指出的问题

$ARGUMENTS