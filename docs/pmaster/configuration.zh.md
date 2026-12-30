# 设置（`workflow.config.json`）
<!-- updated: 2026-12-30 -->

语言：[English](configuration.md) | [한국어](configuration.ko.md) | 中文

`npm run check:config` 会按 [`workflow.schema.json`](../../workflow.schema.json) 检查。未知的键和错误的类型会失败。

功能新增键时，在同一变更中一起修改 schema 和这张表。

`$schema` 只是让编辑器找到用于补全、说明和警告的 schema，因此不在下表中。

旧键 `branchStrategy`、`mainAutoCommit`、`mainLanding` 和 `autoPush`（git 模式出现之前）会在 `check:config` 中失败，它会显示行为相同的 `git` 块和用来切换的命令 `scripts/pmx-init --mode`。

**AI 可以做到哪一步。** 由人在 Claude Code 和 Codex 之外的终端运行 `scripts/pmx-config ai`，它只问一个问题并设置下面的 `git` 值。它会显示改了什么，并询问是否提交。

| 步骤 | `aiLevel` | `needPR` | `autoCommit` | `autoPush` | `autoMerge` |
|---|---|---|---|---|---|
| 只显示命令 | `show` | 不变 | `false` | `false` | `false` |
| 到提交为止 | `commit` | 不变 | `true` | `false` | `false` |
| 到 pull request 为止 | `pr` | `true` | `true` | `true` | `false` |
| 到夜间自动合并为止 | — | `true` | `true` | `true` | `true` |

- 与任何步骤都不符的值显示为你自己的设置。`mergeInto` 不会改变；为 `dev` 时不能选择最后一步，因为自主工作总是合并到 `main`。
- 提交只包含 `workflow.config.json`。当 `mergeInto` 只接受 pull request 时，提交到新分支 `chore/ai-level-<step>`。在那里改变主意会继续提交到该分支，直到它的 pull request 被合并。选了但没有提交的步骤，在你选择另一步时不会留下任何东西。在其他工作的分支上，或该文件还有其他未提交的修改时，不会提交，只显示命令。
- `scripts/pmx-config auto` 是同一个问题，只是预先选好了最后一步。`scripts/pmx-config auto on` 和 `auto off` 只修改 `git.autoMerge`。
- 新项目在安装向导中询问。在答案文件中（`scripts/pmx-init --answers`，与 `--adopt` 一起使用时也一样）写 `aiLevel`，可以单独写或与 `mergeInto` 一起写。它不会留在项目里，项目里保留的是 `git` 块。答案文件中的 `auto` 会被拒绝：只有人才能开启合并。

**把项目放到 GitHub。** `scripts/pmx-config github [owner/name]` 同样由人在 Claude Code 和 Codex 之外的终端运行，完成创建仓库、首次上传和保护规则中尚未完成的部分。

- 没有 `origin` 时，它会询问私有还是公开（Enter：私有），并创建 `<你的登录名>/<文件夹名>` 或你给出的 `owner/name`。它会先扫描提交中的机密；发现机密或无法扫描时，什么都不创建。
- `main` 已在 GitHub 上时，它不上传任何内容，只设置规则。规则是否要求 pull request、要求哪些检查，由 `git.needPR` 和 GitHub 上该分支的 CI 决定。`mergeInto` 为 `dev` 时，`dev` 也会得到规则。
- 你自己创建的规则保持不变。只有仅阻止强制推送和删除的规则，会在 `needPR` 变为 `true` 后被替换。GitHub 免费方案的私有仓库不能设置规则；命令会说明这一点并正常结束。
- 失败后再次运行同一命令：它会从剩下的部分继续。只支持 github.com。

