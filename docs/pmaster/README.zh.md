# pmaster 使用方法
<!-- updated: 2026-12-30 -->

语言：[English](README.md) | [한국어](README.ko.md) | 中文

想做什么，就看该说什么或输入什么。话在项目文件夹中打开的 Claude Code 里说；以 `scripts/` 开头的命令在终端里运行。

## 开发与修改

| 想做的事 | 说什么或输入什么 |
|---|---|
| 新增或修改功能、修复 bug | 用平常的话说（“加一个退款按钮”）。AI 会先规划并请你批准 |
| 只要规划，先不写代码 | “只规划退款功能” |
| 继续停下的工作 | “接着做” |
| 查看进行中、接下来和已完成的任务 | `/pmx-status` |
| 不在时让 AI 完成任务 | `/pmx-auto <任务>`。先由人用 `scripts/pmx-config auto` 打开 |
| 确认工作是否完成 | `scripts/verify`。只有 VERIFIED 才算完成 |
| 在自己的电脑上启动应用 | 有服务端的项目用 `scripts/dev-up`，停止时用 `scripts/dev-up --down`。在使用 pmaster 之前就有自己方法的项目：见 `PLAN.md` 的 “Local run” |

## 提问与记录

文档分两种。服务做什么，写在服务自己的文档里：服务 Wiki（`docs/wiki/`）；有自己文档体系的项目则在那些文档里。怎么使用 pmaster，写在本文件夹（`docs/pmaster/`）里，每次更新 pmaster 时随之更新。

| 想做的事 | 说什么或输入什么 |
|---|---|
| 询问服务或 pmaster | 直接问，或 `/pmx-ask <问题>`。回答会注明文档和行号，以及出自两者中的哪一种 |
| 把文档（规划、政策、笔记）整理进服务 Wiki | 附上文档并说“整理进 Wiki”，或 `/pmx-wiki <文件或文本>`。会先给你看计划 |
| 为已有的服务创建最初的 Wiki 页面 | `/pmx-wiki start`。先看页面列表，再选择要写的 |
| 检查服务 Wiki：互相矛盾的内容、比代码旧的页面、没有页面的主题 | “检查一下 Wiki”，或 `/pmx-wiki check`。先看查到的问题，再选择要改的 |

后三项需要服务 Wiki。有自己文档体系的项目没有它。

## 设置与更新

| 想做的事 | 说什么或输入什么 |
|---|---|
| 决定 AI 可以做到哪一步（只显示命令、提交、开 PR、合并） | 在自己打开的终端里运行 `scripts/pmx-config ai` |
| 把项目放到 GitHub 并保护 `main` | 在自己打开的终端里运行 `scripts/pmx-config github` |
| 让其他模型也参与评审 | 在自己打开的终端里运行 `scripts/pmx-config cross-review` |
| 获取 pmaster 新版本 | `/pmx-update` 显示会改变什么。按它给出的命令，在自己打开的终端里应用 |
| 查出电脑上缺少的工具 | `scripts/doctor` |

## 延伸阅读

- [工作方式](how-it-works.zh.md)：流程、规划、hook、检查、评审和 Git 模式
- [设置](configuration.zh.md)：`workflow.config.json` 的所有项
- [文档与文件](documents.zh.md)：pmaster 创建的所有文件、谁写、何时删除
