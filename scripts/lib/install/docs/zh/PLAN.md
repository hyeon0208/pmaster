# Plan

记录 {{name}} 的技术与平台决定。产品策略见 `product/PRODUCT.md`。

## Stack

每个选择一行,原因写在决策记录(`docs/adr/NNNN-….md`)并链接。版本遵循 `docs/reference-code/` 的基准版本。数据职责、认证和并发不写在这里,写在服务 Wiki(`docs/wiki/`,列表见 `docs/wiki/index.md`)。

| 领域 | 选择 | 版本 | 决策记录 |
|---|---|---|---|
| 后端 | Kotlin + Spring Boot (`backend/`, `{{kotlinPackage}}`) | — | — | <!-- if:backend -->
| 数据库 | PostgreSQL (`{{db}}`) | — | — | <!-- if:backend -->
| 后端 | 无 | — | — | <!-- if:!backend -->
| 前端 | {{frontendLabel}} (`web/`) | — | — | <!-- if:frontend -->
| 前端 | 无 | — | — | <!-- if:!frontend -->
| 设计 | {{designLabel}} | — | — |
| 基础设施 | Terraform(`infra/`)。先在此确定提供商、运行时和 state backend,再编写资源 | — | — | <!-- if:infra -->
| 基础设施 | 无 | — | — | <!-- if:!infra -->
| 托管 | 待定 | — | — |
| Git 模式 | `{{gitMode}}` (见 `docs/pmaster/configuration.md`) | — | — |
| 文档语言 | `{{docsLanguage}}` | — | — |

没有后端,前端没有 API 契约检查。添加后端时,从 pmaster 前端骨架取回 `check:api` 和 `api:types`。 <!-- if:frontend-only -->
