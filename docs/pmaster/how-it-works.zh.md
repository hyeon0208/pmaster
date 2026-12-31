# 工作原理
<!-- updated: 2026-12-31 -->

语言: [English](how-it-works.md) | [한국어](how-it-works.ko.md) | 中文

## 流程

项目从 `scripts/pmx-init` 开始（已有项目用 `scripts/pmx-init --adopt` 接入，其 `checks` 取代默认的后端和前端检查）：答案写入 `pmx-init.answers.json` 和 `workflow.config.json`。每个变更请求都经过 `pmx-run` 技能，它按任务类型（功能、仅规划、缺陷、重构）选择流程，并读取 `SKILLS.md` 中列出的阶段技能。大的变更在写代码之前先拆成几块，每块是一个任务，也是一个可以单独合并的 PR。`scripts/pmx-session plan` 显示每块要改的文件、哪些可以同时进行（彼此无 depends、无共享文件、属于不同功能）以及合并顺序。由人选择并行或依次进行；没有明确同意，或开启了 `git.autoMerge` 时，依次进行。并行时，`scripts/pmx-session open` 为每个并行任务创建 worktree，并在新的终端会话中从简短的交接文件开始。`scripts/pmx-session prs` 按合并顺序列出各任务打开的 PR：链接、改动内容、检查结果，以及排在该位置的原因。

## 规划

功能在写代码之前，于 `product/features/<slug>/` 中按固定顺序规划：

1. 访谈（`pmx-interview`）只在谁使用、为什么、何为成功不清楚时进行；否则用一行说明跳过的原因，让人可以推翻。
2. intent 草稿（`intent.md`）。
3. grilling（`pmx-grill`）：分轮提问，每个问题附推荐答案。
4. 复述（`pmx-restate`）：批准前总是用平白的话把计划讲一遍。
5. 意图检查：按决策清单（数据、平台、成本与隐私、运维、界面）只问 intent 尚未回答的项。intent 中列出 AI 自行决定的事项，以及每个难以撤回的决定的选项、理由和变更成本。
6. 一页批准：`intent.md` 顶部的摘要和 `acceptance.json`（3–10 项，每项带证明它的命令）一起批准。

大型变更（后端和前端同时改动、新增表或 API、可拆分的工作）还需获批的 `implementation.md`。在 `progress.md` 出现批准行之前，plan gate 阻止 `product/`、`TASKS.md` 和 `.pmaster/` 以外的写入。之后，有界面的功能还要批准设计：在此之前 plan gate 阻止有界面的应用的代码，设计文件夹保持开放。批准行带有草稿的指纹，草稿有改动时再次阻止，直到新草稿获批。缺陷修复、没有新界面的小功能和 `design: none` 的项目没有设计步骤。

## Hook

注册在 `.claude/settings.json`；代码在 `scripts/lib/`。

| 事件 | 文件 | 作用 | 是否阻止 |
|---|---|---|---|
| PreToolUse | `guard.mjs` | 受保护路径、绕过流程、`git.autoCommit` / `git.autoPush` 关闭时的提交和推送、部署命令；自主工作中还有停止或删除不属于它自己的东西的 Docker 命令 | 是 |
| PreToolUse | `plan-gate.mjs` | 进行中的功能没有批准记录时，`product/` 以外的代码修改；设计未获批或批准后有改动时，有界面的应用的代码修改 | 是 |
| PreToolUse、PostToolUse | `docs-guard.mjs` | 所需文档未在本会话读过（或读后已变化）时阻止变更，是否读过由该会话自己的对话记录判断；写入索引所依据的文档时重建 `docs/wiki/index.md` | 是 |
| UserPromptSubmit | `stage-line.mjs` | 一行：根据记录（`status.mjs`）计算的进行中任务阶段，以及最后回答开头三行的提示（是否完成、您要做什么、窗口能否关闭）；直接回答 `/pmx-status`（任务列表，不经模型，用 `docsLanguage` 的文字）；遇到“接着做”（或“이어서 해줘”、“resume”）时附上继续的位置、已记录的批准和未提交的文件 | 仅在回答 `/pmx-status` 时 |
| Stop | `stop-hook.mjs` | 任务处于 In Progress 时运行 `scripts/verify`，失败则阻止停止，最多 `maxIterations` 次 | 是 |
| SessionStart | `skills-hook.mjs`、`docs-guard.mjs` | 技能集合变化时报告重复技能；显示进行中（或等待合入）的任务及其阶段和下一步；通过 pull request 工作的项目中，显示 CI 失败的本人 pull request（向 `gh` 查询，最多 5 秒；无法得知时不作说明）；对话压缩后，告诉模型当前阶段以及要重新读取的技能和文件；列出文档（每个一行；Wiki 只列出改代码前必须先读的页面），并提示按 `pmx-ask` 的方式回答提问 | 否 |

