---
name: pmx-auto
description: Autonomous work. A person types /pmx-auto <scope> before going to sleep; after the start screen, the runner plans, builds, reviews and merges each task in the scope until all are done, and files a report as a GitHub issue. Only a person starts it.
disable-model-invocation: true
---

# pmx-auto

The hook (`scripts/lib/auto/hook.mjs`) already handled `/pmx-auto stop`, `status` and `report` without you (subcommands are English only). You only see `/pmx-auto <scope>`, `/pmx-auto watch`, `/pmx-auto resume` or `/pmx-auto` alone. For `resume` the hook has already started the runner: it is no new scope, say in one line that the work goes on and go to Watching. Never start the runner yourself: the hook starts it when the person picks the start answer. Write everything the person reads in the `docsLanguage` of `workflow.config.json`, in plain words, and give no OS-specific menu paths (Mac and Windows).

## No scope

Ask once, in one short line, what to do (for example all tasks, T-010 to T-014, or finish the login feature). Stop there; the person types `/pmx-auto <scope>` again.

## `<scope>`

1. Make the task list. All tasks: every feature in `product/PRODUCT.md` and every open item in `TASKS.md` that is not done. Otherwise only what the scope names. One task = one pull request a reviewer can read; order them so a task comes after the tasks it needs. Tasks run one at a time in that order, so order alone needs no `depends`; put a task in `depends` only when this task cannot work unless that one is merged first (a skipped `depends` skips this task), and say why in `dependsWhy`. Ask nothing about planning: the leader decides those with reviewers during the run.
2. Write it to a file in your scratchpad as `{"tasks":[{"id":"T-010","title":"…","why":"…","depends":["T-009"],"dependsWhy":"…"}],"notes":["…"],"reviewers":"2-4"}` (use the TASKS.md id when the task has one) (notes: things to know, such as "there is no payment key, so orders use a fake payment for testing"; in `docsLanguage`, like the titles and reasons; the start screen shows the reason of each task too, so write it in one sentence) and run `scripts/pmx-auto prepare --tasks <file>`. `reviewers` is the reviewer range when the person's words name one (reviewers 2-4, reviewers 3); leave it out otherwise and prepare uses `review.reviewers`, or when that is not set the default: 1 reviewer, 2 or 3 for risky work (pmx-review 0). Never write the default as a number: a number also holds for risky work. Ask no separate question for it: the start screen shows it and the second option changes it. When the person chose Codex for this project's reviews (`scripts/review subscription`), the start screen has a line for it; add `"subscription":false` when the person wants this run without Codex. The file cannot turn it on. prepare prints the whole start screen in `docsLanguage`.
3. Run `scripts/pmx-auto check` and always show its whole output (readiness: what the AI checked, `?` for what it could not check, and what the person must do). If any line has ✗, also give the fix for each ✗ and offer only check again and cancel (in `docsLanguage`) with AskUserQuestion; check again runs the check again.
4. When nothing has ✗, call AskUserQuestion once with what prepare printed: the question text exactly as printed, starting with its first line, and the three option labels exactly as printed. Do not translate or reword them: the hook compares every line with what the last prepare printed, starts the run only when they match, and tells you which line did not. Add only the result of check, on the readiness line itself and in one line (✓ count, `?` not checked, what the person must do). Ask no other question in the same call, and put no task or reviewer count in the option descriptions.
5. After the answer: start → the hook started the runner and told you so; say it in one line, then go to Watching. If the hook says the work has not started, tell the person so and do what it says. Change the scope → ask what to change (the tasks, the reviewer range or Codex), then go back to step 1. Cancel → say nothing was started.

## Watching (`watch`, right after the start or `resume`, and when the hook says a run is going)

The person wants to see the run as it goes in this window. The work runs in the runner, not here: you only show it.

1. Start two commands: `scripts/pmx-auto watch --follow` with the Monitor tool, longest timeout (each output line is one step in plain words), and `scripts/pmx-auto watch --wait` as a background command without a time limit of its own. `--wait` prints nothing until the run ends, then the summary: it is what wakes you at the end. When the Monitor expires, start it again and show only the lines you have not shown. Without Monitor, run `--follow` in the background too and show the new lines whenever you are woken.
2. Show each new line to the person as it is, without adding commentary. Group lines that arrive together. Do not run other commands, fix anything or answer for the runner; if the person asks something, answer briefly and keep watching.
3. When the last line (it starts with `—`) or the summary of `--wait` comes, always answer in this window: the summary and the report link as they are, and what the person has to do next if the run stopped, was cut off or could not start. The person may be waiting for it. Then stop watching.
4. The person may close this window at any time; the work goes on. `/pmx-auto watch` shows it again from the start of the run.
