---
name: pmx-correct
description: Turn repeated mistakes and rules a person stated into a check or a guidance line, so the agent does not make them again. Runs from pmx-run section 6, or when a person corrects the agent and the correction should stay ("이거 규칙으로", "다음부터 하지 마", "또 같은 실수"). Reads scripts/mistakes due, proves new checks with scripts/prove-check, and asks protected changes as a patch with a plain summary and [적용] [자세히 보기] [거절].
disable-model-invocation: true
---

# pmx-correct

`scripts/verify` records each failure in the main checkout's `.pmaster/mistakes.jsonl` (one line per task and failure signature). A person's correction is recorded with `scripts/mistakes add --source user`. This skill acts on what is due and never loosens anything to get there.

## 1. What is due

- `scripts/mistakes due --root <root> --json`. Agent failures are due when the same signature failed in `selfCorrect.threshold` distinct tasks of the root (default 2); user rules (scope `rule`) at once (`userThreshold`, default 1).
- Nothing due: add `- <date> self-correct: nothing due` to progress.md, commit only that file (`chore: <feature> progress`; with `git.autoCommit` false leave it for land's commands), and stop.
- A line with an empty `cause`: fill it first, `scripts/mistakes note <id> --cause "<one line: why it happened>"`.

## 2. Already enforced, or not

- (b) **Already enforced**: the check that failed names the cause itself (a lint rule, a type error, an architecture rule, a contract test, `reference-versions`). Add one line where the agent reads before working (the root's `AGENTS.md`, create it if missing, or the reference `[CONTEXT]_guidelines.md`) so it is known earlier, then `scripts/mistakes resolve <ids> --status already-enforced --by "<check>"`.
- (a) **Only the symptom was caught** (a failing test somewhere downstream, a broken context load), or a user rule: go to 3.

## 3. Pick the means

In this order, take the first that fits: remove it by structure → lint or type rule → test (an architecture test for structure rules) → script → skill text → document line.

Propose only (`--status proposed`, patch left in the folder, no apply) when it needs a new library, or changes pmaster's shared rules or reference code; then also write `.pmaster/corrections/<id>/upstream.md` with the suggestion for pmaster. Write `upstream.md` too when an applied check would fit every pmaster project (the same rule file exists in the template), and mention it in the report.

## 4. Build and prove

1. Base commit: the merge-base with the base branch (`git merge-base <git.mergeInto> HEAD`: `main`, or `dev` in team mode).
2. In a scratch worktree outside the repository at that commit (`git worktree add --detach <scratch>/wt <base>`), write the check. `git diff` it to `.pmaster/corrections/<id>/check.patch`. Reset, then write a small input that makes the mistake again and `git diff` it to `repro.patch`.
3. `scripts/prove-check --root <root> --check .pmaster/corrections/<id>/check.patch --repro .pmaster/corrections/<id>/repro.patch --run "<the verify check command the rule lives in, e.g. ./gradlew test>"`.
   - PROVEN: go to 5.
   - "propose only" (the base already fails with the check): do not apply. `resolve --status proposed --proposal .pmaster/corrections/<id>` and report it.
   - The repro breaks the run without the check: rewrite the repro and prove again. The check misses the repro: fix the check.
4. Remove the scratch worktree.

## 5. Apply (pmx-run section 6, after the feature commit)

- Unprotected files (a document line, `AGENTS.md`, code outside protected paths): apply directly when `selfCorrect.autoApply` is true; otherwise propose only.
- Protected files (`scripts/`, lint and Konsist rules, `.claude/`, `workflow.*.json`): ask with the approval window below (copy the patch to `.pmaster/patches/<id>.patch`), or a person applies `! git apply .pmaster/corrections/<id>/check.patch`. Wait only at a person step that already exists:
  - `git.autoCommit` false: ask together with the commands `scripts/land` prints. Order: the person applies the patch, the judge runs again, you run `scripts/land` again, and its commands include the correction as its own `chore(correct): <rule>` commit after the feature commit.
  - `git.autoCommit` true: do not wait. Land the feature, leave the patch `proposed`, and put the apply command in the report. If the person applies it before merging, add the correction commit to the same branch and run `scripts/land` again (same pull request).
- After it is applied: add a row to the root `AGENTS.md` Enforced Rules (rule | means | location), commit only those files as `chore(correct): <rule>` (with `git.autoCommit` false, give that commit to the person as a command instead), then `scripts/mistakes resolve <ids> --status resolved --by "<check>" --proposal .pmaster/corrections/<id>`.
- A correction commit is judged again (pmx-run section 6).

## Approval window (protected-approve)

Any protected-path change outside autonomous work (here, or anywhere a protected patch is needed) is asked this way instead of handing the person a patch to paste. Not in autonomous work (`PMX_AUTO_RUN`) and not in a headless session: the hook does not record those answers.

1. Write the patch as `git diff` output to `.pmaster/patches/<name>.patch` (`[\w.-]` in the name; text only: no binary files, links, mode changes, renames or copies, nothing under `.pmaster/state` or `.git`). Check it with `git apply --check` and get its hash with `shasum -a 256 <file>`.
2. Call AskUserQuestion with exactly one single-select question whose text starts with `안전장치 변경` and exactly three options labeled `적용`, `자세히 보기`, `거절` with the descriptions `이 패치를 이 세션에서 한 번 적용`, `패치 원문 보기`, `적용하지 않음`. Put every file the patch writes in one window, each as its whole path. The header, the labels and the words `하는 일`, `약해지나` and `승인 방식` stay in Korean whatever the `docsLanguage` (the hook looks for them); write the rest in `docsLanguage`:

   ```text
   안전장치 변경 2곳 — .pmaster/patches/<name>.patch (sha256 <first 16 hex>)

   1. scripts/lib/verify/main.mjs
      하는 일   같은 실패 횟수를 실수 기록에서 셈
      약해지나  아니요. 3번 실패하면 멈추는 것은 그대로
   2. .claude/skills/pmx-review/SKILL.md
      하는 일   검토자 수를 1~5명으로
      약해지나  예 ← 작은 변경은 검토자가 1명으로 줄어듦
   ```

   - Each file gets one or two plain lines for 하는 일 and 약해지나. A check skipped, a criterion lowered, something that was blocked now open, or a test or criterion removed is `예` with the reason, marked so it stands out.
   - A patch that changes how approval works (`scripts/lib/approve.mjs`, `scripts/lib/approve-apply.mjs`, `scripts/lib/guard.mjs`, `scripts/lib/auto/hook.mjs`, `.claude/settings*.json`) says so in plain words with `승인 방식`.
3. The hook answers in your context:
   - [적용]: it copied the patch to `.pmaster/state/approved/<sha256>.patch` and gives one command, `git apply .pmaster/state/approved/<sha256>.patch`. Run exactly that, from the project's top folder, alone (no options, `timeout` or other wrappers, no second command). The guard puts it to the person in Claude Code's own permission prompt (they confirm once more there; blocked in bypassPermissions mode), once in this session; the hook adds the `protected patch: approved` line to progress.md itself.
   - [자세히 보기]: the hook shows the person the patch it read; also show it verbatim in a code block, then ask the same question again. A later [적용] for that path in this session is recorded only for the patch shown.
   - [거절]: nothing is applied. Ask why or find another way.
   - Not recorded (a reason follows): do not apply. Fix what it names and ask again, or give the person `! git apply <patch>`.

## Never

- Delete or loosen an existing check, change an acceptance criterion, or change config to make a mistake disappear.
- Edit protected paths in the working tree or `git apply` a protected patch yourself (the guard blocks it). The one exception is the command the [적용] answer gives you, once.
- Act on a STOP: when verify printed `STOP same-failure limit`, stop and ask a person (pmx-run section 3).
