# SKILL：PSD ↔ Prefab 转换

> ⚠️ **N/A** — 本技能为 Unity 专用（PSD↔Prefab 转换），BattleCity 项目（Canvas 游戏）不适用。

> 本 skill 由 `/m-psd-to-prefab` 和 `/m-prefab-to-psd` 两个命令使用。
> 脚本位于 `scripts/` 目录，需根据实际 Unity 工程结构实现。

---

## 目录结构

```
.claude/skills/m-psd-to-prefab/
├── SKILL.md          ← 本文件（流程说明）
└── scripts/
    ├── parse_psd.js      ← 解析 PSD 文件结构
    ├── gen_prefab.js     ← 根据 PSD/config 生成 Unity Prefab
    ├── parse_prefab.js   ← 解析 Unity Prefab 结构
    └── gen_psd.js        ← 根据 Prefab/config 生成 PSD 文件
```

---

## 正向流程（PSD → Prefab）

```
art/Auto_PSD/PanelUI/<module>/<name>.psd
        ↓  parse_psd.js
  中间表示（图层树 JSON）
        ↓  gen_prefab.js [--config <name>_config.json]
project/MGameClient/Assets/UI/PanelUI/<module>/<name>.prefab
```

**有 config（无损还原）**：
```bash
node scripts/parse_psd.js --psd <abs_path_to_psd> --output /tmp/psd_tree.json
node scripts/gen_prefab.js --input /tmp/psd_tree.json --config <abs_path_to_config> --project <abs_unity_root> --export <abs_output_prefab>
```

**无 config（有损推断）**：
```bash
node scripts/parse_psd.js --psd <abs_path_to_psd> --output /tmp/psd_tree.json
node scripts/gen_prefab.js --input /tmp/psd_tree.json --project <abs_unity_root> --export <abs_output_prefab>
```

---

## 反向流程（Prefab → PSD + config）（无损往返步骤1）

```
project/MGameClient/Assets/UI/PanelUI/<module>/<name>.prefab
        ↓  parse_prefab.js
  中间表示（组件树 JSON）
        ↓  gen_psd.js --config
art/Auto_PSD/PanelUI/<module>/<name>.psd + <name>_config.json
```

```bash
node scripts/parse_prefab.js --prefab <abs_path_to_prefab> --project <abs_unity_root> --output /tmp/prefab_tree.json
node scripts/gen_psd.js --input /tmp/prefab_tree.json --config --output <abs_output_psd>
```

---

## 目录约定

| 类型 | PSD 路径 | Prefab 路径 |
|------|---------|------------|
| Page 级 | `art/Auto_PSD/PanelUI/<module>/<name>.psd` | `Assets/UI/PanelUI/<module>/<name>.prefab` |
| Component 级 | `art/Auto_PSD/PanelUI/<module>/Component/<name>.psd` | `Assets/UI/PanelUI/<module>/Component/<name>.prefab` |

---

## 类型判断规则

名称以 `Item`/`Cell`/`Slot`/`Widget`/`Element`/`Entry` 结尾 → Component 级  
否则 → Page 级

---

## 注意事项

- 所有路径参数必须用**绝对路径**，禁止相对路径
- Unity 工程目录自动检测：`project/` 下包含 `Assets/` 的子目录
- 脚本尚未实现时，命令会提示"脚本不存在，请先实现"
