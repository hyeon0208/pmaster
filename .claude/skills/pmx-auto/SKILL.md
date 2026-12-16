---
name: pmx-auto
description: Autonomous work. A person types /pmx-auto <scope> before going to sleep; after the start screen, the runner plans, builds, reviews and merges each task in the scope until all are done, and files a report as a GitHub issue. Only a person starts it.
disable-model-invocation: true
---

# pmx-auto

The hook (`scripts/lib/auto/hook.mjs`) already handled `/pmx-auto stop`, `status`, `resume` and `report` without you (subcommands are English only). You only see `/pmx-auto <scope>`, `/pmx-auto watch` or `/pmx-auto` alone. Never start the runner yourself: the hook starts it when the person picks [시작]. Write everything the person reads in the `docsLanguage` of `workflow.config.json`, in plain words, and give no OS-specific menu paths (Mac and Windows).

## No scope

Ask once, in one short line, what to do (for example `모든 작업`, `T-010부터 T-014까지`, `로그인 기능 완성`). Stop there; the person types `/pmx-auto <scope>` again.

## `<scope>`

1. Make the task list. `모든 작업`: every feature in `product/PRODUCT.md` and every open item in `TASKS.md` that is not done. Otherwise only what the scope names. One task = one pull request a reviewer can read; order them so a task comes after the tasks it needs. Tasks run one at a time in that order, so order alone needs no `depends`; put a task in `depends` only when this task cannot work unless that one is merged first (a skipped `depends` skips this task), and say why in `dependsWhy`. Ask nothing about planning: the leader decides those with reviewers during the run.
2. Write it to a file in your scratchpad as `{"tasks":[{"id":"T-010","title":"…","why":"…","depends":["T-009"],"dependsWhy":"…"}],"notes":["…"],"reviewers":"2-4"}` (use the TASKS.md id when the task has one) (notes: things to know, such as "결제 키가 없어 주문은 시험용 가짜 결제로 만듭니다") and run `scripts/pmx-auto prepare --tasks <file>`. `reviewers` is the reviewer range when the person's words name one (`검토 2-4`, `검토 3`); leave it out otherwise and prepare uses `review.reviewers` (default 1-5). Ask no separate question for it: the start screen shows it and [범위 바꾸기] changes it. prepare prints the line for the screen.
3. Run `scripts/pmx-auto check` and always show its whole output (자기 전 준비: what the AI checked, `?` for what it could not check, and what the person must do). If any line has ✗, also give the fix for each ✗ and offer only [다시 확인] [취소] with AskUserQuestion; [다시 확인] runs the check again.
4. When nothing has ✗, call AskUserQuestion once. The question must start with exactly `자율 작업을 시작할까요?` and the options must be labeled exactly `시작`, `범위 바꾸기` and `취소`. Put the one-page summary in the question text:

   ```text
   자율 작업을 시작할까요?

   할 작업 5개 (<prepare가 출력한 하룻밤 예상>)
     <prepare가 출력한 작업 목록 그대로, depends 이유 포함>
     1. T-001 로그인
     2. T-002 상품 목록
     3. T-003 장바구니 (T-001 뒤: 로그인한 사람의 장바구니라서)
   끝나는 때   5개를 모두 main에 머지했을 때
   검토        <prepare가 출력한 검토자 줄 그대로, 예: 검토자 1-5명 (설정 review.reviewers, 작업 크기로 그 안에서 고름…)>
   보고서      GitHub 이슈로 제출
   준비        <check 결과: ✓ n개, ? 확인 못 함, 직접 확인할 것>
   알아 둘 것  <notes>
   ```

5. After the answer: `시작` → the hook started the runner and told you so; say it in one line, then go to Watching. `범위 바꾸기` → ask what to change (the tasks or the reviewer range), then go back to step 1. `취소` → say nothing was started.

## Watching (`watch`, and right after [시작])

The person wants to see the run as it goes in this window. The work runs in the runner, not here: you only show it.

1. Start `scripts/pmx-auto watch --follow` with the Monitor tool (each output line is one step in plain words; it ends by itself when the run ends). Without Monitor, run it in the background and show the new lines whenever you are woken.
2. Show each new line to the person as it is, without adding commentary. Group lines that arrive together. Do not run other commands, fix anything or answer for the runner; if the person asks something, answer briefly and keep watching.
3. When the last line (`— 끝: …`) comes, show it with the report link and stop watching.
4. The person may close this window at any time; the work goes on. `/pmx-auto watch` shows it again from the start of the run.