## 在 Codex 中

用 Codex CLI 打开项目时，`.codex/hooks.json` 运行同样的检查。`scripts/lib/codex/hook.mjs` 把 Codex 的调用（shell、`apply_patch`、MCP）交给 guard、plan gate 和 docs guard；阶段行和 Stop hook 与上面是同一批文件。用 `$pmx-run` 和 `$pmx-status` 代替以斜杠开头的命令。

| 内容 | 在 Codex 中 |
|---|---|
| 开启检查 | 由人在 `/hooks` 中信任这些 hook，`.codex/hooks.json` 每次变化后需再次信任。没有被信任的 hook，Codex 会不作提示地跳过。此时 `scripts/verify` 和 `scripts/land` 拒绝运行，`AGENTS.md` 也要求 AI 不做任何修改 |
| 修改受保护的文件 | 阻止，因为 Codex 无法就单个修改询问人。AI 在 `.pmaster/patches/` 中写补丁，由人运行 `git apply` |
| 必须先读的文档 | 根据会话记录中 shell 命令的输出判断 |
| 从脚本中调用的 shell 命令（Codex 的大多数模型以这种方式调用工具） | AI 必须在脚本中直接写明文件夹；否则会被阻止，并告诉 AI 怎样写 |
| 45 秒内没有完成的检查 | 阻止该调用 |
| 可继续输入的 shell（`tty`）、在 shell 中输入的 `apply_patch`、在 shell 中打开的 `.env` 文件 | 阻止 |
| `git commit`、`scripts/verify`、`scripts/review` | 在 Codex 的沙箱中无法工作，因此 AI 会请求在沙箱外运行 |
| 评审者 | Codex 子代理。已登录的 Claude 只有在你开启之后才担任一个席位（`docs/pmaster/configuration.zh.md`） |
| 没有的功能 | `/pmx-auto`、并行会话、`/pmx-start`、`/pmx-adopt`、`/pmx-update` |

有自己的 `.codex/hooks.json` 的项目需要把 pmaster 的 hook 加进去；在此之前，pmaster 的检查不会在 Codex 中运行。

## 技能

模型可调用的只有 `pmx-run`。阶段技能设置了 `disable-model-invocation: true`，其描述不占用上下文；步骤需要时由 `pmx-run` 读取 `.claude/skills/<name>/SKILL.md`，人可以用 `/<name>` 运行。自己添加的技能放在对应领域目录（例如设计目录的 `.claude/skills/`），在从该目录启动的会话中加载。`npm run check:skills` 报告做同样事情的技能，并推荐保留一个。

## 文档

