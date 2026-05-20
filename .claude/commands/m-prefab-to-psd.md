---
description: "Prefab 转 PSD。填写 .prefab 文件路径后执行，导出 PSD + config.json 文件。"
---

使用 skill 工具加载名为 "m-psd-to-prefab" 的 skill，获取完整的转换流程说明。

## 参数

$ARGUMENTS

## 执行规则

**第零步：路径推断（必须在执行脚本前完成）**

1. **项目根** `<ROOT>` = 当前工作目录（包含 `.claude/` 的目录），用绝对路径
2. **脚本目录** `<SCRIPTS>` = `<ROOT>/doc/.claude/skills/m-psd-to-prefab/scripts/`
3. **Unity 工程目录** `<UNITY>` = `<ROOT>/project/` 下包含 `Assets/` 的子目录，自动检测（如 `MGameClient`），用绝对路径
4. 所有路径参数（`--prefab`、`--project`、`--output`、`--config`）必须用**绝对路径**传递，禁止使用相对路径

**第一步：检查参数**

检查 `$ARGUMENTS` 是否包含有效的 `.prefab` 文件路径（文件名或完整路径）。

- 如果 `$ARGUMENTS` 为空、为空白、或不包含 `.prefab` 文件 → **必须使用 AskUserQuestion 工具询问用户**：
  > "请输入 Prefab 文件路径（例如 project/MGameClient/Assets/UI/PanelUI/EMail/EmailPage.prefab）"
  **等待用户提供有效的 .prefab 文件路径后才能继续。不要猜测或使用默认路径。**

- 如果 `$ARGUMENTS` 包含 `.prefab` 路径 → 继续执行下面的流程

### 传入 `.prefab` 文件 → 反向流程（Prefab → PSD + config）

从文件路径自动推断参数：
- **module**：从 prefab 路径中提取，如 `project/MGameClient/Assets/UI/PanelUI/EMail/EmailPage.prefab` → module = `EMail`
- **page/component 名称**：prefab 文件名去掉 `.prefab` 后缀
- **类型判断**：名称以 `Item`/`Cell`/`Slot`/`Widget`/`Element`/`Entry` 结尾，或位于 Component 子目录下 → Component 级，否则 → Page 级

**PSD 和 config 导出目录**：
- Page 级：`<ROOT>/art/Auto_PSD/PanelUI/<module>/<name>.psd` + `<name>_config.json`
- Component 级：`<ROOT>/art/Auto_PSD/PanelUI/<module>/Component/<name>.psd` + `<name>_config.json`

按 SKILL.md 中的"无损往返流程"步骤 1 执行（parse_prefab.js + gen_psd.js --config），所有路径用绝对路径。