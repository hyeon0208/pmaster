# 文档与文件
<!-- updated: 2026-12-31 -->
<!-- pmaster:documents -->

语言：[English](documents.md) | [한국어](documents.ko.md) | 中文

pmaster 创建和使用的所有文档与文件：在哪里、谁写、何时读、是否进入 Git、何时删除。保留意图的记录（规划、验收标准、决策）从不删除，只整理无限增长的记录。状态文件由脚本和 hook 自动生成，不要手动修改。脚本使用了本指南中没有的 `.pmaster/` 文件时，`npm run check:docs` 会失败。

## 规划与政策

| 内容 | 位置 | 谁写 | 何时读 | Git | 何时删除 |
|---|---|---|---|---|---|
| 产品政策 | `product/PRODUCT.md` | AI 起草，人批准 | 规划功能时 | 是 | 不删除 |
| 术语表（术语、代码名称、通俗说明） | `product/GLOSSARY.md` | AI 编写，只写经人确认的词语，在计划批准之后 | 规划、命名和评审代码时 | 是 | 不删除 |
| 技术与平台选择 | `PLAN.md` | AI 起草，人批准 | 选择技术或修改 `infra/`、compose、依赖文件时 | 是 | 不删除 |
| 任务列表 | `TASKS.md` | AI，在任务开始和结束时 | 每个任务开始时，以及 `/pmx-status`、提示 hook 和会话开始 hook（为了在 main 上找到任务，也读本地任务分支的 TASKS.md） | 是 | 不删除（行移到 Completed） |
| 项目介绍 | `README.md`、`README.ko.md`、`README.zh.md` | AI，随变更一起 | 人 | 是 | 不删除 |
| issue、PR 和发布模板 | `.github/ISSUE_TEMPLATE/`、`.github/pull_request_template.md`、`.github/release_template.md` | pmaster（项目已有自己的则保留） | 编写 issue、PR 或发布说明时 | 是 | 不删除 |

## 给 AI 的指令

| 内容 | 位置 | 谁写 | 何时读 | Git | 何时删除 |
|---|---|---|---|---|---|
| 项目规则 | `AGENTS.md`（以及各文件夹自己的 `AGENTS.md`） | 人；纠正会添加规则行 | 每个会话 | 是 | 不删除 |
| Claude Code 入口 | `CLAUDE.md` | 人 | 每个会话（导入 `AGENTS.md`） | 是 | 不删除 |
| 技能表 | `SKILLS.md` | 人 | 选择技能时 | 是 | 不删除 |
| 技能与评审 | `.claude/skills/<name>/SKILL.md`、`.claude/agents/<name>.md` | 人（受保护路径） | 运行该步骤时 | 是 | 不删除 |
| 供 Codex 使用的同类文件 | `.agents/skills/pmx-run/SKILL.md`、`.codex/agents/judge.toml`、`.claude/skills/pmx-run/codex.md` | 人（受保护路径） | Codex；前两个只指向上面的文件 | 是 | 不删除 |
| 专家指南 | `docs/experts/<expert>.md` | pmaster | 阶段开始时（该技能会指向指南） | 是 | 不删除 |
| 贴合本服务的专家句子 | `product/experts/<expert>.md` | AI 提议，人批准（`pmx-fit`） | 与专家指南一起 | 是 | 不删除 |
| 参考代码 | `docs/reference-code/<area>/<stack>/` | 人 | 实现之前 | 是 | 不删除 |

## 功能文档

