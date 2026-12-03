# 工作原理
<!-- updated: 2026-12-03 -->

语言: [English](how-it-works.md) | [한국어](how-it-works.ko.md) | 中文

> 随功能完成而补充。

## 流程

## 检查与 verify

## 代理与评审

自我纠正：`scripts/verify` 把每次失败记录到主检出目录的 `.pmaster/mistakes.jsonl`，每个任务和失败签名一行（red 阶段、detached HEAD 和 CI 中不记录；INCONCLUSIVE 和 flaky 不算错误，但 STOP 会记录）。当同一签名在 `selfCorrect.threshold` 个不同任务中失败，或有人提出要一直遵守的规则时，`pmx-correct` 技能（pmx-run 第 6 节，在功能提交和 judge 之后）会把它变成一个检查或一行指引。新检查用 `scripts/prove-check` 证明（在基准上通过、仅复现时通过、两者合并时失败）。受保护路径的改动保留为补丁，由人用 `! git apply` 应用；代理试图应用时 guard 会阻止。改动作为单独的 `chore(correct)` 提交合入，并由 judge 再次检查。

## 配置

参见 [configuration.md](configuration.md)。
