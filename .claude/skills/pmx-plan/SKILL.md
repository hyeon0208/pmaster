---
name: pmx-plan
description: Planning stage for pmx-run. Plans one feature in product/ before any code (interview, intent draft, plan review, grilling, restating, intent check, one-page approval, and implementation.md for a large change; a small feature skips interview, grilling and restating). Read by path from pmx-run; a person may run /pmx-plan.
disable-model-invocation: true
---

# pmx-plan

Owns `product/features/<slug>/`. Rules: `product/AGENTS.md`; policy: `product/PRODUCT.md`. Write in `docsLanguage` from `workflow.config.json` (field names in `acceptance.json`, the marker comments and the approval line stay English). Until the approval line in step 8 exists, the plan gate blocks writes outside `product/` and `.pmaster/`.

Before you start, read `docs/experts/planner.md` and, if it is there, `product/experts/planner.md` (the same expert for this service), and work from that viewpoint.

Fixed order: ① interview (only when the goal is unclear) → ② intent and acceptance draft → ③ plan review (`pmx-review`) → ④ grilling → ⑤ restate → ⑥ intent check → ⑦ one-page approval. A small feature: ② → ③ → ⑥ → ⑦. `<skill>` means: Read `.claude/skills/<skill>/SKILL.md` and follow it.

## Terms

Do not invent service terms and use them in questions. Describe a function in plain words and put a proposed term in parentheses ("flip a word card front to back to memorize it (word cards)"). Only terms the person confirms go into the intent's terms section, and only those are used from then on. The section is a table like the one in `product/GLOSSARY.md`: the term, its code name (English) and a plain meaning. When the glossary already has the term with another code name, or uses the code name for something else, ask the person before the approval which one to keep.

## Steps

A small feature (pmx-run 0, `작은 기능: <reason>` said): skip steps 1, 3 and 4, with no `인터뷰 생략:` line; step 5 is the one round of questions, asking only what you cannot answer, with the plan review's questions for the person in it. Keep the intent short but keep its two marked sections (write "없음" when empty): the plan gate checks them.

