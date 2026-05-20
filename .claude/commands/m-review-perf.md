---
description: Performance review - check object creation, loops, caching, GC allocation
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


# /m-review-perf - 性能检查

对指定文件或目录进行性能审查，检查常见的性能问题和GC分配热点。

**Input**: 文件路径、目录路径、或 `--git` 检查Git变更文件

**用法示例**：
- `/m-review-perf Assets/Scripts/Client/Manager/BattleManager/`
- `/m-review-perf BattleEngine.cs`
- `/m-review-perf --git`

---

## 核心原则

**性能优先原则**（极高优先级）：
- 避免重复计算
- 缓存引用
- 复用不新建
- 延迟初始化

**AI生成代码后自动审查流程**：
对象创建（多次new能否合并）→ 循环（嵌套/重复计算/数据结构）→ 临时变量（立即丢弃是否必要）→ 直接给最优方案

---

## 检查维度

### Unity C# 性能检查项

| 场景 | 禁止 | 正确做法 | 严重级别 |
|------|-----|---------|---------|
| **对象创建** | 循环内 `new`、频繁 `Instantiate` | 使用对象池 | HIGH |
| **GetComponent** | `Update`/`FixedUpdate` 中调用 | `Awake`/`Start` 中缓存 | HIGH |
| **Find系列** | `GameObject.Find`、`FindObjectOfType` | 缓存引用、依赖注入 | HIGH |
| **字符串拼接** | 循环内 `string +` | `StringBuilder`、字符串池 | HIGH |
| **LINQ** | 热路径中使用 LINQ | `for` 循环 + 预分配 | MEDIUM |
| **foreach** | 热路径中 `foreach`（产生GC） | `for` 循环 | MEDIUM |
| **装箱** | 值类型装箱（泛型约束缺失） | 添加 `struct` 约束 | MEDIUM |
| **ToList/ToArray** | 频繁调用产生新数组 | 复用 `List<T>`、预分配 | MEDIUM |
| **反射** | 运行时反射调用 | 缓存 `MethodInfo` 或代码生成 | MEDIUM |
| **Vector运算** | `Vector3.Distance` 比较（开方） | 使用 `sqrMagnitude` 比较 | LOW |
| **Camera.main** | 直接访问（有查找开销） | 缓存 `Camera` 引用 | LOW |

### TypeScript/JavaScript 性能检查项

| 场景 | 禁止 | 正确做法 | 严重级别 |
|------|-----|---------|---------|
| **对象创建** | 热路径中 `new Object()`、`{}` | 对象池复用 | HIGH |
| **数组操作** | `concat`、`slice` 产生新数组 | 原地操作、预分配 | HIGH |
| **闭包** | 热路径中创建新函数 | 提取到外部、绑定缓存 | MEDIUM |
| **DOM操作** | 频繁读写DOM | 批量操作、虚拟DOM | MEDIUM |
| **JSON序列化** | 热路径中 `JSON.parse/stringify` | 缓存或避免 | MEDIUM |

---

## Steps

1. **解析输入参数**

   - 如果是 `--git`：获取Git变更文件列表
   - 如果是目录：获取目录下所有代码文件
   - 如果是文件：直接使用该文件

2. **识别热路径**

   首先识别代码中的热路径（高频执行路径）：
   
   **Unity C# 热路径**：
   - `Update()`、`FixedUpdate()`、`LateUpdate()`
   - `OnGUI()`
   - 战斗循环中的 tick 方法
   - 事件处理器（高频触发）
   
   **TypeScript 热路径**：
   - Phaser `update()` 方法
   - 游戏循环中的帧更新
   - 高频事件处理器（input、collision）

2.5. **读取 rule.md（如存在）**

   如果能确定代码所属功能模块的 rule.md 位置：
   - 重点关注"禁区/坑点"章节中的性能相关条目
   - 将 rule.md 中记录的性能禁忌加入检查项

