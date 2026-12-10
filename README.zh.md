# pmaster
<!-- updated: 2026-12-10 -->

用 AI 编码代理构建服务的项目模板和工作方式。大部分人工审批由机器检查和独立的评审代替。

语言: [English](README.md) | [한국어](README.ko.md) | 中文

## 简介

pmaster 为新项目或已有项目提供一套 AI 编码代理(优先 Claude Code)遵循的固定工作方式。人批准要做什么以及做到什么程度算完成。之后是否完成由脚本决定:`scripts/verify` 运行检查和已批准的 acceptance 条目,`scripts/audit-run` 查找被削弱的测试,独立的 judge 代理在干净的副本上重新运行两者。反复出现的错误会变成新的检查。

```mermaid
flowchart LR
  A[pmx-init 或 pmx-adopt] --> B[pmx-plan: intent 和 acceptance 条目]
  B -->|人批准| C[pmx-run: 在功能分支上实现]
  C --> D[scripts/verify 和 audit-run]
  D -->|NOT VERIFIED| C
  D -->|VERIFIED| E[judge 代理在干净副本上重新运行]
  E --> F[scripts/land]
  F -->|人批准或合并 PR| G[main]
```

需要人参与的地方(完整表格见 `pmx-run` 技能):

| 步骤 | 人 |
|---|---|
| 功能的 intent 和 acceptance 条目 | 始终批准 |
| 设计、大改动的计划、难以撤回的决定 | 批准 |
| 合入 main | 批准,或合并 pull request |
| 删除测试、修改已批准的 acceptance 条目 | 审阅;在此之前 verify 一直失败 |
| 部署、删除数据、对外消息 | 始终;guard 会阻止部署命令 |

## 快速开始

1. 克隆 pmaster,用 `scripts/doctor` 检查工具。只有 Java 失败时,仍可创建不含后端的项目(见所需工具)。
2. 在另一个文件夹用 `scripts/pmx-init`(终端向导)或 Claude Code 中的 `/pmx-start`(以对话方式问同样的问题)创建新项目。已有项目用 `scripts/pmx-init --adopt <仓库>` 或 `/pmx-adopt` 连接。
3. 在项目中运行 `npm ci`(有前端时还要 `(cd frontend && npm ci)`)和 `scripts/verify --all`,然后向代理提出功能需求。单独的 `scripts/verify` 只检查 merge-base 之后的改动,所以在刚创建的项目里不会运行任何检查。代理会按 `pmx-plan` 和 `pmx-run` 进行。

```sh
git clone https://github.com/hyeon0208/pmaster.git && cd pmaster
git config core.hooksPath .githooks
scripts/doctor
scripts/pmx-init
```

![scripts/pmx-init 向导](docs/assets/pmx-init.gif)

没有终端时(代理、CI)使用 `scripts/pmx-init --answers <文件> --out <文件夹>`。文件是包含向导问题键的 JSON,格式同 `scripts/test/fixtures/pmx-init/default.answers.json`;每个键的含义见 `/pmx-start` 技能。相同答案生成相同项目。新项目只包含所选技术栈及其技能(`SKILLS.md`)和检查、首次提交和 git hook。

连接已有项目时默认只预览;加 `--yes` 时在 `chore/pmx-adopt` 分支写入 pmaster 的检查、hook 和技能,不改动项目代码(只在 `AGENTS.md`、`CLAUDE.md`、`.gitignore` 末尾追加行)。项目自己的测试命令写入 `workflow.config.json` 的 `checks`。

## 支持范围

| 领域 | 正式支持 | 实验性 | 尚未提供 |
|---|---|---|---|
| 后端 | Kotlin + Spring Boot | — | NestJS |
| 前端 | React + Vite | Next.js | Next.js 全栈 |
| Git 模式(`scripts/pmx-init --mode`) | `fast`(功能分支 → `main`,无 PR)、`team`(功能分支 → `dev`,通过 PR)、`custom` | — | — |
| 设计步骤 | AI 编写的 HTML 页面、无 | — | Pen |
| 项目准备 | `pmx-init`(新项目)、`pmx-adopt`(已有项目) | — | `pmx-update`(重新同步) |
| 文档 | 英文、韩文、中文 | — | — |
| 提交与推送 | 由人运行 `scripts/land` 给出的命令(默认);`git.autoCommit`、`git.autoPush` 时由 AI | — | — |
| 并行会话(`scripts/pmx-session`) | tmux、Herdr | cmux(按文档实现,尚未实际运行) | 其他终端:给出要运行的命令 |

Next.js 在真实项目中使用过之后才会转为正式支持。

## 所需工具

运行 `scripts/doctor` 进行检查。缺少必需工具或版本过低时以 exit 1 结束。

