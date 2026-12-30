# pmaster
<!-- updated: 2026-12-29 -->

一种 AI 编码代理（优先 Claude Code）的工作方式：动手之前先确认 AI 理解了你的意图，用证据而不是 AI 的一句话来判定“完成”，并让代理的上下文里只留少量技能。

语言: [English](README.md) | [한국어](README.ko.md) | 中文

它以项目模板的形式使用：从它创建新项目，或接入已有项目。之后用平常的话提出功能需求；pmaster 的技能和 hook 会把需求带过规划、测试、检查和独立评审，并在必须由人决定的地方停下。

## 为什么

- **瓶颈转移了。** 代理写代码很快。真正的问题是它做出了和你想要的不一样的东西，而你很晚才发现。pmaster 让代理先展示它的理解（草稿、提问、用平白的话复述、一页摘要），在批准被记录之前由 hook 阻止修改代码（第一层，见限制）。
- **代理说“完成了”不是证据。** 完成由三者判定：按你批准的验收项运行的 `scripts/verify`、查找被削弱测试的 `scripts/audit-run`，以及用基准分支自己的脚本再跑一次两者：使用 pull request 时由 CI 运行，否则由独立的 judge 代理运行。
- **技能越多，代理并不会越聪明。** 模型可调用的每个技能都会把描述放进每次请求；相似的技能一多，上下文拥挤，模型会选错。pmaster 只开启一个入口技能，其余在步骤需要时才读取。

| | 直接写提示 | 堆很多技能 | pmaster |
|---|---|---|---|
| AI 理解意图了吗？ | 代码写完才知道 | 取决于触发了哪个技能 | 写代码前复述并获批准；在此之前代码修改被阻止 |
| 谁说完成？ | 代理 | 代理 | `scripts/verify`、`audit-run`，由 CI 或 judge 代理重跑 |
| 始终在上下文中的 | 你的提示 | 所有技能描述 | `AGENTS.md`、一个入口技能、文档列表和一行阶段 |
| 重复的错误 | 每次手动再纠正 | 也许再加一个技能 | 变成检查（`pmx-correct`） |

## 快速开始

需要 git、Claude Code、Node.js、Docker、GitHub CLI 和 gitleaks；只有 Spring Boot 后端才需要 Java（见所需工具）。

```sh
git clone https://github.com/hyeon0208/pmaster.git && cd pmaster
git config core.hooksPath .githooks
scripts/doctor
scripts/pmx-init
```

1. `git config` 这一行由你自己运行：guard 会阻止代理修改 hook 设置。`scripts/doctor` 列出缺少的工具；缺少必需工具时以 1 退出。只有 Java 失败时（它会指出所需版本），仍可创建没有后端的项目。
2. `scripts/pmx-init` 每个画面只显示一个问题，同时显示进度、已选答案和每个选项的说明。它询问文档语言、服务名、规模、组成（页面与服务器分开、只要服务器、只要页面）、技术栈、目录结构、Git 模式和目录；选择页面技术栈时会显示将创建的目录，并可在最后一个画面逐项修改。然后创建只包含所选内容的新项目，并完成首次提交和 git hooks。在 Claude Code 中，`/pmx-start` 以对话方式问同样的问题。
   已有项目先运行 `scripts/pmx-init --adopt <repo>`（预览），再加 `--yes` 在 `chore/pmx-adopt` 分支写入 pmaster 的检查、hook 和技能（也可用 `/pmx-adopt`）。项目代码不会改动；只在 `AGENTS.md`、`CLAUDE.md` 和 `.gitignore` 末尾追加行，项目的测试命令写入 `workflow.config.json` 的 `checks`。没有 GitHub `origin` 的仓库需要含 `githubOwner`（CODEOWNERS 所有者）的答案文件：用 `--print-answers` 输出草稿，加上该键，再用 `--answers <file>` 传入。根目录已有自己 `package.json` 的项目（例如位于顶层的 Next.js 应用）会保留该文件和 lock 不变；Next.js、React + Vite 和 Spring Boot 应用无论在哪个文件夹都会全部找到，并以 `apps`（文件夹、技术栈、角色）和各自的 `check` 或 `test` 命令提出；加 `--yes` 之前先修正列表。无法判断的内容（例如其他技术栈的应用）列在 `To check` 下。已连接的项目只保护 pmaster 自己的脚本和 `scripts/lib/`，应用在 `scripts/` 下的其他文件仍可修改。`--yes` 只暂存文件，不提交。之后由人审查并提交，用 `git config core.hooksPath .githooks` 开启 hook，运行 `npm ci && scripts/verify --all`，再把 `chore/pmx-adopt` 合并到 `main`。
