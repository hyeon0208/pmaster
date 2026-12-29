# Plan

{{name}} 的技术与平台决定。产品政策见 `product/PRODUCT.md`。本项目是已有项目，已连接 pmaster（`scripts/pmx-init --adopt`）。现有代码是约定的标准，`docs/reference-code/` 指向这些代码。

## Stack

每个选择一行,原因写在决策记录(`docs/adr/NNNN-….md`)并链接。版本遵循 `docs/reference-code/` 的基准版本。数据职责、认证和并发不写在这里,写在服务 Wiki(`docs/wiki/`);有自己文档体系的项目写在那里。

| 领域 | 选择 | 版本 | 决策记录 |
|---|---|---|---|
| 后端 | {{backend}} | — | — |
| 前端 | {{frontend}} | — | — |
| 设计 | {{design}} | — | — |
| 基础设施 | {{infra}} | — | — |
| 托管 | 待定 | — | — |
| Git 模式 | `{{gitMode}}` (见 `docs/pmaster/configuration.md`) | — | — |
| 文档语言 | `{{docsLanguage}}` | — | — |

## Checks

`scripts/verify` 运行 `workflow.config.json` 中的 `checks`，代替默认的后端与前端检查（变更路径匹配 `paths` 时运行；`--all` 时全部运行）。

{{checks}}

## Local run

启动应用的命令。存在本节时，`verify` 与 `design-sync` 技能用它代替 `scripts/dev-up`。技能按英文标题查找，请保留英文标题。

{{localRun}}

## Differences from pmaster

与 pmaster 基准不同之处。由人选择要修改的项目，每项修改与连接分开提交。未选择的项目保持不变。

{{differences}}