| 内容 | 位置 | 谁写 | 何时读 | Git | 何时删除 |
|---|---|---|---|---|---|
| 功能规划 | `product/features/<feature>/intent.md` | AI 编写，人批准 | 实现该功能时 | 是 | 不删除 |
| 验收标准 | `product/features/<feature>/acceptance.json` | AI 编写，人批准（修改已批准的项需要人） | `scripts/verify` 每次运行 | 是 | 不删除 |
| 实现计划 | `product/features/<feature>/implementation.md`、`plan.md` | AI | 实现大变更期间 | 是 | 不删除 |
| 进度记录 | `product/features/<feature>/progress.md` | AI、verify 和 Stop hook（只追加）；pmx-run 在任务开始时写 `task: <id> (<类型>)` 行（`feature`、`bug`、`refactor` 或 `other`），功能或缺陷完成时写 `wiki:` 行（改了哪些 Wiki 页面，或为什么不用改），在判定后写 `judge: <verdict> (<判定键>)` 行，由 CI 判定时写 `re-review: <CLEAR\|OPEN> (<键>)` 行 | 继续该功能时，以及 `/pmx-status` 和继续功能计算阶段时（只读以日期开头的记录行） | 是 | 不删除 |
| 评审记录 | `product/features/<feature>/cross-review.md` | `scripts/review` 和评审者 | 修复评审意见时 | 是 | 不删除 |
| 决策问题（自主工作） | `product/features/<feature>/questions.md` | 自主工作的负责人 | `scripts/pmx-auto decide` 的意见者 | 是 | 不删除 |
| 设计画布 | 设计目录的 `index.html` 和 `screens/`（目录由 `node scripts/lib/apps.mjs` 给出）：按用户点击的顺序连接服务的所有界面。画布之前的设计在该目录的 `<feature>/` | AI 编写，人批准 | 界面工作之前 | 是 | 不删除（任务完成时新方案成为当前界面） |

## 项目文档

| 内容 | 位置 | 谁写 | 何时读 | Git | 何时删除 |
|---|---|---|---|---|---|
| Wiki 页面（服务做什么、现在如何工作，按主题） | `docs/wiki/<kind>/<name>.md`、`docs/wiki/overview.md` | AI，随变化更新 | 回答问题或规划变更时；若有 `paths`，修改其下的代码之前（读之前文档 guard 会阻止） | 是 | 不删除（随变化修改） |
| Wiki 页面规则 | `docs/wiki/README.md` | pmaster | 写页面之前 | 是 | 不删除 |
| 已整理进 Wiki 的文档原件 | `docs/raw/<日期>-<名称>` | 计划批准后由 AI 放入副本（`pmx-wiki`），或由人放入 | 将页面与原件对照时 | 否（被 git 忽略） | 由人删除；删除文件夹时会一并消失，请自行保留原件 |
| 主题文档（现在如何工作，尚未移入 Wiki；仅存在于 Wiki 出现之前创建的项目） | `docs/topics/<name>.md` | AI，随变化更新 | 修改其 `paths` 下的代码之前（读之前文档 guard 会阻止） | 是 | 不删除（随变化修改） |
| 决策记录（为什么） | `docs/adr/NNNN-<title>.md` | AI 编写，人批准 | 需要理由或修改决策时 | 是 | 不删除（由新记录取代） |
| Wiki 目录 | `docs/wiki/index.md` | `npm run docs:index` 和文档 guard | 被提问或规划变更时最先读 | 是 | 重新生成 |
| pmaster 使用方法（说什么或输入什么、工作方式、设置、本指南） | `docs/pmaster/` | pmaster | 询问如何使用 pmaster 时 | 是 | 不删除；更新 pmaster 时会被替换 |

## 设置

| 内容 | 位置 | 谁写 | 何时读 | Git | 何时删除 |
|---|---|---|---|---|---|
| 工作流设置 | `workflow.config.json`（格式 `workflow.schema.json`） | 人（受保护路径） | 所有脚本和 hook | 是 | 不删除 |
| Hook 与权限 | `.claude/settings.json` | 人（受保护路径） | Claude Code | 是 | 不删除 |
| 供 Codex 使用的 hook | `.codex/hooks.json` | 人（受保护路径） | Codex，在人于 `/hooks` 中信任之后 | 是 | 不删除 |
| 受保护路径的代码所有者 | `.github/CODEOWNERS` | 由 `scripts/lib/guard.mjs` 生成 | GitHub | 是 | 不删除 |

## 记录与状态

`.pmaster/` 下的一切都由脚本和 hook 生成，除 `.pmaster/installed.json` 外不进入 Git（gitignore），也不手动修改。各工作树（worktree）共用主检出的 `.pmaster/mistakes.jsonl`。