3. 在项目中运行 `npm ci`（有前端时还要 `(cd web && npm ci)`），然后 `scripts/verify --all`。单独的 `scripts/verify` 只检查自基准分支以来的变化，所以在新项目上不运行任何检查。要放到 GitHub，请在终端运行 `scripts/pmx-config github` 并选择私有或公开：它会创建仓库，检查机密信息后推送 `main`，并设置保护规则。已经在 GitHub 上的项目只设置规则。
4. 开始第一个功能：在项目目录打开 `claude`，用自己的话提出需求，例如“给购物车加上优惠券”。`pmx-run` 技能会接手并从规划开始：分轮提问并附推荐答案，复述计划，展示带验收项的一页摘要请你批准。之后才开始写代码。

![scripts/pmx-init 向导](docs/assets/pmx-init.gif)

没有终端时（代理、CI），使用 `scripts/pmx-init --answers <file> --out <folder>`。该文件是包含向导键的 JSON，格式同 `scripts/test/fixtures/pmx-init/default.answers.json`；`githubOwner` 必填，`"none"` 关闭后端、前端、设计或基础设施；各键的说明见 `/pmx-start` 技能。相同的答案生成相同的项目。

之后要把 pmaster 新版本带入已连接的项目，在该项目中输入 `/pmx-update`（终端：`scripts/pmx-update`，仅预览）。它列出该版本的变更：要替换、新增或删除的 pmaster 文件，项目改过的文件（除非选择新版本或合并，否则保留），加入 `workflow.config.json` 的设置，以及置顶显示的削弱安全检查的变更（脚本发现的，如被删除的 CI 步骤，以及版本自己声明的）。登记发布密钥后，未用该密钥签名的标签会被拒绝。应用由人在 Claude Code 之外的终端中自己运行（在 Claude Code 内脚本会拒绝 `--yes`），写入项目旁边工作树中的新分支 `chore/pmx-update-<version>`（合并前当前检出保持不变），并在那里运行 `scripts/verify`。项目在 `.pmaster/installed.json` 中记录 pmaster 文件；在该记录出现之前连接的项目，从 pmaster 克隆运行 `scripts/pmx-update --project <path>` 来更新。

## 一个功能的流程

```mermaid
flowchart LR
  A[用平常的话提需求] --> B[pmx-run]
  B --> C[规划: 提问, intent, 复述, 一页摘要]
  C -->|人批准| D[先写失败的测试]
  D --> E[以测试先行的小步实现]
  E --> F[scripts/verify]
  F -->|NOT VERIFIED| E
  F -->|VERIFIED| G[pmx-review, 然后 CI 或 judge 代理用基准分支的检查]
  G --> H[scripts/land 输出提交和合并命令]
  H -->|人运行它们或合并 PR| I[main 或 dev]
```

需要人的地方（完整表格见 `pmx-run` 技能）：

| 步骤 | 人 |
|---|---|
| 功能的 intent 和验收项 | 始终批准 |
| 设计、大型变更的计划、难以撤回的决定 | 批准 |
| 提交和推送 | 运行 `scripts/land` 输出的命令（默认）。`scripts/pmx-config ai` 会询问允许 AI 做到哪一步：只显示命令、提交、到 PR 为止、到夜间自动合并为止 |
| 合并到 `main` 或 `dev` | 始终：运行输出的合并命令，或合并 pull request |
| 删除测试、修改已批准的验收项 | 审查；在此之前 verify 一直失败 |
| 部署、删除数据、对外消息 | 始终；guard 会阻止部署命令 |