0. Read `product/PRODUCT.md`, `product/GLOSSARY.md` (when it is there) and the existing features. If the feature needs policy that is not there, propose the policy change first and stop until it is approved. Copy the policy the feature needs into the intent. When `PRODUCT.md` is approved and there is no `product/experts/` folder, or a policy change was just approved here, run `pmx-fit` once (not when `product/experts/README.md` says `Not used`, and not in a run without a person).
1. **Interview** (`pmx-interview`) when you cannot say who uses it, why, and what success is. Otherwise write one line the person can overturn: `인터뷰 생략: <reason>` (in `docsLanguage`).
2. **Intent draft**: write `intent.md` with the template below and the whole `acceptance.json` draft before the plan review: every item with its `verify` command, by step 6's rules, so the reviewers check the criteria the person will approve. Pick a short slug (`[a-z0-9-]`).
2a. **Plan review** (`pmx-review`, plan stage), also for a small feature: the reviewers see the draft separately. Fix in the plan what the plan answers; what needs the person's decision goes into the grilling questions (or, for a small feature, the one round of step 5). The person is not asked a separate review question.
3. **Grilling** (`pmx-grill`) on the draft, with the review findings that need the person. Questions go in rounds with your recommended answers.
4. **Restate** (`pmx-restate`), always (except a small feature), right before approval.
5. **Intent check**: go through the decision list below. For each area, look at it as that expert (backend, infra, design) and ask only the items the intent does not answer yet, in one round with recommendations. Small items get a default marked `(추정)` and go to "AI가 혼자 정한 것". Each hard-to-reverse decision gets options, the reason and the cost of changing it later, and the person confirms each one. Until then its line says `확인: 아직` (en `confirmed: not yet`, zh `确认：尚未`; in the plan without backticks): `/pmx-auto` leaves out the tasks of a feature with these words. Once confirmed, write the person and the date in their place (`확인: <person>, <date>`); autonomous work writes its own name and the date. Record the results in the intent's decisions section.
6. **acceptance.json**: finish the draft with what grilling and the intent check changed. 3 to 10 items for a feature, or 1 to 10 for a bug (`"kind": "bug"`, the reproduction first). Keep each `verify` narrow: this feature's own tests or files, not the whole suite and not repeated runs. verify runs every item of every feature on every run, and the checks already run the suites, so a wide item repeats them forever and fails on unrelated flaky tests. Each item: `id`, `description`, `steps`, and `verify` (a command whose exit code decides it). Every new item must fail before the fix: verify's red check runs each one at the commit that added it, so an item that already passes there ("the existing tests still pass") fails the run; the checks already cover that. Criteria only: no `passes` or other result fields. Format: `product/README.md`.
7. **One-page approval**: fill the summary at the top of `intent.md` (what and who, success criteria, the confirmed terms, decision table, AI assumptions, ⚠ decisions, and the plan review's leader decisions from `cross-review.md`) and show it with `acceptance.json`. List the criteria added or changed after the plan review apart, each changed `verify` command first (it is a shell command no reviewer saw). Change them until the person approves. Intent and criteria are one approval point (pmx-run 0).
8. Run `scripts/pmx-task note --feature <slug> "approved: intent and acceptance (<n> items) by <person>"`. Do it only after the person's explicit approval in this conversation. Leave `product/GLOSSARY.md` as it is here: pmx-run copies the confirmed terms into it on the task's own branch.
9. **Large change**: if any of these holds, write `implementation.md` after approval: backend and frontend change together; a table or API is new or changes; the work can be split into pieces (9a). Contents: a mermaid structure diagram, tables and APIs, the work order, and the pieces with the criteria each one takes. It is the agreement the pieces share. Get it approved, together with the split when there is one, and append `- <date> approved: implementation plan by <person>`.
9a. **Split**, when a large change has two or more pieces that do not overlap. In autonomous work the leader does not split: its task stays one branch.
   - A piece is one task and one pull request, and it can be merged alone without breaking `git.mergeInto`. What cannot be cut that way stays one piece.
   - Add the pieces with `scripts/pmx-task add` and set the big work's `depends` to them (`scripts/pmx-task set`), each with `-> depends:`, `-> files:` and a feature of its own, `-> feature: <slug>-<piece>`. In `files` write the exact files, tests and documents too, and a folder only when you cannot know them yet: two pieces that name the same folder never run at the same time. Then show the split and ask as pmx-run "Split work and open sessions" 2 says, in one question with `implementation.md`.
   - After the answer, make `product/features/<slug>-<piece>/` for each piece: a short `intent.md` (what this piece does, what it agreed with the other pieces, copied from `implementation.md`, the whole terms table, and the two marked sections; in every piece but the first of the merge order, the line `Glossary: <first piece's task id>` under the table, because only the first one copies the terms); `acceptance.json` with its share of the approved items, each item in one piece and not reworded; and the approval line of step 8 for that piece (`scripts/pmx-task note --feature <slug>-<piece>`). A piece with fewer than 3 items joins another one, or gets more items that the person approves too.
   - The big work's folder keeps `intent.md` and `implementation.md` but no `acceptance.json`: on the base it would fail until every piece is merged. The folder lands with the first piece of the merge order.
10. Do not write tests or code here. Inside pmx-run, return to it: it commits the failing tests next. Planning only: stop and report the files.

## Decision list

| Area | Items |
|---|---|
| Data (backend) | where data is stored, tables, cache |
| Platform (infra) | hosting, auth, outside services |
| Cost and privacy | running cost, personal data kept |
| Operations | log levels, personal data never logged, alerts, metrics, admin rights |
| Screens (design) | states (empty, error, loading), who sees what |

## intent.md template

Headings in `docsLanguage`; keep the two marker comments exactly (the plan gate looks for them, in any language). "없음" is a valid list.

```markdown
# <feature> intent

## 한 장 요약
- 무엇·누구:
- 성공 기준:
- 결정표: | 항목 | 결정 | 근거 |
- AI가 혼자 정한 것: (아래 절 요약)
- ⚠ 되돌리기 어려운 결정: (아래 절 요약)

## 무엇
## 왜
## 범위 밖
## 용어
| 용어 | 코드 이름 | 쉬운 설명 |
|---|---|---|

## 결정

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- <item> (추정): <default and why>

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- <decision>: 선택지 <a / b>, 고른 것 <a>, 이유 <…>, 바꿀 때 비용 <…>, 확인: 아직
```