| 键 | 类型 | 默认值 | 所属功能 | 含义 |
|---|---|---|---|---|
| `maxIterations` | ≥ 1 的整数 | 3 | verify-loop | 当 `scripts/verify` 失败，或在 `.claude/settings.json` 中该 hook 的 `timeout` 前一分钟仍未结束时，Stop hook 最多连续阻止停止的次数；之后允许停止，并把原因写入 `progress.md`。在由 CI 判定 pull request 的地方不使用：那里 Stop hook 不运行 verify |
| `maxSameFailure` | ≥ 1 的整数 | 3 | agent-flow | 同一失败特征（检查或验收项的 id 加按名称排序的第一个失败测试；没有测试报告时，为去掉数字的第一行错误；名称中含有每次运行都会变化的数字（如端口）的测试，每次都算新的失败）重复多少次后，agent 停下并把尝试写入 `progress.md`。通过的验收项增加时重新计数。没有可读输出的失败（特征为 `<name>: no output`）在此数的两倍时停止 |
| `git.mode` | `fast`、`team` 或 `custom` | `fast` | git-modes | 预设名称。`fast`：功能分支 → `main`，没有 pull request。`team`（gitflow）：功能分支通过 pull request → `dev`；`main` 在人发布时移动。两者中 AI 都不提交也不推送。`custom`：下面四个值由你决定。实际行为由值决定；与预设不同时，`check:config` 会提示这是 custom（只是提示，不算失败）。没有 `git` 块时与 `fast` 相同。用 `scripts/pmx-init --mode <mode>` 切换（在项目中也可以；`custom` 保留当前值） |
| `git.mergeInto` | `main` 或 `dev` | `main` | git-modes | 完成的工作合并到的分支；功能分支从它开始，verify 与它比较。每个任务有自己的功能分支。合并始终由人完成：`scripts/land` 显示的命令，或 pull request |
| `git.needPR` | boolean | `false` | git-modes | `true`：工作只能通过由人合并的 pull request 进入 `mergeInto`（`pmx-init --github` 让 GitHub 也这样要求）；在有 pull request 模板的项目中，`scripts/land` 需要按模板写好的文本（`--body .pmaster/pr/<task>.md`）。`false`：由人运行 `git merge --ff-only` 并推送；pre-push 允许这种对 `mergeInto` 的 fast-forward 推送（从不允许强制推送，也不允许 `main`/`dev` 中的另一个） |
| `git.autoCommit` | boolean | `false` | git-modes | `false`：AI 从不提交（guard 阻止 `git commit`、`cherry-pick`、`revert`、`am`）。`scripts/land` 验证工作区并显示由人执行的提交：先是标准和测试（`test: <feature> acceptance criteria`），然后是变更。verify 用自己记录的失败运行（`.pmaster/state/red.json`，含测试文件的哈希）确认测试先失败；改动过的测试会在没有实现的情况下重新运行，并且必须失败。`true`：AI 在功能分支上提交 |
| `git.autoPush` | boolean | `false` | git-modes | `true`：AI 推送功能分支，并在 `needPR` 时打开 pull request。`false`：显示命令（guard 阻止 `git push` 和 `gh pr create`）。从不推送到 `main` 或 `dev`。`autoCommit` 为 false 时无效 |
| `git.autoMerge` | boolean | `false` | autonomous-work | `true`：由人启动的自主工作（`/pmx-auto`）在通过全部合并条件后可以合并到 `main`。你的文件夹和 GitHub 上的 `main` 中都必须开启。`false`：`/pmx-auto` 不会启动。在自主工作之外，AI 从不合并。AI 不能修改此值：修改它的 pull request 会被合并关口拒绝。用 `scripts/pmx-config ai` 或 `auto` 修改 |
| `auto.parallel` | 1–4 的整数 | 2 | split-work-run | 自主工作（`/pmx-auto`）同时制作多少个互不重叠的任务（按 `TASKS.md` 中的 `files`、`feature` 和 `depends` 判断；没有 files 的任务单独制作）。无论如何都逐个合并。1：一个接一个。启动画面显示这个数和成对的任务，人可以为某一次运行说另一个数。当任务共用文件夹无法隔开的东西（固定端口、数据库），或项目的安装脚本会写 git 设置时，保持为 1：这些文件夹共用 git 设置，在该步骤结束并恢复之前，另一个任务会看到改动 |
| `sessions.newTerminal` | boolean | `true` | parallel-sessions | `true`：`scripts/pmx-session open <task>` 在任务的 worktree 中用新的终端会话（tmux、Herdr、cmux）启动 `claude`。`false` 或无法识别的终端：显示要运行的命令 |
| `sessions.closeWhenDone` | boolean | `false` | parallel-sessions | `false`：`claude` 结束后保留会话窗口，因为里面可能有重要内容。`true`：关闭窗口 |
| `design` | `ai` 或 `none` | `ai` | agent-flow | 界面功能之前的设计步骤。`ai`：agent 编写 HTML 页面。尚不支持 `pen` |
| `docsLanguage` | `en`、`ko` 或 `zh` | `en` | pmx-init | 项目文档（PRODUCT.md、intent、progress、TASKS、PLAN）的语言，也是 `/pmx-status`、会话开始摘要和自主工作（`/pmx-auto`：启动画面、进度、报告、pull request 文本）所显示文字的语言。规则文件（AGENTS.md）和技能保持原样。`TASKS.md` 的标题和字段名保持英文，因为 `scripts/verify` 会读取它们 |
| `selfCorrect.threshold` | ≥ 2 的整数 | 2 | self-correct | 同一项目中有多少个不同任务以相同特征失败后，`pmx-correct` 把它变成检查或一行指南（`scripts/mistakes due`） |
| `selfCorrect.userThreshold` | ≥ 1 的整数 | 1 | self-correct | 人说出要遵守的规则多少次后，`pmx-correct` 开始处理 |
| `selfCorrect.autoApply` | boolean | `true` | self-correct | 直接应用不受保护的更正。受保护的内容（脚本、lint、Konsist、技能）始终是由人用 `! git apply` 应用的补丁 |
| `crossReview.enabled` | boolean | `false` | cross-review | `true`：经过 gitleaks 扫描后，设置的评审者在 `pmx-review`（`scripts/review`：批准前的计划和代码变更）和自主工作中担任席位；评审者互相看不到对方，失败的评审者由 Claude 子代理替代并写明名称，主模型把接受和拒绝的意见记录在 `product/features/<slug>/cross-review.md`。`scripts/cross-review` 仍会一次发送给所有人。`false`（或没有该块）：什么都不发送。在终端用 `scripts/pmx-config cross-review` 修改；API 密钥放在被 git 忽略的 `.env` 中（没有该文件的 worktree 使用主检出的 `.env`） |
| `crossReview.reviewers` | 数组 | `[]` | cross-review | `{ name, provider, model, keyEnv?, baseUrl? }`；provider 为 `gemini`、`openrouter`、`groq`、`codex` 或 `openai-compatible`。没有数量上限。免费方案可能会用发送的内容进行训练（Gemini 免费版会）。对于选择不使用 Codex 的人，这里的 Codex 也不会被调用（见下文） |
| `review.reviewers` | 1–5 的整数或 `{ min, max }` | — | one-reviewer-default | 人在开始 `/pmx-run` 或 `/pmx-auto` 时没有说数量的话，`pmx-review`（`scripts/review`）和自主工作使用多少名评审者。未设置：1 名；高风险工作 2 名，变更较大时 3 名。高风险工作是指决定或阻止合并的代码（自主运行器、guard、verify、land、CI 设置）、登录、权限、支付、机密值和数据库：由变更文件的路径，或变更在该功能的 progress.md 中新增的 `- <date> risky: <why>` 行判断。这里设置的数量也适用于高风险工作；在范围内由工作的大小决定人数（极小 1、小 2、普通 3、大 4、带界面的大型工作 5，超出时取最近的一端）。要使用早期版本的人数，设为 `{ "min": 1, "max": 5 }`。每个视角始终有人负责；评审者较少时每人负责更多。只有一名评审者的代码评审由 Claude 负责，因此 `crossReview` 的模型和个人的 Codex 从两名评审者起才有席位。在自主工作中，批准的数量、范围或默认值也决定合并关口的评审人数 |
| `verify.parallel` | 1–16 的整数或 `"auto"` | 1 | verify-parallel | `scripts/verify` 同时运行多少个验收项。`"auto"`：每个 CPU 核心一个，最多 6 个。当验收项共用端口、数据库或构建文件夹等时，保持为 1 |
| `verify.alone` | `feature/id` 或 `feature/*` 的数组 | `[]` | verify-parallel | 当 `verify.parallel` 大于 1 时，仍然单独运行、旁边没有其他项的验收项（例如测量时间的项） |
| `adopted` | `true` | — | adopt-root-package | 由 `scripts/pmx-init --adopt` 写入。在这样的项目中，只保护 pmaster 自己的顶层脚本和 `scripts/lib/`（应用的其他 `scripts/` 文件仍可编辑；CODEOWNERS 逐个列出 pmaster 的脚本），并且 `scripts/verify` 直接运行设置检查和文档检查，而不经过属于应用的根 `package.json` |
| `committedEnvFiles` | `[".env.prod"]` | — | adopt-followup | 项目有意提交的 `.env` 文件，写从根目录起的路径。由人提交时可以通过 `.githooks/pre-commit` 和 `scripts/check-secrets`（项目自己的 `.gitleaks.toml` 仍然适用）；从 Claude Code（设置了 `CLAUDECODE`）或 Codex（设置了 `CODEX_THREAD_ID`）中提交会被拒绝，guard 也拒绝清除这些标记的命令。guard 不让 agent 的 Read、Grep、Edit 和 Write 工具接触任何 `.env` 文件，并拒绝按名称 `git add`；读写它的 Bash 命令（`cat`、`echo >>`、`cp`）和 `git add -A` 无法阻止。其他 `.env` 文件仍被拒绝 |
| `checks` | `{name, cwd, command, paths, needs?}` 的数组 | — | pmx-adopt | 现有项目自己的测试和检查命令（由 `scripts/pmx-init --adopt` 起草）。设置后，`scripts/verify` 运行它们来代替应用的默认检查（例如 `web-check`、`backend-test`）：当变更的路径匹配 `paths` 时（`dir/` = 该文件夹，`./` = 所有文件，用于位于根目录的应用；否则为完全相同的路径）在 `cwd` 中运行 `command`，使用 `--all` 时总是运行。`[]` 不为任何应用运行检查：没有应用有命令时 adopt 会这样写，`scripts/verify` 每次都会说出这些应用的名称。`needs` 列出必须存在的命令；`npm` 还需要 `cwd` 中的 `node_modules`。根检查、`reference-versions`、Terraform 和机密检查不变 |
| `apps` | `{path, stack, roles, structure?}` 的数组 | 新项目为所选的应用；接入的项目为找到并获批准的应用 | app-folders | 项目的应用，每个单独部署的东西一个，例如 `[{ "path": "web", "stack": "react-vite", "roles": ["screen"] }, { "path": "backend", "stack": "spring-boot", "roles": ["server"] }]`。`path`：从项目根目录起的文件夹（字母、数字、`.` `_` `@` `-` 和 `/`），应用在根目录时为 `"."`。`stack`：选择参考文件夹和默认检查，`react-vite` 和 `nextjs` 为 `<folder>-check`（`npm run check`），`spring-boot` 为 `<folder>-test`（`./gradlew test`）；`/` 变为 `-`，根目录的应用为 `app`。`roles`：`screen`、`server` 或两者。`structure`：仅用于 `spring-boot` 应用，为 `feature-layered`、`hexagonal` 或 `layered`，即创建新项目时的文件夹结构；由 `scripts/pmx-init` 写入，更新和 `--adopt` 从不添加。它只是记录：修改它不会移动代码，也不会改变指南或检查。文件属于包含它的最深文件夹的应用。服务器应用变更时，每个有 npm 脚本 `check:api` 的界面应用也会运行它，除非该应用自己的 `check` 在同一次 verify 中运行并调用 `npm run check:api`。npm workspace 中的应用使用顶层的 `node_modules`。检查、评审和技能用 `node scripts/lib/apps.mjs` 读取该列表。当列出的应用没有文件夹或构建文件、是指向项目之外的链接，或 `path` 不是文件夹本身的名称（链接，或把 `web` 写成 `Web`）时，`scripts/verify` 会失败。它每次都会说出哪些应用没有检查覆盖，并在把应用移出列表的变更中说出其文件夹仍然存在。它取代 `stack`：写了它就删除 `stack`；两者都有会失败。没有 `apps` 的项目仍像以前一样，按 `stack` 和创建时的文件夹工作 |
| `stack.backend`、`stack.frontend` | 字符串 | — | agent-flow | 仅用于没有 `apps` 的项目。选择参考文件夹的技术栈名称。必须与构建文件一致；不一致时 `scripts/verify` 失败。`scripts/pmx-init --adopt` 改为写 `apps`，只有当答案文件有 `frontend` 和 `backend` 而没有 `apps` 时才写 `stack`。`backend: "nextjs"`（仅限接入的项目）表示服务器代码在 Next.js 应用内：此时 `be-feat` 在那里工作，两个阶段都读取 `docs/reference-code/frontend/nextjs/` 以及后端、安全和前端指南。在以前接入的项目中，把 `pmx-init.answers.json` 中的 `frontend` 和 `backend` 设为 `"nextjs"` 并提交；下次用 `/pmx-update` 获取的版本会添加技能、指南和此设置。更新到已有的版本不会做任何事 |