## 六个理念及其保障

重要的规则是检查或 hook，而不是 `AGENTS.md` 里的句子；文字只保留需要判断的部分。规则及其强制方式的完整表格见 [AGENTS.md](AGENTS.md) 的 “Enforced Rules”。

| 理念 | 含义 | 由谁保障 |
|---|---|---|
| 意图优先 | AI 的理解经人确认后才动手 | `pmx-plan` 链（目标不清时访谈、grilling、复述、意图检查、一页批准）；plan gate hook 在批准记录之前阻止 `product/` 以外的代码修改，之后在设计获批之前阻止有界面的应用的代码修改；已批准的设计有改动时再次阻止 |
| 以证据判定完成 | 测试先行；没有判定和证据就不算“完成” | `scripts/verify`（red 检查、已批准标准、测试数量）、`scripts/audit-run`、CI 作业 `Verify (base checks)` 或 `judge` 代理、Stop hook |
| 结构胜于文字 | 规则用 lint、类型和脚本实现 | guard hook（受保护路径、绕过流程）、git hooks、CI、`npm run check:*` |
| 少量技能 | 上下文里只有当前步骤需要的 | 见下一节 |
| 不懂命令也能推进 | 一个入口技能和 hook 打开下一步；新会话用项目的 `docsLanguage` 显示停在哪个阶段，说“接着做”（或“이어서 해줘”）就从那里接着做 | `pmx-run`、每次提示附带的阶段行、`/pmx-status`（`scripts/pmx-status`）、Stop hook |
| 错误变成结构 | 重复的错误变成检查，而不是又一条提醒 | `.pmaster/mistakes.jsonl`、`scripts/mistakes`、`pmx-correct`、`scripts/prove-check` |

## 技能过多会污染上下文

模型始终看到的内容保持精简，每样只放一处：

- **只开启一个入口技能。** 项目中模型可调用的只有 `pmx-run`（pmaster 仓库中还有 `pmx-start` 和 `pmx-adopt`）。阶段技能（规划、TDD、评审、后端、前端、基础设施、verify）设置了 `disable-model-invocation: true`；步骤需要时由 `pmx-run` 按路径读取。人仍可用 `/<name>` 运行。原因：[ADR 0004](docs/project/adr/0004-built-in-skills-off-and-read-by-path.md)。
- **自己添加的技能放在使用的地方。** 为界面添加的技能放在 `web/.claude/skills/`（设计页面用的放在 `design/.claude/skills/`），只在从该目录启动的会话中加载；这样的会话不运行 hook（见限制）。从根目录启动的会话在设计步骤中也会读取设计页面用的技能。
- **重复会被报告。** `npm run check:skills` 比较项目、用户技能和插件的描述，推荐保留其中一个（不做合并）。技能集合变化时，SessionStart hook 会运行它。
- **文档只列出，不加载。** 没有任何 `CLAUDE.md` 引入文档正文。会话以每个文档一行的列表开始；docs guard hook 要求代理先读完变更所需的文档（功能的 intent、覆盖该代码的主题文档）才能编辑。`/pmx-ask <问题>` 从文档中查找答案，并给出所依据的文档和行。用 `/pmx-wiki` 交来文档，批准计划后会整理进 Wiki。
- **技术栈知识集中在一处**，即 `docs/reference-code/`，只读取项目所用技术栈的目录。
- **尚未实现：** 衡量每个技能并删除不再有用的技能，计划作为单独的功能。目前 `scripts/eval-skills` 只是手动检查变更请求会调用 `pmx-run`、提问不会。

## 支持范围

