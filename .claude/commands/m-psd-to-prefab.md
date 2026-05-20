---
description: "PSD 转 Prefab。填写 .psd 文件路径后执行，自动生成 Unity .prefab 文件。"
---

使用 skill 工具加载名为 "m-psd-to-prefab" 的 skill，获取完整的转换流程说明。

## 参数

$ARGUMENTS

## 执行规则

**第零步：路径推断（必须在执行脚本前完成）**

1. **项目根** `<ROOT>` = 当前工作目录（包含 `.claude/` 的目录），用绝对路径
2. **脚本目录** `<SCRIPTS>` = `<ROOT>/doc/.claude/skills/m-psd-to-prefab/scripts/`
3. **Unity 工程目录** `<UNITY>` = `<ROOT>/project/` 下包含 `Assets/` 的子目录，自动检测（如 `MGameClient`），用绝对路径
4. 所有路径参数（`--psd`、`--project`、`--export`、`--config`）必须用**绝对路径**传递，禁止使用相对路径

**第一步：检查参数**

检查 `$ARGUMENTS` 是否包含有效的 `.psd` 文件路径（文件名或完整路径）。

- 如果 `$ARGUMENTS` 为空、为空白、或不包含 `.psd` 文件 → **必须使用 AskUserQuestion 工具询问用户**：
  > "请输入 PSD 文件路径（例如 art/Auto_PSD/PanelUI/EMail/EmailPage.psd）"
  **等待用户提供有效的 .psd 文件路径后才能继续。不要猜测或使用默认路径。**

- 如果 `$ARGUMENTS` 包含 `.psd` 路径 → 继续执行下面的流程

### 传入 `.psd` 文件 → 正向流程（PSD → Prefab）

从文件路径自动推断参数：
- 如果 PSD 位于 `art/Auto_PSD/PanelUI/<module>/` 下，自动提取 module
- 如果 PSD 位于 `art/Auto_PSD/PanelUI/<module>/Component/` 下，自动提取 module，输出到对应 Component 子目录
- 如果同目录下存在 `<name>_config.json`，自动使用 --config 参数（无损还原）
- **page 名称**：PSD 文件名去掉 `.psd` 后缀

按 SKILL.md 中的流程执行，所有路径用绝对路径：
- 有 config → 无损往返流程步骤 3（parse_psd.js + gen_prefab.js --config）
- 无 config → 正向流程（parse_psd.js + gen_prefab.js，有损推断）