## 你自己的设置（`~/.config/pmaster/config.json`）

按人保存，而不是在项目中（设置了 `$XDG_CONFIG_HOME` 时为 `$XDG_CONFIG_HOME/pmaster/config.json`）。不要手动编辑。

| 键 | 由谁写入 | 含义 |
|---|---|---|
| `projectsDir` | `scripts/pmx-init` | 新项目的默认文件夹 |
| `subscriptionReviewers` | 你在 Claude Code 中选择的答案 | 按项目：其评审是否可以使用你的 Codex（ChatGPT 订阅）。AI 不能写入 |
| `subscriptionReviewers` 中的 `claude` 部分 | 由你运行的 `scripts/pmx-config reviewer` | 按项目：在 Codex 中进行的评审是否可以使用你的 Claude（Claude 订阅）。AI 不能写入 |

如果 Codex 是用 ChatGPT 登录的（`codex login status`），而不是用 API 密钥，那么任务开始时每个项目会询问一次是否使用 Codex。问题会说明哪些内容会发送给 OpenAI、个人账户的数据可能被用于训练以及在哪里关闭，还有会使用什么。回答"使用"之前不会发送任何内容。你的答案适用于该项目的所有 worktree。如果你只使用 `/pmx-auto`，就没有人会问你：请让 AI 运行 `scripts/review subscription`。