| 文档 | 内容 |
|---|---|
| `product/PRODUCT.md` | 产品做什么、遵循什么规则（政策来源） |
| `product/GLOSSARY.md` | 服务使用的词语及其代码名称，只含经人确认的词语 |
| `PLAN.md` | 选了什么：技术栈、版本、托管，每项一行 |
| `docs/wiki/<kind>/<name>.md` | 服务 Wiki，每个主题一页：政策、功能、界面、架构、运维、决定、经验教训；front matter 中的 `paths` 指出需要先读此页面的代码 |
| `docs/topics/<name>.md` | 尚未移入 Wiki 的部分现在如何工作（仅存在于 Wiki 出现之前创建的项目） |
| `docs/adr/NNNN-<title>.md` | 为何这样选；不修改，由新记录取代 |
| `docs/wiki/index.md` | 所有页面和决定记录的自动列表，以及政策、术语表、界面和规划的位置（`npm run docs:index`）；`/pmx-ask <问题>` 据此回答 |
| `docs/raw/` | 人交来整理进 Wiki 的文档原件；不进 git。`/pmx-wiki <文件或文本>`（或直接说“整理进 Wiki”）先展示新页面、要改的页面和相互矛盾之处，批准后才写入。`/pmx-wiki start` 根据代码和文档为已有的服务创建最初的页面：先列出，由人选择。`/pmx-wiki check` 显示互相矛盾的内容、可能比代码旧的页面（`node scripts/lib/wiki-check.mjs`）、失效的链接和没有页面的主题；失效的链接也会让 `npm run check:docs` 失败 |
| `docs/pmaster/` | 如何使用 pmaster，与服务的文档分开；更新 pmaster 时随之更新 |
| `TASKS.md` | 接下来要做的事 |
| `product/features/<slug>/progress.md` | 一个功能的记录：尝试、批准、停止 |

pmaster 创建和使用的所有文档与文件（谁写、何时读、是否进入 Git、何时删除）：[documents.zh.md](documents.zh.md)。

## 检查与 verify

`scripts/verify` 给出一个判定：VERIFIED（退出码 0）、NOT VERIFIED（1）或 INCONCLUSIVE（2，工具问题、不稳定的通过、超时或没有可比较的基准）。它把工作区与基准分支（`git.mergeInto`：`main`，team 模式为 `dev`；本地分支落后时用 `origin/` 上的那份）的 merge-base 比较，并运行：

| 内容 | 失败条件 |
|---|---|
| 变更路径对应的检查（后端测试、前端检查、根目录脚本测试、配置和文档检查、参考版本、Terraform、密钥）；`--all` 运行全部检查 | 检查失败 |
| 进行中任务的验收项（`product/features/<feature>/acceptance.json`） | 某项的 `verify` 命令失败 |
| red 检查 | 新项在添加它的提交中已经通过；未提交时（`git.autoCommit` 为 false）：没有一次先前的 verify 运行以相同测试看到它失败就通过了（标准和测试先于代码） |
| 已批准的标准 | 基准上的某项被修改或删除 |
| `TASKS.md` 的任务编号 | 本次修改把一个编号用在第二条任务上；基准上已经重复的编号只作提示 |
| 本次变更完成的任务的 Wiki 记录 | 功能或缺陷任务没有在 `progress.md` 中写明改了哪些 Wiki 页面（`wiki: <页面>, <页面>`，页面须存在且在本次变更中有改动），或为什么不用改（`wiki: none, <原因>`）。`task:` 行没有写类型时只作提示；没有开启 pmaster 文档检查的项目不检查。只运行这一项：`node scripts/lib/verify/wiki-record.mjs` |
| 测试数量 | 某测试文件的测试比基准少或跳过更多；字符串或注释中的测试不计入 |

如果没有任何基准分支与当前工作有共同的提交（历史被截断的克隆、本地没有 `main` 或 `dev`），就无法比较已提交的变更。检查照常运行，有失败时仍为 NOT VERIFIED；没有失败时判定为 INCONCLUSIVE，报告会说明如何取得基准：`git fetch --unshallow`、获取或创建该分支，或仅对这一次运行使用 `--base <分支或提交>`。Stop hook 和 `scripts/land` 需要该分支本身：如果它在 origin 上用的是别的名称，`git remote set-head origin -a` 会告诉 git 是哪个分支。只有还没有任何提交的仓库才会在没有基准的情况下判定。此时 `scripts/prove-check` 也不证明任何内容。

