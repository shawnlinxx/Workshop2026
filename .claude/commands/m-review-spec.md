---
description: Spec compliance review - check if implementation matches spec documents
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


# /m-review-spec - 规格符合性检查

检查代码实现是否符合 OpenSpec 规格文档中的要求。

**Input**: change 名称，或指定文件路径

**用法示例**：
- `/m-review-spec combat-system` （检查 combat-system change 的实现）
- `/m-review-spec wasteland-extraction-web --spec enemy-ai`
- `/m-review-spec --file BattleManager.cs --spec combat`

---

## 检查目标

对比 spec 文档中的 Requirements 和实际代码实现，检查：

| 检查项 | 说明 |
|-------|------|
| **Requirements 覆盖** | spec 中定义的每个 Requirement 是否都有对应实现 |
| **Scenario 满足** | spec 中的 Given-When-Then 场景是否被正确实现 |
| **数据结构一致** | 代码中的数据结构是否与 spec 定义一致 |
| **接口签名** | 方法/函数签名是否与 spec 定义的接口一致 |
| **边界条件** | spec 中定义的边界条件是否被处理 |
| **错误处理** | spec 中定义的错误场景是否有对应处理 |

---

## Steps

1. **解析输入参数**

   - 如果提供 change 名称：读取该 change 下的所有 spec 文档
   - 如果提供 `--spec` 参数：只检查指定的 spec
   - 如果提供 `--file` 参数：只检查指定文件

2. **读取 Spec 文档**

   从变更目录的 `design.md` 和 `proposal.md` 读取规格定义。

   解析 spec 文档，提取：
   - **Requirements**：`SHALL`/`MUST` 标记的强制要求
   - **Scenarios**：`Given-When-Then` 格式的场景
   - **Data Structures**：数据类型定义
   - **Interfaces**：接口/方法签名定义
   - **Constraints**：约束条件

3. **定位相关代码**

   根据 spec 内容，定位需要检查的代码文件：
   
   - 按模块名匹配（如 `combat` spec → `Combat*.cs`）
   - 按类名/方法名匹配
   - 使用项目 SKILL 文档中的目录结构信息

3.5. **读取 rule.md（如存在）**

   如果能确定功能模块的 rule.md 位置：
   - 重点关注"常用代码路径"章节（辅助定位代码文件）
   - 关注"禁区/坑点"章节（检查实现是否规避了已知问题）
   - 关注"术语对照"章节（确保术语理解一致）

4. **执行符合性检查**

   对每个 Requirement：

   **存在性检查**：
   - 该需求是否有对应的代码实现
   - 如果找不到对应实现，标记为 "未实现"

   **完整性检查**：
   - 实现是否覆盖了所有场景
   - 边界条件是否被处理
   - 错误情况是否有处理

   **一致性检查**：
   - 数据结构字段是否一致
   - 方法签名是否一致
   - 常量/枚举值是否一致

5. **生成报告**

   ```markdown
   ## 规格符合性检查报告

   **Change**: <change-name>
   **Specs 检查**: combat, enemy-ai, weapon-data
   **检查时间**: <datetime>

   ### 一、符合性总览

   | Spec | Requirements | 已实现 | 部分实现 | 未实现 |
   |------|-------------|--------|---------|-------|
   | combat | 12 | 10 | 1 | 1 |
   | enemy-ai | 8 | 8 | 0 | 0 |
   | weapon-data | 6 | 5 | 0 | 1 |
   | **总计** | **26** | **23** | **1** | **2** |

   ### 二、详细检查结果

   #### Spec: combat

   ##### ✅ 已实现 (10/12)

   - [REQ-CMB-001] 远程武器射击 → `CombatSystem.Shoot()` ✓
   - [REQ-CMB-002] 近战攻击判定 → `CombatSystem.MeleeAttack()` ✓
   - ...

   ##### ⚠️ 部分实现 (1/12)

   - [REQ-CMB-008] 弹药消耗系统
     - **Spec 要求**：
       > 每次射击 SHALL 消耗相应武器的弹药数量
       > 弹药耗尽时 SHALL 自动切换到近战模式
     - **实际实现**：
       - ✓ 弹药消耗已实现 (`AmmoSystem.Consume()`)
       - ✗ 弹药耗尽自动切换未实现
     - **代码位置**：`AmmoSystem.cs:45-67`

   ##### ❌ 未实现 (1/12)

   - [REQ-CMB-011] 武器过热机制
     - **Spec 要求**：
       > 连续射击 SHALL 累积热量
       > 热量达到阈值时 SHALL 进入过热状态，禁止射击
     - **实际状态**：未找到相关实现
     - **建议**：添加到 tasks.md 作为待办

   ### 三、数据结构对比

   #### WeaponData (combat/spec.md)

   | 字段 | Spec 定义 | 代码实现 | 状态 |
   |------|----------|---------|------|
   | damage | `number` | `int Damage` | ✓ |
   | fireRate | `number` | `float FireRate` | ✓ |
   | magazineSize | `number` | - | ❌ 缺失 |
   | reloadTime | `number` | `float ReloadDuration` | ⚠️ 命名不一致 |

   ### 四、建议操作

   1. **优先修复**：
      - [ ] 实现弹药耗尽自动切换功能
      - [ ] 添加武器过热机制

   2. **同步更新**：
      - [ ] 添加 `magazineSize` 字段到 `WeaponData` 类
      - [ ] 考虑将 `ReloadDuration` 重命名为 `reloadTime` 保持一致

   3. **更新 tasks.md**：
      - [ ] 将未实现的 Requirements 添加为新任务
   ```

6. **可选：更新 tasks.md**

   如果发现未实现的 Requirements，询问用户：
   
   > "发现 2 个未实现的 Requirements，是否添加到 tasks.md？"

---

## Guardrails

- 只读取和分析，不修改代码
- 对于"部分实现"的判定要谨慎，需要有具体依据
- 如果 spec 文档格式不标准，提示用户
- 支持增量检查（只检查变更的 spec 或代码）
- 对于复杂的实现对应关系，标记"需人工确认"

---

## Spec 文档格式要求

为了获得最佳检查效果，spec 文档应遵循以下格式：

```markdown
# Feature: <功能名称>

## Requirement: <需求ID>

<需求描述>

### SHALL/MUST 要求

- 系统 SHALL ...
- 系统 MUST ...

### Scenarios

**Scenario: <场景名称>**
- Given: <前置条件>
- When: <触发动作>
- Then: <预期结果>

## Data Structures

### <类型名称>

| Field | Type | Description |
|-------|------|-------------|
| field1 | type1 | desc1 |

## Interfaces

### <方法名>

```typescript
function methodName(param: Type): ReturnType
```
```

---

## 项目适配

### SA 项目（Unity C#）

Spec 文档位置：`doc/spec/`（相对于项目根目录）

映射关系示例：
- `02-战斗系统/` → `Assets/Scripts/Client/Manager/BattleManager/`
- `05-养成线/装备/` → `Assets/Scripts/Client/UI/Equip/`

### Ngame 项目（TypeScript）

Spec 规格来源：变更目录下的 `design.md`

映射关系示例：
- `design.md` 中的数据结构定义 → `src/systems/combat.ts`
- `design.md` 中的接口定义 → `src/entities/enemy.ts`