3. **执行性能检查**

   **对象创建检查**：
   - 在热路径中查找 `new` 关键字
   - 查找 `Instantiate`、`CreateInstance` 调用
   - 检查是否可以使用对象池替代

   **GetComponent检查**：
   - 查找热路径中的 `GetComponent<T>()`
   - 检查是否有对应的缓存字段

   **循环优化检查**：
   - 查找循环内的重复计算
   - 检查循环条件中的方法调用（如 `list.Count`）
   - 查找嵌套循环可优化点

   **字符串检查**：
   - 查找循环内的字符串拼接（`+`、`$""`）
   - 建议使用 `StringBuilder`

   **LINQ检查**：
   - 查找热路径中的 LINQ 调用
   - 特别关注 `Where`、`Select`、`ToList`、`ToArray`

   **数学运算检查**：
   - 查找 `Vector3.Distance`、`Vector3.magnitude`
   - 建议使用 `sqrMagnitude` 比较

4. **生成报告**

   ```markdown
   ## 性能审查报告

   **检查范围**：<files or directory>
   **检查时间**：<datetime>
   **热路径识别**：Update() x 3, BattleEngine.Tick() x 1

   ### 发现的问题

   #### 1. [HIGH] 热路径中GetComponent
   - **文件**：`BattleUnitRole.cs:156` (在 `Update()` 中)
   - **问题**：每帧调用 GetComponent
   - **当前代码**：
     ```csharp
     void Update() {
         var animator = GetComponent<Animator>();
         animator.SetFloat("Speed", speed);
     }
     ```
   - **建议修改**：
     ```csharp
     private Animator _animator;
     
     void Awake() {
         _animator = GetComponent<Animator>();
     }
     
     void Update() {
         _animator.SetFloat("Speed", speed);
     }
     ```
   - **性能影响**：每帧节省约 0.1-0.5ms

   #### 2. [HIGH] 循环内对象创建
   - **文件**：`BattleFlow.cs:234`
   - **问题**：循环内创建新对象
   - **建议**：使用对象池或预分配列表

   #### 3. [MEDIUM] LINQ在热路径
   - **文件**：`EnemyAI.cs:89` (在 `FixedUpdate()` 中)
   - **问题**：使用 `.Where().ToList()`
   - **建议**：改用 for 循环 + 预分配列表

   ### 性能影响估算

   | 问题 | 频率 | 预估影响 |
   |------|------|---------|
   | GetComponent in Update | 每帧 | ~0.3ms/帧 |
   | 循环内new | 每帧10次 | ~1.0ms/帧 |
   | LINQ in FixedUpdate | 50Hz | ~0.5ms/帧 |
   | **总计** | | **~1.8ms/帧** |

   ### 统计

   | 级别 | 数量 |
   |------|------|
   | HIGH | 2 |
   | MEDIUM | 3 |
   | LOW | 1 |
   | **总计** | **6** |

   ### 优化建议

   1. **立即修复**：HIGH 级别问题会显著影响帧率
   2. **建议修复**：MEDIUM 级别问题在目标设备上可能有明显影响
   3. **可选优化**：LOW 级别问题在高端设备上影响不大
   ```

5. **对比分析（可选）**

   如果用户提供了性能分析数据（Profiler导出），可以结合分析：
   - 对比代码中的问题与实际性能热点
   - 聚焦真正影响性能的代码

---

## Guardrails

- 只读取和分析代码，不修改文件
- 重点关注热路径，避免过度优化冷路径
- 提供性能影响估算，帮助决策优先级
- 对于不确定是否是热路径的代码，标记"需确认调用频率"
- 避免为了微小优化牺牲代码可读性

---

## 项目适配

### SA 项目（Unity C#）

特别关注：
- `BattleManager/` 战斗引擎的 tick 循环
- `BattleUnitRole` 角色单位更新
- `BattleSkill` 技能效果计算
- `BattleBuff` Buff tick 处理
- `Bullet` 弹道更新

### Ngame 项目（TypeScript/Phaser）

特别关注：
- Phaser Scene 的 `update()` 方法
- 碰撞检测回调
- 粒子系统更新
- AI 状态机 tick
