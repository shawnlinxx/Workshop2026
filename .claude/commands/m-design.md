---
description: 从已通过审核点A的 proposal 生成技术设计文档 design.md
requires_version: "v1.0"
---

## ⚠️ 强制预检查（每次执行前）

**在执行任何操作前，必须进行以下检查：**

### Step 0：路径验证

```
□ 检测项目根目录（包含 doc/.claude/ 和 doc/.opencode/ 的目录）
□ 确认所有文件查找都在项目根目录内
□ 禁止访问系统配置目录（C:\Users\*、~/.config/ 等）
□ 读取工作流规则：./doc/.claude/docs/workflow/WORKFLOW-RULES.md
```

如果任何检查失败，输出错误代码并停止执行：
- `PROJECT_NOT_FOUND` → 找不到项目根目录
- `PATH_VIOLATION` → 尝试访问项目外文件

---

从已审核通过的 proposal 生成技术设计文档：
- design.md（技术方案、模块设计、数据结构、接口定义）

完成后等待审核点B通过，再运行 /m-task 生成任务清单。

---

**严格规则：单文档原则**
- 本命令只生成 design.md，**禁止**同时生成 tasks.md
- 必须等用户审核通过（审核点B）后，才能执行 /m-task 生成下一份文档
- 生成 design.md 后，必须同步更新 `./doc/spec/待审核清单.md`

---

**输入**：`/m-design` 后可选指定变更名称（如 `/m-design add-buff-system`）。如省略，从对话上下文推断；如有歧义，列出可用变更供选择。

**步骤**

1. **选择变更**

   如果提供了名称，直接使用。否则：
   - 从对话上下文推断用户提到的变更
   - 如果只有一个活跃变更，自动选择
   - 如果有歧义，使用 AskUserQuestion 让用户选择

2. **定位变更目录**

   变更目录位于 `./doc/spec/<功能模块>/changes/<名称>/`（分布式结构）。

   搜索已存在的 proposal.md：
   ```
   ./doc/spec/**/changes/<名称>/proposal.md
   ```

   如果找不到，提示用户先运行 `/m-propose` 创建提案。

3. **前置审核检查（审核点A）**

   读取变更目录下的 `proposal.md` 文件。

   在文档末尾查找 `## 审核记录` 区块，检查是否存在 `审核点A` 且 `状态` 包含 `✅ 通过`。

   **如果审核未通过或未找到审核记录**：
   ```
   ## 无法执行

   审核点A（Proposal 审核）尚未通过。
   请先在 proposal.md 末尾填写审核记录，标记为"✅ 通过"后再执行此指令。

   文件位置：./doc/spec/<功能模块>/changes/<名称>/proposal.md
   ```
   **阻止执行，不继续后续步骤。**

3.5. **文件系统解锁（审核点A通过后自动执行）**

   审核点A检查通过后，自动解锁 design.md 的写入权限：
   ```bash
   bash .claude/hooks/checkpoint-lock.sh unlock <变更目录> A
   ```
   如果 design.md 当前是只读的，此步骤会移除只读属性。

4. **读取上下文**

   - 读取变更目录下的 `proposal.md` 全文
   - **从 proposal.md 的 Front Matter 中提取 `spec_path`**，用于定位 rule.md
   - 读取项目架构信息：`./doc/.claude/CLAUDE.md` 中的架构模式和编码规范
   - **【必读】读取技术规格文档**（优先，减少 token 消耗）：
     - 根据 proposal 中涉及的系统模块，读取 `doc/spec/19-技术文档/客户端/` 下对应的详细子文档
     - 探索现有代码（仅当技术文档信息不足时，作为补充参考）
   - 读取设计文档模板：`./doc/.claude/docs/input/template/04-设计文档模板.md`
   - **【必读】读取测试用例模板**：`./doc/.claude/docs/input/template/09-TestCases 测试用例模板.md`
     - 全文读取 21 个测试分类的检查清单
     - 识别该功能需要特殊考虑的测试场景（如边界条件、网络异常、数据持久化、概率测试等）
     - 将测试相关的风险点纳入设计决策，在 design.md 第 8.4 节"测试覆盖策略"中填写
   - 与主程序沟通确认技术方案的可行性（审核点 B 需要主程序确认）

4.5. **读取或创建 rule.md（开发经验文档）**

   **rule.md 定位规则**：
   - 从 proposal.md 的 `spec_path` 推导 rule.md 位置
   - 推导规则：取 spec_path 的父目录 + `rule.md`
   - 例如：`spec_path: 03-物品装备系统/采集系统图鉴/采集系统图鉴.md` → `rule.md: doc/spec/03-物品装备系统/采集系统图鉴/rule.md`

   **读取 rule.md**（如存在）：
   - 重点关注"必读清单"、"禁区/坑点"章节
   - 将相关经验纳入技术设计决策
   - 确保设计方案不违反已知的禁区

   **创建 rule.md**（如不存在）：
   - 使用模板 `./doc/.claude/docs/input/template/10-rule模板.md` 创建空的 rule.md
   - 输出："✅ 已在 `<功能子目录>/` 下创建 rule.md 模板"