| 领域 | 支持 | 实验 | 尚未 |
|---|---|---|---|
| 后端 | Kotlin + Spring Boot | — | NestJS |
| 前端 | React + Vite | Next.js | Next.js 全栈 |
| Git 模式（`scripts/pmx-init --mode`） | `fast`（功能分支 → `main`，无 PR）、`team`（功能分支 → 通过 PR 到 `dev`）、`custom` | — | — |
| 设计步骤 | AI 编写的 HTML 页面、无 | — | Pen |
| 项目设置 | `pmx-init`（新项目）、`pmx-adopt`（已有项目） | `pmx-update`（获取 pmaster 新版本） | — |
| 文档 | 英文、韩文、中文 | — | — |
| 提交和推送 | 人运行 `scripts/land` 输出的命令（默认）；在 `scripts/pmx-config ai` 所选的范围内由 AI | — | — |
| 并行会话（`scripts/pmx-session`） | — | tmux、Herdr、cmux | 其他终端：输出要运行的命令 |
| `pmx-review` 中其他模型的评审（`scripts/review`，一次发给全部用 `scripts/cross-review`，默认关闭，模型无法承担的席位由 Claude 代替） | — | Gemini、OpenRouter、Groq、Codex CLI（也可用 ChatGPT 订阅，每个项目询问一次）、OpenAI 兼容 | — |

Next.js 在真实项目中使用过后才会转为支持。会话和交叉评审为何是“实验”，见限制一节。

## 所需工具

用 `scripts/doctor` 检查。缺少必需工具或版本过旧时以 1 退出。

| 工具 | 是否需要 | 用途 |
|---|---|---|
| git | 必需 | 分支、hook、落地 |
| Claude Code（`claude`） | 必需 | 代理及其 hook、技能 |
| Codex CLI（`codex`，在 0.163.0 中确认） | 可选 | 在 Codex 中使用同样的流程；在 Claude Code 中多一名评审者 |
| Node.js（`frontend/.nvmrc` 中的版本） | 必需 | 脚本、检查、前端 |
| Java（`backend/build.gradle.kts` 中的版本） | 必需 | 后端构建和测试 |
| Docker | 必需 | 用 `compose.yaml` 在本地运行应用（`scripts/dev-up`） |
| GitHub CLI（`gh`） | 必需 | pull request、CI 状态 |
| gitleaks | 必需 | git hooks、CI 和交叉评审中的密钥扫描 |
| Playwright 及其 Chromium | 可选 | `verify` 技能中的截图 |

只有 Spring Boot 后端才需要 Java：如果 doctor 报告缺失或过旧，安装它指出的 JDK，或选择无后端。`scripts/verify` 本身不需要 Docker。基础设施选 Terraform 时需要 Terraform；doctor 不检查它。

`scripts/doctor` 还会检查 git 是否使用 `.githooks/` 中的 hook（`git config core.hooksPath .githooks`）。

## 目录结构

| 路径 | 内容 | 新项目中 |
|---|---|---|
| `AGENTS.md`、`CLAUDE.md` | 代理规则（`CLAUDE.md` 只有一行 `@AGENTS.md`）；每个领域目录各有一份 | 有 |
| `SKILLS.md`、`.claude/skills/` | 什么工作用哪个技能，以及技能本身 | 所选技能 |
| `.claude/agents/judge.md`、`.claude/settings.json` | judge 代理；hook | 有 |
| `workflow.config.json` | Git 模式、会话、交叉评审、上限（[docs/pmaster/configuration.zh.md](docs/pmaster/configuration.zh.md)） | 有 |
| `product/` | `PRODUCT.md`（政策）、`GLOSSARY.md`（服务词语及其代码名称）和每个功能一个目录：intent、验收项、progress、实现计划、交叉评审 | 空 |
| `PLAN.md`、`TASKS.md` | 所选技术栈和托管、任务列表 | 有 |
| `docs/wiki/`、`docs/adr/` | 服务 Wiki 及自动生成的目录（现在如何工作）、为何这样选 | 有 |
| `backend/`、`frontend/`、`infra/`、`frontend/design/` | 技术栈起点 | 所选的；`frontend/` 变为 `web/`，`frontend/design/` 变为 `design/` |
| `compose.yaml`、`compose.override.yaml` | 应用、数据库和前端（可安全部署）、仅开发用的补充 | 有后端时 |
| `scripts/`、`.githooks/`、`.github/` | verify、audit-run、land、doctor 和 hook 代码；git hooks；CI | 有 |
| `docs/pmaster/` | pmaster 使用方法：说什么或输入什么、工作方式、设置、它创建的文件 | 有，使用项目的文档语言 |
| `docs/reference-code/`、`docs/experts/` | 各技术栈的约定、各阶段的视角 | 所选的部分 |
| `templates/` | 其他技术栈（Next.js） | 选中时作为 `web/` |
| `examples/` | 含一个功能的演示项目（[examples/README.md](examples/README.md)） | 无 |
| `docs/project/` | pmaster 自身的早期决定 | 无 |
| `THIRD_PARTY_NOTICES.md` | 从其他项目引入的技能的许可证 | 有 |

