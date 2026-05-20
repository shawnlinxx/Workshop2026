---
description: Code quality review - check async null safety, node validity, memory leaks, and more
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


# /m-review-code - 代码质量审查

对指定文件或目录进行代码质量审查，检查常见的易错问题和潜在风险。

**Input**: 文件路径、目录路径、或 `--git` 检查Git变更文件

**用法示例**：
- `/m-review-code Assets/Scripts/Client/Manager/BattleManager/`
- `/m-review-code PlayerManager.cs`
- `/m-review-code --git` （检查Git未提交的变更）

---

## 检查维度

### Unity C# 检查项

| 类别 | 检查项 | 严重级别 |
|------|--------|---------|
| **异步判空** | await后返回值、UniTask回调参数、网络请求回调、YooAsset资源加载回调 | HIGH |
| **Unity生命周期** | OnDestroy中未清理订阅、协程/UniTask未取消、事件未解绑 | HIGH |
| **节点有效性** | GameObject/Component判空、destroyed检查、空引用访问 | HIGH |
| **内存泄漏** | 未解绑的事件、未释放的资源引用、静态字段持有MonoBehaviour | HIGH |
| **配置表查询** | 循环内查询Table配置表（应提前缓存） | MEDIUM |
| **重复代码** | 相似逻辑可提取公共方法 | MEDIUM |
| **命名规范** | 不符合项目命名约定 | LOW |
| **注释质量** | 复杂逻辑缺少注释 | LOW |

### TypeScript/JavaScript 检查项

| 类别 | 检查项 | 严重级别 |
|------|--------|---------|
| **异步判空** | await后返回值、Promise.then数据、fetch回调 | HIGH |
| **事件清理** | addEventListener未配对removeEventListener | HIGH |
| **空值访问** | 可选链缺失、可能为undefined的访问 | HIGH |
| **内存泄漏** | 定时器未清理、闭包持有大对象 | HIGH |
| **类型安全** | any类型滥用、类型断言过多 | MEDIUM |

---

## Steps

1. **解析输入参数**

   - 如果是 `--git`：获取Git变更文件列表
     ```bash
     git diff --name-only HEAD
     git diff --name-only --cached
     ```
   - 如果是目录：获取目录下所有代码文件（.cs/.ts/.tsx/.js）
   - 如果是文件：直接使用该文件

2. **读取待检查的文件**

   对每个文件，使用 Read 工具读取内容。

2.5. **读取 rule.md（如存在）**

   如果能确定代码所属功能模块的 rule.md 位置：
   - 重点关注"禁区/坑点"章节
   - 将 rule.md 中记录的禁止行为加入检查项
   - 确保代码没有违反已知的坑点

3. **执行检查**

   对每个文件逐项检查：

   **异步判空检查**：
   - 查找 `await` 语句，检查返回值是否有判空处理
   - 查找回调函数参数，检查是否有空值检查
   - 特别关注：网络请求、资源加载、数据库查询

   **Unity生命周期检查**：
   - 检查 `OnEnable` 中的订阅是否在 `OnDisable`/`OnDestroy` 中取消
   - 检查 `StartCoroutine` 是否在适当位置 `StopCoroutine`
   - 检查 UniTask 是否使用了 `CancellationToken`

   **节点有效性检查**：
   - 查找 `GetComponent`、`transform`、`gameObject` 访问
   - 检查是否有 `null` 检查或 `?` 可空访问

   **内存泄漏检查**：
   - 查找 `+=` 事件订阅，确认有配对的 `-=`
   - 检查静态字段是否持有 `MonoBehaviour` 或 `GameObject`
   - 查找 `Action`、`Func`、`delegate` 订阅

   **配置表查询检查**：
   - 查找循环（`for`、`foreach`、`while`）内部的 Table/配置查询
   - 建议提取到循环外部

4. **生成报告**

   按以下格式输出：

   ```markdown
   ## 代码审查报告

   **检查范围**：<files or directory>
   **检查时间**：<datetime>
   **检查文件数**：N

   ### 发现的问题

   #### 1. [HIGH] 异步判空
   - **文件**：`PlayerManager.cs:142`
   - **问题**：await后未判空
   - **当前代码**：
     ```csharp
     var result = await NetworkManager.Instance.SendRequest(req);
     result.Data.ToString(); // result可能为null
     ```
   - **建议修改**：
     ```csharp
     var result = await NetworkManager.Instance.SendRequest(req);
     if (result?.Data != null) {
         result.Data.ToString();
     }
     ```

   #### 2. [MEDIUM] 配置表循环查询
   - **文件**：`BattleFlow.cs:89`
   - **问题**：循环内查询配置表
   - **建议**：在循环前缓存查询结果

   ### 统计

   | 级别 | 数量 |
   |------|------|
   | HIGH | 2 |
   | MEDIUM | 3 |
   | LOW | 1 |
   | **总计** | **6** |

   ### 建议操作

   1. 优先修复 HIGH 级别问题
   2. MEDIUM 级别问题建议在本次提交前修复
   3. LOW 级别问题可后续迭代改进
   ```

5. **可选：自动修复**

   对于简单问题（如添加判空），询问用户是否自动修复：
   
   > "发现 3 个可自动修复的问题，是否自动应用修复？"

---

## Guardrails

- 只读取和分析代码，默认不修改文件
- 自动修复需要用户确认
- 对于不确定的问题标记为 "需人工确认"
- 支持增量检查（只检查变更文件）
- 检查结果按严重级别排序（HIGH → MEDIUM → LOW）
- 对于大型代码库，限制单次检查文件数量（建议 < 20个文件）

---

## 项目适配

### SA 项目（Unity C#）

特别关注：
- `BattleManager/` 下的战斗逻辑
- `ProtoBuf/Processors/` 下的网络回调
- `YooAsset/` 相关的资源加载
- `GameEventManager` 事件订阅/解绑
- `Table/` 配置表查询

### Ngame 项目（TypeScript/Phaser）

特别关注：
- Phaser Scene 的 `create`/`destroy` 生命周期
- 事件监听器清理
- 对象池使用
- 异步资源加载