| 内容 | 位置 | 谁写 | 何时读 | Git | 何时删除 |
|---|---|---|---|---|---|
| 检查证据（每次 verify 运行的结果、日志和 `verify.pid`, `running.json`） | `.pmaster/evidence/<feature>/<run>/` | `scripts/verify`（代理在 `.pmaster/evidence`、功能文件夹和运行文件夹中写入、复制、链接、解包或删除时，即使经过符号链接，guard 也会阻止；与其他 guard 规则一样，这是第一层，自己写文件的脚本（如 `node -e`）可以绕过） | 人、`scripts/land`、计算相同失败次数的 verify（每个结果在 `streak` 中延续次数，删除运行文件夹也不会减少），以及 `/pmx-status`、提示 hook 和会话开始 hook（当前分支的最后一次运行） | 否 | 每次 verify 时，每个功能保留最近 5 次运行（不少于 `maxSameFailure`）和最后一次通过；超过 30 天的运行除最后一次通过外都删除。完成的运行立即计入数量；只有没有结果的文件夹（仍在运行的 verify、正在截图）保留 10 分钟 |
| 截图与 API 调用 | `.pmaster/evidence/<feature>/<time>-drive/` | AI（`verify`、`design-sync` 技能） | 人 | 否 | 与上面的运行一样整理 |
| 错误记录 | `.pmaster/mistakes.jsonl` | `scripts/verify`、`scripts/mistakes` | `pmx-correct`（`scripts/mistakes due`） | 否 | 已解决或已被阻止的行在解决 90 天后删除，其余保留 |
| 纠正补丁 | `.pmaster/corrections/<id>/` | `pmx-correct` | 应用补丁的人 | 否 | 手动 |
| 在 Codex 中对受保护文件的变更 | `.pmaster/patches/<name>.patch` | AI，在 Codex 中 | 应用补丁的人 | 否 | 手动 |
| red 记录 | `.pmaster/state/red.json` | `scripts/verify`（在锁内合并） | verify 的 red 检查，以及 `/pmx-status` 和 hook 判断“测试先行”阶段 | 否 | 不删除（很小） |
| 最后一次 VERIFIED 的提交和内容 | `.pmaster/state/last-verified.json` | `scripts/verify` | Stop hook（相同内容不再重复验证） | 否 | 覆盖；之后的 verify 不是 VERIFIED 时删除 |
| Stop hook 次数 | `.pmaster/state/stop-hook.json`、`.pmaster/state/stop-hook.log` | Stop hook | Stop hook | 否 | 覆盖；只有在没有功能的任务中允许停止时日志才增长 |
| 没有功能时的相同失败记录 | `.pmaster/state/same-failure.log` | `scripts/verify` | 人 | 否 | 手动 |
| 写入锁 | `.pmaster/state/red.json`、`.pmaster/mistakes.jsonl` 旁边的 `<file>.lock/` | `scripts/lib/state-file.mjs` | 下一个写该文件的一方 | 否 | 每次写完立即删除（超过 10 秒的锁会被删除） |
| 技能指纹 | `.pmaster/state/skills-hash` | SessionStart hook | SessionStart hook | 否 | 覆盖 |
| 已提示可以在 Codex 中用 Claude 评审 | `.pmaster/state/claude-reviewer-told` | 在 Codex 中运行的 `scripts/review` | 下一次 `scripts/review` | 否 | 不删除（空文件） |
| hook 在 Codex 会话中运行过的痕迹 | 所有 worktree 共用的 git 文件夹中的 `pmaster/codex/<session>` | Codex 中每次调用前的检查 | 该会话的 `scripts/verify` 和 `scripts/land` | 否 | 手动（每个一行） |
| pmaster 版本记录（版本、提交、来源、每个 pmaster 文件和区块的指纹） | `.pmaster/installed.json` | `scripts/pmx-init`、`scripts/pmx-init --adopt`、`scripts/pmx-update` | `scripts/pmx-update`、SessionStart hook | 是（用 `git add -f` 加入） | 不删除，每次更新重写 |
| 新版本检查 | `.pmaster/state/update-check.json` | SessionStart hook（每天最多一次） | SessionStart hook | 否 | 覆盖 |
| 本地应用状态 | `.pmaster/state/dev-up/` | `scripts/dev-up` | `scripts/dev-up --down` | 否 | 停止时 |
| 并行会话 | `.pmaster/sessions`、`.pmaster/handoff.md`、`.pmaster/session-result.md`、`.pmaster/before-merge.patch` | `scripts/pmx-session` | 新会话和 `scripts/pmx-session results` | 否 | 会话合并之后 |
| PR 正文 | `.pmaster/pr/<task>.md` | AI，按模板填写 | `scripts/land --body` 和自主工作运行器 | 否 | 手动 |
| 私有名称（仅 pmaster 仓库） | `.pmaster/private-names.txt` | 人 | `scripts/check-private.mjs` | 否 | 手动 |
| 旧版本（不再使用） | `.pmaster/state/attempts.json`、`.pmaster/state/docs-read/` | 现在没有：相同失败次数来自证据，读过的文档来自会话对话记录 | 不读 | 否 | 由下一次 verify 和会话开始删除 |