## 工作原理

hook、规划步骤、技能、文档、Git 模式和 verify 的细节：[docs/pmaster/how-it-works.zh.md](docs/pmaster/how-it-works.zh.md)。想做什么时该说什么或输入什么：[docs/pmaster/README.zh.md](docs/pmaster/README.zh.md)。

## 贡献者：改哪里

先读 [CONTRIBUTING.md](CONTRIBUTING.md)（准备、pull request 必须通过的检查、受保护路径）。为什么这样设计，见[每个功能增加了什么、为什么](docs/wiki/features/built-features.md)（韩文）和 [docs/project/adr/](docs/project/adr/) 中的决定记录。

| 想改的 | 看哪里 |
|---|---|
| 并行会话支持新终端 | 一个文件 `scripts/lib/terminals/<name>.mjs`（导出 `name`、`order`、`detect(env)` 和 `open(ctx)`），测试在 `scripts/test/parallel-sessions.test.mjs` |
| 新增设置 | 在同一变更中改 `workflow.schema.json` 和 `docs/pmaster/configuration.md` 的表格；`npm run check:config` |
| hook（阻止什么、何时） | `.claude/settings.json` 及 `scripts/lib/` 中对应文件（`guard.mjs`、`plan-gate.mjs`、`docs-guard.mjs`、`stage-line.mjs`、`skills-hook.mjs`、`stop-hook.mjs`） |
| verify 检查的内容 | `scripts/lib/verify/` |
| 内置技能 | `.claude/skills/<name>/SKILL.md`、`SKILLS.md` 中的那一行、`scripts/check-skills.mjs` 的 `BUILTIN` |
| 评审代理 | `.claude/agents/judge.md` |
| 技术栈约定 | `docs/reference-code/<area>/<stack>/`（仅英文） |
| 新项目包含的内容 | `scripts/lib/install/` |
| README 或 `docs/pmaster/` | 先改英文文件，再改 `.ko.md` 和 `.zh.md`；`npm run check:docs` |

`.claude/`、`.github/`、`.githooks/`、`scripts/`、`workflow.*.json`、`.gitleaks.toml` 和 `.gitleaksignore` 是受保护路径：代理要修改时，Claude Code 会显示改动并询问你；无法询问时，代理准备补丁，由人应用。代理的文件工具（Read、Grep、Edit、Write）不打开 `.env` 文件（`.env.example` 可以；不拦截 Bash 命令）；项目有意提交的 `.env` 文件写入 `committedEnvFiles`，只由人提交。

## 代理

主要目标是 Claude Code。也可以在 Codex CLI 中使用：用 `codex` 打开项目，在 `/hooks` 中信任一次 `.codex/hooks.json` 的 hook（该文件每次变化后需再次信任），同样的 guard、plan gate、docs guard、阶段行和 Stop hook 就会运行，技能和 judge 也相同。如果不信任，Codex 会不作提示地跳过这些 hook，此时 `scripts/verify` 会拒绝运行。不同之处见 `docs/pmaster/how-it-works.zh.md`。其他代理读取 `AGENTS.md`，并从 `scripts/verify`、git hooks 和 CI 得到同样的判定，但没有 hook。

## 限制

