# pmaster
<!-- updated: 2026-12-04 -->

语言: [English](README.md) | [한국어](README.ko.md) | 中文

> 状态: 建设中。各部分将随功能完成而补充。

## 简介

## 快速开始

在另一个文件夹创建新项目:`scripts/pmx-init`(终端向导)或在 Claude Code 中使用 `/pmx-start`(以对话方式问同样的问题)。`scripts/pmx-init --answers <文件> --out <文件夹>` 对相同答案生成相同项目。项目只包含所选技术栈及其技能(`SKILLS.md`)和检查,并完成首次提交和 git hook;在该文件夹运行 `npm ci` 和 `scripts/verify`。

连接已有项目:`scripts/pmx-init --adopt <仓库>` 或 `/pmx-adopt`。默认只预览;加 `--yes` 时在 `chore/pmx-adopt` 分支写入 pmaster 的检查、hook 和技能,不改动项目代码(只在 `AGENTS.md`、`CLAUDE.md`、`.gitignore` 末尾追加行)。项目自己的测试命令写入 `workflow.config.json` 的 `checks`。

## 所需工具

运行 `scripts/doctor` 进行检查。

## 目录结构

## 工作原理

参见 [docs/how-it-works.zh.md](docs/how-it-works.zh.md)。

## 局限

- 代理端的 guard（PreToolUse hook）只按文本读取命令。由代码直接写入的操作（如 `node -e`、`python -c` 或脚本文件）可以绕过它。真正起强制作用的是 git hook、CODEOWNERS、分支保护和 CI。没有 GitHub 的仓库（无远程、无分支保护）只有 guard、git hook 和本地 `scripts/verify` 生效。
- `.pmaster/state/`（重复计数）不在 git 中，只有 guard 保护它。
- 没有 hook 检查在 `TASKS.md` 中把任务移到 Completed。pmx-run 只在 VERIFIED 之后移动，CI 会再次运行 verify。`mainAutoCommit: false` 时，在人批准合入之前的这段没有检查。
- 设计与实现的截图由代理比较，不做像素比较。
- 删除测试或修改已批准的 acceptance 条目后，即使有人同意，verify 仍会失败。由人在该检查失败的情况下合并，目前没有豁免机制。
- hook 注册在根目录的 `.claude/settings.json` 中。从子目录（例如 `examples/example-domain`）启动的会话能找到技能和 judge 代理，但不会运行 hook，guard 和 Stop hook 都不生效。请在仓库根目录启动会话并传入 `--root <目录>`。
- 代理定义（如 `judge.md`）在会话启动时读取，修改从下一个会话起生效。
- 技能和代理文件是 Markdown，verify 不检查其内容，由人审阅。
- 自我纠正按 verify 的失败签名归类错误。含有标识符名称的 lint 和类型错误，每个名称的签名都不同，所以只是名称不同的重复不会被算作同一个错误。
- 错误记录（`.pmaster/mistakes.jsonl`）不在 git 中，也不受保护。判断是否已被强制以及选择手段由代理决定。`scripts/prove-check` 只证明新检查能抓住复现且在基准上通过；检查是否针对原因，由审阅 `chore(correct)` 提交的人判断。

## 许可证

MIT。参见 [LICENSE](LICENSE)。