## 自主工作

| 内容 | 位置 | 谁写 | 何时读 | Git | 何时删除 |
|---|---|---|---|---|---|
| 运行状态与批准 | `~/.pmaster/auto/<repo>/` | `scripts/pmx-auto` 及其 hook | 运行器 | 否 | 由运行器 |
| 用话交办的原句和任务列表 | `~/.pmaster/auto/<repo>/handover/<list>.json`；已用过的话的时间和上次停止的时间：`used-words.json`、`last-stop.json` | guard 的 hook、`scripts/pmx-auto handover`、停止 | `scripts/pmx-auto handover` | 否 | `handover/<list>.json` 在读取时；另外两个保留 |
| 在运行之后等待的任务，以及最终没有开始的任务和原因 | `~/.pmaster/auto/<repo>/queue/`、`~/.pmaster/auto/<repo>/not-started.json` | `scripts/pmx-auto handover`、运行器 | 结束上一次运行的运行器和 `/pmx-auto status` | 否 | 等待的条目在取出或停止时；原因在下次开始时 |
| 停止的运行继续时使用的状态 | `~/.pmaster/auto/<repo>/runs/<run>/sealed/`，其哈希值在 origin 的 `refs/pmx-auto/<run>` | 运行器（每次保存时） | `/pmx-auto resume` 时由运行器 | 否（ref 中只有哈希值） | 运行完成时；停止的运行的 ref 在本机开始新运行时删除 |
| 未通过的固定检查的日志 | `~/.pmaster/auto/<repo>/runs/<run>/checks/` | 运行器 | 负责修复的负责人和人（报告中写明文件夹） | 否 | 随运行记录删除（保留最近 10 次），每个任务保留最后 6 次 |
| 运行器执行 fetch、push 和 `gh` 的仓库（含开始时的 git 设置） | `~/.pmaster/auto/<repo>/origin/` | 运行器，运行开始时 | 运行器；设置只有本人可读 | 否 | 运行结束或停止时 |
| 正在进行的步骤开始之前的 git 设置、标记和 git hook | `~/.pmaster/auto/<repo>/runs/<run>/git-before.jsonl`、`~/.pmaster/auto/<repo>/runs/<run>/git-hooks-before.jsonl` | 运行器 | `/pmx-auto resume` 时由运行器，以及还原变化的人；只有本人可读 | 否 | 随运行记录删除（保留最近 10 次） |
| 运行开始时 origin 的地址、git 设置和 git hook（只告知的项目仅保存哈希） | `~/.pmaster/auto/<repo>/runs/<run>/git-start.json` | 运行器，运行开始时 | `/pmx-auto resume` 时由运行器，以及还原变化的人；只有本人可读 | 否 | 运行完成时 |
| 用来判定提交的仓库 | `~/.pmaster/auto/<repo>/runs/<run>/git/<task>-…/` | 运行器，每轮重新创建 | 运行器（固定检查和审查者从中借用对象） | 否 | 任务结束时 |
| 运行工作树与冻结的工具 | `~/.pmaster/auto-work/<repo>/<run>/` | 运行器 | 负责人和评审者 | 否 | 运行结束后 |
| 早晨报告 | `.pmaster/auto/<date>/report.md` | 运行器 | 运行后的人 | 否 | 手动 |
