# 上下文交接 — BattleCity 项目适配

> 生成时间：2026-06-01
> 上一个会话：将 OpenSpec 工作流从通用 MGame 模板全面适配到 BattleCity 项目

---

## 我们做了什么

1. **全面适配 OpenSpec 到 BattleCity 项目**
   - schema.yaml：所有占位符已填充（JavaScript/Canvas/无服务端/7层BattleCity架构）
   - CLAUDE.md：编码规范、架构、专家文档全部替换
   - 模板文件（6个）：系统层、检查项、数据结构全部替换
   - 测试子模板：删除旧的6个（战斗技能/关卡副本/经济交易/角色成长/社交/UI基础），创建新的6个（精灵实体/AI控制/场景流程/渲染音效/关卡地图/碰撞物理）
   - 命令文件（20个）：全部适配 BattleCity 上下文
   - Agent 定义（2个）：evaluator/executor 检查项替换
   - Hooks：新增 PowerShell 版 checkpoint-lock.ps1（Windows NTFS 兼容）
   - Skills：PSD/Prefab 技能标记 N/A

2. **创建 3 个专家知识文档**
   - `.claude/docs/experts/sprite-collision-expert.md` — Sprite 继承体系、碰撞检测、Factory 模式
   - `.claude/docs/experts/ai-state-expert.md` — 状态机、AI 控制器、冰冻道具
   - `.claude/docs/experts/scene-flow-expert.md` — 场景管理、关卡编排、Stages.js 格式

---

## 项目技术栈

- 语言：JavaScript (ES5)
- 渲染：HTML5 Canvas 2D
- UI：jQuery 1.7.2
- 测试：Jasmine 1.2.0
- 无服务端、无协议、无配置表工具
- 源代码：`BattleCity-master/`

---

## 当前目录结构

```
d:\AIArttest\Workshop2026\Workshop2026\
├── .claude/
│   ├── commands/       (20 个 m-*.md)
│   ├── agents/         (evaluator.md, executor.md)
│   ├── docs/
│   │   ├── experts/    (3 个专家文档)
│   │   ├── input/template/  (6 个模板 + 6 个子模板)
│   │   └── workflow/
│   ├── hooks/          (checkpoint-lock.sh/.ps1, session-start.sh, validate-commit.sh)
│   ├── rules/ai-lessons.md
│   ├── skills/m-psd-to-prefab/ (N/A)
│   ├── schema.yaml
│   └── settings.json
├── BattleCity-master/  (游戏源代码)
├── doc/spec/           (策划文档)
├── production/ai-metrics/scorecard.md
└── CLAUDE.md
```

---

## 下一步可以做的事

### 优先级高
- 运行 `/m-explore` 探索 BattleCity 代码库，验证专家文档中的类名/方法名是否准确
- 运行 `/m-propose` 端到端测试，确认工作流正常运作

### 优先级中
- 补充 `doc/spec/` 下的功能模块目录结构（适配 BattleCity 的模块划分）
- 为常见功能创建示例 rule.md

### 优先级低
- 删除 `.claude/skills/m-psd-to-prefab/scripts/` 下的空脚本（Unity 专用，不再需要）