- 使用 Codex：它在有两名或更多评审者的评审中担任一个席位。未安装、已登出、超出限额或太慢时，由 Claude 担任该席位，记录会说明原因。`scripts/review` 的时限是 2 分钟；用 `CROSS_REVIEW_TIMEOUT_MS` 修改。
- 不使用 Codex：项目 `crossReview.reviewers` 中的 Codex 也不会为你调用。无法读取此文件时，不调用任何 Codex。
- 要修改，请让 AI 运行 `scripts/review subscription --again`。Codex 已登出时也可以。只想在某一次自主运行中不用它，启动时说"不用 Codex"。
- 评审期间，Codex 只能读取交给它的文件夹和系统文件，并且不使用你的 `config.toml`，因此也不使用你在其中设置的模型。Codex 自己会把你的全局 `~/.codex/AGENTS.md` 以及技能的名称、描述和文件路径加到发送内容中。没有找到阻止前者的设置。Codex 的源代码中有一个用于技能列表的设置（`skills.include_instructions`）；pmaster 没有使用它，因为没有在 0.163.0 中确认过。

**在 Codex 中进行的评审使用 Claude。** 那里的评审者是 Codex 子代理。如果已登录 Claude 订阅，`scripts/review` 会在每个项目提示一次可以开启：在 Claude Code 和 Codex 之外的终端运行 `scripts/pmx-config reviewer`。它会先说明哪些内容会发送给 Anthropic、个人账户的数据可能被用于训练，以及会使用什么。只有 `y` 才会开启；要修改请再次运行。在此之前不会向 Claude 发送任何内容。

- Claude 在有两名或更多评审者的评审中担任一个席位，但不担任在代码中找问题的席位。它在空文件夹中不带工具运行，也不会得到 API 密钥。
- 未安装、已登出、以 API 计费方式登录、超出限额或太慢时，由 Codex 担任该席位，记录会说明原因。
- 变更中有机密值，或没有 `gitleaks` 可用来查找时，不会发送任何内容。