卡住的命令会连同它启动的所有进程一起被终止：超过时限（检查和验收项都是 40 分钟），或者 5 分钟内没有任何进程使用 CPU 也没有输出。它不会重跑，报告、`result.json` 和日志会写出当时仍在运行的进程。verify 运行期间，运行文件夹中的 `running.json` 写着正在运行的命令和开始时间（同时运行多个时写最先开始的那个，其余的名字在 `others` 中）。

验收项默认逐个运行。在 `workflow.config.json` 的 `verify.parallel` 中写明可同时运行的数量后，多个项会一起运行；`verify.alone` 中列出的项仍然单独运行。判定方法不变，结果按文件中的顺序记录。在 pmaster 仓库中，只指向刚刚在全部脚本测试里通过的测试的项不再重跑，直接使用该结果；新的项、被跳过或不存在的测试、其他形式的命令，以及修改了 `package.json`、`.npmrc` 或结果记录器的变更，始终实际运行。

失败的测试按文件（或类）和名称写入报告与失败特征，名称取自测试工具写给机器读的结果：node 测试运行器、vitest、Playwright 和 Gradle。每个命令都会得到一个空文件夹，由变量 `PMX_TEST_REPORTS` 指明；verify 读取工具直接写在其中的 JUnit XML（`*.xml`），读完即删除。Gradle 无需改动：只读取本次命令写出的 Gradle 结果。对于简单的 `node --test …` 验收项，verify 会再加一个 reporter，退出码和输出不变。没有报告时，从输出中猜测名称。新项目的 vitest 和 Playwright 配置已包含此设置；已连接的项目请自行添加：

```ts
const reports = process.env.PMX_TEST_REPORTS
// vitest, in "test"
...(reports && { reporters: ['default', ...(process.env.GITHUB_ACTIONS === 'true' ? ['github-actions'] : []), 'junit'], outputFile: { junit: `${reports}/vitest-${Date.now()}.xml` } }),
// Playwright
reporter: [['list'], ...(reports ? [['junit', { outputFile: `${reports}/playwright-${process.pid}.xml` }] as const] : [])],
```

结果和日志保存在 `.pmaster/evidence/<feature>/<run>/`；每个功能保留最近的运行（5 次，`maxSameFailure` 更大时取它）和最后一次通过，超过 30 天的运行会被删除。`scripts/audit-run` 另外查找从测试中删除或放进字符串、注释的断言、`expect(1).toBe(1)` 这类空检查，以及改动的受保护路径。CI 在每个 pull request 上再次运行两者。

verify 失败期间，Stop hook 阻止代理停止，最多 `maxIterations` 次（自主作业的负责人以 `BLOCKED` 结束时不阻止：该任务会被搁置，不会合并）。由 CI 判定 pull request 的项目中，Stop hook 不运行 verify：合并前由 CI 运行全部检查。如果最近一次 verify 在同一提交上、以同一基准把当前内容判为 VERIFIED，hook 不再运行它，直接允许停止；不论那次运行由谁、以什么环境变量启动。Claude Code 只等待 hook 20 分钟（`.claude/settings.json` 中的 `timeout`），因此到此前 1 分钟仍未结束的 verify 会被终止，并阻止停止：代理随后自己在后台把 verify 运行到底，其 VERIFIED 在下一次停止时有效。同一失败连续出现 `maxSameFailure` 次时（按之前运行的结果计数），代理停止并把尝试记录到 `progress.md`。没有可判断原因的输出的失败（例如输出被 `grep -q` 吞掉的命令）按 `<名称>: no output` 计数，到该次数的两倍才停止，也不写入错误记录。

## 落地与 Git 模式

每个任务从 `git.mergeInto` 创建功能分支。`fast`：分支不经 pull request 进入 `main`。`team`：通过 pull request 进入 `dev`，`main` 在人发布时移动。`custom`：自己的取值。默认情况下 AI 既不提交也不推送：`scripts/land` 验证工作区，并输出供人运行的提交（先标准和测试，后变更）以及合并或 pull request 命令。AI 能做到哪一步（只显示命令、提交、到 PR 为止、到夜间自动合并为止）由人用 `scripts/pmx-config ai` 回答一个问题来决定；模式用 `scripts/pmx-init --mode <mode>` 切换。把项目放到 GitHub 并设置 `main` 的保护规则，由人用 `scripts/pmx-config github` 完成。

