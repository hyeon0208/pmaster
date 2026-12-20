# auto-criteria-first 결정 질문 (scripts/pmx-auto decide, 2026-12-20)

고른 것과 이유는 progress.md의 decision 줄에 있다. Q1은 b와 c 사이의 안(파일마다 처음 본 때 저장, 새 파일은 첫 머지 관문까지)을 골랐다.

```text
Task T-045 (scripts/lib/auto/main.mjs Runner.task, gate.mjs). The runner will run the merge gate's acceptance-criteria check right after the leader finishes, before the frozen checks, CI and review. The gate check before the merge stays.

Approved criteria = each acceptance.json as of the first branch commit that touched it. Today the runner stores them (task.acceptanceApproved) the first time the merge gate runs, so rewriting branch history later cannot move them.

Q1. When should they be stored now?
 a) only at the merge gate, as today. Risk: after the early check sends the leader back, the leader could rewrite the first commit and pass.
 b) when the early check finds a difference, otherwise at the merge gate as today. (leader's recommendation: never weaker than today; a leader whose frozen check or CI failed for another reason can still add a separate bug task's criteria file, as pmx-run allows)
 c) always at the first early check. Strictest; but after a failed frozen check or CI a criteria file added for a separate bug is refused and the task ends up held.

Q2. The git config comparison around a leader session will ignore only branch.<name>.remote = "origin" and branch.<name>.merge = "refs/heads/...". Other per-branch keys tools write (vscode-merge-base, gh-merge-base, rebase) still stop the run.
 a) only those two, as TASKS.md says (recommended) b) also harmless-looking others.

Q3. The same criteria problem 3 times holds the task, as every other step does. OK, or a different number?
```
