# 工作原理
<!-- updated: 2026-12-10 -->

语言: [English](how-it-works.md) | [한국어](how-it-works.ko.md) | 中文

## 流程

项目从 `scripts/pmx-init` 或 `/pmx-start` 开始(已有项目用 `scripts/pmx-init --adopt` 连接,其 `checks` 代替默认的后端与前端检查),答案保存在 `pmx-init.answers.json` 和 `workflow.config.json`。每个功能先用 `pmx-plan` 规划(由人批准 intent 和验收标准),再由 `pmx-run` 按 `SKILLS.md` 选择阶段技能来实现。工作拆成多个任务时,`scripts/pmx-session plan` 列出可以同时进行的任务(彼此不依赖、不改同一文件、属于不同功能);由人选择并行或依次进行,`scripts/pmx-session open` 为每个并行任务建立 worktree 并在新终端会话中启动,先读一份简短的交接文件。

## 检查与 verify

`scripts/verify` 给出一个判定:VERIFIED(exit 0)、NOT VERIFIED(1)或 INCONCLUSIVE(2,工具问题或 flaky 通过)。它把工作区与基准分支(`git.mergeInto`:`main`,team 模式为 `dev`)的 merge-base 比较,并运行:

| 内容 | 失败条件 |
|---|---|
| 已更改路径的检查(后端测试、前端检查、根目录脚本测试、配置与文档检查、参考版本、Terraform、密钥);`--all` 运行全部检查 | 检查失败 |
| 进行中任务的 acceptance 条目(`product/features/<功能>/acceptance.json`) | 条目的 `verify` 命令失败 |
| red 检查 | 新条目在添加它的提交上已经通过;未提交时(`git.autoCommit` false),没有先用相同测试看到它失败的 verify 运行就通过(标准和测试要先于代码) |
| 已批准的标准 | 基准分支上的条目被修改或删除 |
| 测试数量 | 测试文件中的测试比基准少或 skip 更多 |

结果和日志保存在 `.pmaster/evidence/<功能>/<运行>/`。`scripts/audit-run` 另外查找从测试中删除的断言、`expect(1).toBe(1)` 这类空检查,以及被修改的受保护路径。CI 在每个 pull request 上再次运行两者。

verify 失败期间,Stop hook 最多 `maxIterations` 次阻止代理停止。同一失败重复 `maxSameFailure` 次时,代理停止并把尝试记录到 `progress.md`。

## 代理与评审

自我纠正：`scripts/verify` 把每次失败记录到主检出目录的 `.pmaster/mistakes.jsonl`，每个任务和失败签名一行（red 阶段、detached HEAD 和 CI 中不记录；INCONCLUSIVE 和 flaky 不算错误，但 STOP 会记录）。当同一签名在 `selfCorrect.threshold` 个不同任务中失败，或有人提出要一直遵守的规则时，`pmx-correct` 技能（pmx-run 第 6 节，在功能提交和 judge 之后）会把它变成一个检查或一行指引。新检查用 `scripts/prove-check` 证明（在基准上通过、仅复现时通过、两者合并时失败）。受保护路径的改动保留为补丁，由人用 `! git apply` 应用；代理试图应用时 guard 会阻止。改动作为单独的 `chore(correct)` 提交合入，并由 judge 再次检查。

## 配置

参见 [configuration.md](configuration.md)。