4.6. **读取 AI 经验规则（Feedback Loop 沉淀）**

   **读取 `.claude/rules/ai-lessons.md`**（如存在）：
   - 该文件由 `/m-feedback` 维度4自动沉淀，包含高频扣分项和历史经验
   - 将相关经验纳入设计决策，避免重复犯已知错误
   - 例如：如果历史显示"接口定义常缺少错误码"，则确保本次设计包含完整错误码

5. **生成 design.md**

   根据 proposal 内容和项目架构生成设计文档，按模板结构填写各章节。

   **Front Matter**：
   - 继承 proposal.md 中的 `spec_path` 字段

   ### MGame 特化
   - Manager 层设计：继承 ManagerTemplate<T>，InitManager 注册
   - PureMVC UI 设计：Facade/Proxy/Mediator/Command 结构
   - 配置表设计：Excel 字段定义，引用关系
   - 战斗系统：定点运算（万分比），BattleUnit/Buff/Skill 扩展
   - 协议设计：Proto 消息 + Router 注册

6. **写入文件**

   将 design.md 写入 `./doc/spec/<功能模块>/changes/<名称>/design.md`

7. **附加审核点B模板**

   在 design.md 末尾附加审核记录模板：

   ```markdown
   ---

   ## 审核记录
   ### 审核点B - Design审核
   - **审核人**：___（策划）___（制作人）___（主程序）
   - **审核日期**：___
   - **状态**：⏳ 待审核

   #### 检查项
   - [ ] design 与策划需求一致
   - [ ] 技术方案合理
   - [ ] 系统关联点清晰
   - [ ] 无明显设计漏洞
   - [ ] 主程序确认可行

   #### 发现的问题
   1.

   #### 批准意见
   - 是否可进入任务阶段：Yes / No
   - 是否需要重新调用AI修改：Yes / No
   - 额外建议：
   ```

8. **更新待审核清单**

   在 `./doc/spec/待审核清单.md` 中：
   - 将本变更的 Proposal 阶段状态更新为 `✅ 已审`
   - 将 Design 阶段从 `-` 更新为 `⏳ 待审`，补充文档链接
   - 在"最近更新"表中添加记录
   - 如果变更条目尚不存在，则新增完整条目

9. **自动迭代循环（可选，默认启用）**

   生成 design.md 后，自动启动迭代循环提升文档质量：

   ```
   ┌──────────┐      ┌──────────┐
   │ Executor │ ──→ │ Evaluator │
   │ 执行Agent│      │ 评估Agent │
   └──────────┘      └──────────┘
        ↑                  │
        └──────────────────┘
              迭代修复
   ```

   **迭代流程**：
   1. 评估Agent审核文档（完整性检查）
   2. 如有 HIGH 问题（如引用无效、模板缺失），执行Agent修复
   3. 循环直到：无 HIGH + 分数≥8/10
   4. 最大迭代次数：4次

   **跳过迭代**：`/m-design --no-iterate`

10. **自动质量评估（Feedback Loop）**

    迭代收敛后，执行最终文档质量评估：
    - 按 /m-feedback 维度二的 design 检查项评分（架构完整性、数据结构定义、接口定义、引用有效性）
    - 将评估结果追加到 `production/ai-metrics/scorecard.md`
    - 输出简要评分：`文档质量：X.X/10 [缺失项：...]`

**完成后输出**

```
## Design 已生成：<变更名称>

文件位置：./doc/spec/<功能模块>/changes/<名称>/design.md

包含内容：
- 设计概述与关键决策
- 系统架构与模块关系
- 详细设计（Manager/UI/配置表/战斗/协议）
- 数据结构与接口定义
- 性能考量与平台兼容性

迭代状态：已收敛（N次迭代） / 强制结束（4次上限）

请完成审核点B（策划+制作人审核）后运行 /m-task 生成任务清单。
```

**注意**
- 审核点A未通过时必须阻止执行，不可跳过
- **只生成 design.md，不生成其他文档**
- 只填写与本次变更相关的设计章节，无关章节可省略
- `context` 和 `rules`（如从外部获取）是对你的约束，不要复制到输出文件
- **返工场景**：如果已存在 design.md 且审核点B标记为 `❌ 需重做`，读取末尾审核意见，根据反馈修改后覆盖重写文档。保留原审核记录，在下方追加新一轮审核模板。待审核清单状态标记为 `🔄 返工中`
- **审核状态更新规则**：人类只需在"批准意见"中填写 `Yes` 或 `No`，AI 负责根据填写结果自动更新审核状态（`⏳ 待审核` → `✅ 通过` 或 `❌ 需重做`）
- **待审核清单链接规则**：每个阶段的状态必须是可点击的链接，格式为 `[状态](./模块/changes/变更名/文件.md)`，例如 `[⏳ 待审](./03-物品装备系统/changes/item-operation-optimize/design.md)`

$ARGUMENTS