## 代理与评审

评审：在代理自己打开 pull request 的地方（`git.needPR`、`autoCommit`、`autoPush`），如果工作流有 `Verify (base checks)` 作业，则由 CI 判定：该作业与 pull request 自己的检查并行，用基准分支的 `scripts/verify` 和 `scripts/audit-run` 运行。此时没有本地完整验证；同一批审查者再看一遍修改后，`scripts/land --ci` 才打开 pull request。AI 不在窗口中等待 CI：只确认检查已开始、没有冲突，然后说明正在等待。它不是必需检查，因此合理改变检查的变更仍可由人合并。其他地方，在 VERIFIED 和 `pmx-review` 步骤之后，`judge` 代理在干净的 worktree 中检出变更和基准分支，用基准分支的 `scripts/verify` 和 `scripts/audit-run` 运行，不信任作者的证据。未提交的工作会被复制进去，新标准只用标准和测试重跑。

评审（`pmx-review`、`scripts/review`）：同一个评审在批准前的计划（追问之前）和首次 VERIFIED 之后的代码（judge 之前）上运行。不会询问评审者人数。人可以说出范围（`검토 2-4`、“2-4 名评审者”），或在配置中设置 `review.reviewers`，在范围内按工作规模选 1 到 5 名评审者。没有设定时由 1 名评审者评审，高风险的工作（决定或阻止合并的代码、登录、权限、支付、机密值、数据库）由 2 到 3 名评审。是否高风险由改动文件的路径或该功能 progress.md 中的 `risky:` 行判断；人设定的数字始终优先。每个视角（找问题、从零重来、目标与政策、规则与结构、安全与数据、测试、界面变更时的界面）都有人负责，每位评审者以专家角色评审，人数少时一人负责多个视角。高风险的工作由第二名评审者先看安全，安全不交给外部模型；只有两名评审者且其中一名是外部模型的代码评审，安全仍由第一名评审者 Claude 一并负责。一名评审者主看“如果今天从零开始”，给出替代方案，由主模型选择照旧、现在改或留给下一个任务。开启 `crossReview.enabled` 后，配置的模型在 gitleaks 扫描后占据席位；没有密钥、超出额度或出错的模型由 Claude 子代理代替，记录中写明原因，评审者不会为零。订阅 ChatGPT 的人也可以让自己的 Codex 担任一个席位：`scripts/review subscription` 生成问题，`pmx-run` 在任务开始时每个项目只问一次，回答“使用”之前不会向 OpenAI 发送任何内容。评审者互相看不到，由主模型逐条决定（不投票），记录在 `product/features/<slug>/cross-review.md`。规划阶段需要人决定的意见并入追问问题。自主工作对每个提交使用同样的范围和分配，其负责人用开始界面批准的范围进行计划评审；由本人的 Codex 担任席位时，开始画面会显示。在终端用 `scripts/pmx-config cross-review` 设置模型。

Self-correct：`scripts/verify` 把每次失败记录到主检出的 `.pmaster/mistakes.jsonl`，每个任务和失败签名一行（red 阶段、detached HEAD 和 CI 中不记录；INCONCLUSIVE 和不稳定的运行不算错误，但会记录 STOP）。同一签名在 `selfCorrect.threshold` 个不同任务中失败，或人提出要遵守的规则时，`pmx-correct` 技能（pmx-run 第 6 节，在功能提交和评审之后）把它变成检查或一行指导。新检查用 `scripts/prove-check` 证明（在基准上通过、仅有复现时通过、两者一起时失败）。受保护的变更保留为补丁，由人用 `! git apply` 应用；guard 阻止代理应用。该变更作为单独的 `chore(correct)` 提交落地，由评审再次检查。

## 配置

见 [configuration.zh.md](configuration.zh.md)。