| 工具 | 是否必需 | 用途 |
|---|---|---|
| git | 必需 | 分支、hook、合入 |
| Claude Code(`claude`) | 必需 | 代理及其 hook 和技能 |
| Node.js(`frontend/.nvmrc` 中的版本) | 必需 | 脚本、检查、前端 |
| Java(`backend/build.gradle.kts` 中的版本) | 必需 | 后端构建和测试 |
| Docker | 必需 | 本地数据库(`scripts/dev-up`) |
| GitHub CLI(`gh`) | 必需 | pull request、CI 状态 |
| gitleaks | 必需 | git hook 和 CI 中的密钥扫描 |
| Playwright 及其 Chromium | 可选 | `verify` 技能中的截图 |

Java 只在 Spring Boot 后端时需要:doctor 报告缺少或版本过低时,安装它给出的 JDK,或不选后端。基础设施选 Terraform 时需要 Terraform;doctor 不检查它。

`scripts/doctor` 还会检查 git 是否使用 `.githooks/` 中的 hook(`git config core.hooksPath .githooks`)。

## 目录结构

| 路径 | 内容 | 新项目中 |
|---|---|---|
| `AGENTS.md`、`CLAUDE.md` | 代理规则 | 包含 |
| `SKILLS.md`、`.claude/skills/` | 什么工作用哪个技能,以及技能本身 | 所选技能 |
| `.claude/agents/judge.md`、`.claude/settings.json` | judge 代理;guard 和 Stop hook | 包含 |
| `workflow.config.json` | 分支策略、合入方式、上限([docs/configuration.md](docs/configuration.md)) | 包含 |
| `product/` | `PRODUCT.md` 和每个功能一个文件夹(intent、acceptance 条目、progress) | 空 |
| `PLAN.md`、`TASKS.md` | 已批准的技术决定、任务列表 | 包含 |
| `backend/`、`frontend/`、`infra/`、`frontend/design/` | 技术栈起点 | 所选的 |
| `scripts/`、`.githooks/`、`.github/` | verify、audit-run、land、doctor;git hook;CI | 包含 |
| `docs/` | 工作原理、配置、ADR、参考代码 | 包含 |
| `templates/` | 其他技术栈(Next.js) | 选中时作为 `frontend/` |
| `examples/` | 带一个功能的演示项目([examples/README.md](examples/README.md)) | 不包含 |
| `docs/project/` | pmaster 自身的开发记录 | 不包含 |

## 工作原理

参见 [docs/how-it-works.zh.md](docs/how-it-works.zh.md)。

## 支持的代理

主要目标是 Claude Code:guard(PreToolUse hook)、Stop hook、技能和 judge 代理都是 Claude Code 的功能。其他代理(Codex 等)读取 `AGENTS.md`,并从 `scripts/verify`、git hook 和 CI 得到相同的判定,但没有 guard 和 Stop hook。

## 局限

- 代理端的 guard（PreToolUse hook）只按文本读取命令。由代码直接写入的操作（如 `node -e`、`python -c` 或脚本文件）可以绕过它。真正起强制作用的是 git hook、CODEOWNERS、分支保护和 CI。没有 GitHub 的仓库（无远程、无分支保护）只有 guard、git hook 和本地 `scripts/verify` 生效。
- `.pmaster/state/`（重复计数）不在 git 中，只有 guard 保护它。
- 没有 hook 检查在 `TASKS.md` 中把任务移到 Completed。pmx-run 只在 VERIFIED 之后移动，CI 会再次运行 verify。`git.autoCommit: false`(默认)时，不检查人是否按顺序执行了建议的提交;进入 PR 或 main 的提交由 CI 再跑 red 检查。
- 设计与实现的截图由代理比较，不做像素比较。
- 删除测试或修改已批准的 acceptance 条目后，即使有人同意，verify 仍会失败。由人在该检查失败的情况下合并，目前没有豁免机制。
- hook 注册在根目录的 `.claude/settings.json` 中。从子目录（例如 `examples/example-domain`）启动的会话能找到技能和 judge 代理，但不会运行 hook，guard 和 Stop hook 都不生效。请在仓库根目录启动会话并传入 `--root <目录>`。
- 代理定义（如 `judge.md`）在会话启动时读取，修改从下一个会话起生效。
- 技能和代理文件是 Markdown，verify 不检查其内容，由人审阅。
- 自我纠正按 verify 的失败签名归类错误。含有标识符名称的 lint 和类型错误，每个名称的签名都不同，所以只是名称不同的重复不会被算作同一个错误。
- 错误记录（`.pmaster/mistakes.jsonl`）不在 git 中，也不受保护。判断是否已被强制以及选择手段由代理决定。`scripts/prove-check` 只证明新检查能抓住复现且在基准上通过；检查是否针对原因，由审阅 `chore(correct)` 提交的人判断。
## 许可证

MIT。参见 [LICENSE](LICENSE)。