- 代理侧 hook（guard、plan gate、docs guard）把工具调用和命令当作文本读取。guard 也能看到针对受保护路径的 shell 文件命令（`sed -i`、`cp`、`mv`、`rm`）和 MCP 工具路径，但看不到由代码执行的写入，例如 `node -e`、`python -c` 或脚本文件。防止自主工作停止或删除其他服务的 Docker 容器和卷也是同样的方式：脚本里的 `docker` 命令，或修改卷内数据的命令，guard 拦不住，所以不能丢失的数据库请先备份。plan gate 和 docs guard 只看文件工具（Edit、Write）、shell 重定向（`>`）和 `tee`：通过 `sed -i`、`cp`、`mv`、`rm`、代码或 MCP 工具的修改可以绕过它们。真正强制的是 git hooks、CODEOWNERS、分支保护和 CI。没有 GitHub 的仓库（无远程、无分支保护）只有 hook、git hooks 和本地 `scripts/verify` 生效。
- 用 Edit、Write 修改受保护的源文件时不会被拦截，而是交给 Claude Code 的许可窗口：人阅读 diff 后回答；在没有窗口的模式下仍会拦截，由人运行 `! git apply`。不保存批准记录，因此 AI 无法伪造批准。
- plan gate 只在 `TASKS.md` 中有功能任务处于 In Progress 时生效（pmx-run 会先这样做）。它检查是否记录了批准行；该行由代理在人批准后写入，因此它记录批准，但不能证明批准。设计也一样：批准行带有草稿的指纹，之后的改动会被发现，但草稿加载的设计文件夹以外的文件有改动时发现不了。不在 `apps` 中的文件夹里的界面代码不会被阻止。
- `.pmaster/state/`（重复计数、red 运行、已读文档）不在 git 中，只有 guard 保护它。
- 没有 hook 检查把任务移到 `TASKS.md` 的 Completed。pmx-run 只在 VERIFIED 后移动，CI 会再跑一次 verify。`git.autoCommit: false`（默认）时，没有任何东西检查人是否按顺序运行输出的提交；到达 pull request 或 main 的提交由 CI 重跑 red 检查。
- 设计与实现截图由代理比较，不是逐像素比较。
- 删除测试或修改已批准的验收项后，即使人同意，verify 仍会失败。人在该检查失败的情况下合并；目前没有覆盖机制。
- `pmx-init --adopt` 保留根目录的 `package.json` 和 lock 不变。它只读取 npm 的 `check`、`test` 命令和 `./gradlew test`；其他命令（pnpm、yarn、Maven、其他语言）请手动写入答案文件的 `checks`。预览会列出所有被拒绝的文件。
- hook 注册在根目录的 `.claude/settings.json`。在子目录（例如 `examples/example-domain`）启动的会话能找到技能和 judge 代理，但不运行 hook。请在仓库根目录启动会话并传入 `--root <folder>`。
- 代理定义（如 `judge.md`）在会话开始时读取。修改从下一个会话起生效。
- 技能和代理文件是 Markdown。verify 不检查其内容；由人审查。
- Self-correct 按 verify 的失败签名归组错误。包含标识符名的 lint 和类型错误每个标识符签名不同，因此名称不同的重复不算同一错误。
- 错误日志（`.pmaster/mistakes.jsonl`）不在 git 中且不受保护；判断错误是否已被强制以及选择手段，是代理的判断。`scripts/prove-check` 只说明新检查能捕获复现并在基准上通过；是否针对原因，由审查 `chore(correct)` 提交的人判断。
- 并行会话：tmux 和 Herdr 窗口在开发中实际打开过一次；cmux 按其文档实现，尚未运行过。自动测试使用假的终端程序。
- 交叉评审只用本地假服务器以及假的 `codex` 和 `claude` 测试过，未用真实外部 API 测试。Codex 中的 hook 是在 macOS 上用真实的 Codex CLI 0.163.0 和本地假模型服务器确认的（模型调用工具的两种方式都已确认），没有在使用真实模型的会话中确认。免费层可能用发送的内容训练；个人 ChatGPT 账号若未关闭 "Improve the model for everyone" 设置也一样。评审期间 Codex 无法读取其他文件这一点，只在 macOS 上用 Codex 的沙箱命令确认过，没有用真实评审确认。
- 技能尚不能自动衡量或删除（见“技能过多会污染上下文”）。

## 许可证

MIT。见 [LICENSE](LICENSE)。从其他项目引入的技能保留其许可证：[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
