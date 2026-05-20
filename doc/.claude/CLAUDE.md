# doc/.claude — AI 辅助文档工作流配置

## 用途

本目录为 OpenSpec 文档工作流提供：
- 工作流规则（`docs/workflow/WORKFLOW-RULES.md`）
- 文档模板（`docs/input/template/`）
- 专用技能脚本（`skills/`）

## 模板索引

| 编号 | 模板 | 对应命令 |
|------|------|---------|
| 04 | 设计文档模板 | `/m-design` |
| 05 | 会话总结模板 | `/m-review` |
| 06 | 代码审查表单 | `/m-apply` 完成后 |
| 07 | Proposal 模板 | `/m-propose` |
| 08 | Task 任务清单模板 | `/m-task` |
| 09 | TestCases 测试用例模板 | `/m-task` |
| 10 | rule 模板 | 所有命令自动创建 |

## 路径约定

- 项目根识别标志：同时包含 `doc/.claude/` 和 `doc/.opencode/`
- 变更目录格式：`doc/spec/<功能模块>/changes/<名称>/`
- 归档目录格式：`doc/spec/<功能模块>/changes/archive/YYYY-MM-DD-<名称>/`
