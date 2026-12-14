---
name: pmx-plan
description: Planning stage for pmx-run. Plans one feature in product/ before any code (interview, intent draft, grilling, restating, intent check, one-page approval, and implementation.md for a large change; a small feature skips interview, grilling, restating and cross review). Read by path from pmx-run; a person may run /pmx-plan.
disable-model-invocation: true
---

# pmx-plan

Owns `product/features/<slug>/`. Rules: `product/AGENTS.md`; policy: `product/PRODUCT.md`. Write in `docsLanguage` from `workflow.config.json` (field names in `acceptance.json`, the marker comments and the approval line stay English). Until the approval line in step 8 exists, the plan gate blocks writes outside `product/`, `TASKS.md` and `.pmaster/`.

Fixed order: ① interview (only when the goal is unclear) → ② intent draft → ③ grilling → ④ restate → ⑤ intent check → ⑥ one-page approval. A small feature: ② → ⑤ → ⑥. `<skill>` means: Read `.claude/skills/<skill>/SKILL.md` and follow it.

## Terms

Do not invent service terms and use them in questions. Describe a function in plain words and put a proposed term in parentheses ("flip a word card front to back to memorize it (word cards)"). Only terms the person confirms go into the intent's terms section, and only those are used from then on.

## Steps

A small feature (pmx-run 0, `작은 기능: <reason>` said): skip steps 1, 3, 4 and 6a, with no `인터뷰 생략:` line; step 5 is the one round of questions, asking only what you cannot answer. Keep the intent short but keep its two marked sections (write "없음" when empty): the plan gate checks them.

0. Read `product/PRODUCT.md` and the existing features. If the feature needs policy that is not there, propose the policy change first and stop until it is approved. Copy the policy the feature needs into the intent.
1. **Interview** (`pmx-interview`) when you cannot say who uses it, why, and what success is. Otherwise write one line the person can overturn: `인터뷰 생략: <reason>` (in `docsLanguage`).
2. **Intent draft**: write `intent.md` with the template below. Pick a short slug (`[a-z0-9-]`).
3. **Grilling** (`pmx-grill`) on the draft. Questions go in rounds with your recommended answers.
4. **Restate** (`pmx-restate`), always (except a small feature), right before approval.
5. **Intent check**: go through the decision list below. For each area, look at it as that expert (backend, infra, design) and ask only the items the intent does not answer yet, in one round with recommendations. Small items get a default marked `(추정)` and go to "AI가 혼자 정한 것". Each hard-to-reverse decision gets options, the reason and the cost of changing it later, and the person confirms each one. Record the results in the intent's decisions section.
6. **acceptance.json** with 3 to 10 items for a feature, or 1 to 10 for a bug (`"kind": "bug"`, the reproduction first). Keep each `verify` narrow: this feature's own tests or files, not the whole suite and not repeated runs. verify runs every item of every feature on every run, and the checks already run the suites, so a wide item repeats them forever and fails on unrelated flaky tests. Each item: `id`, `description`, `steps`, and `verify` (a command whose exit code decides it). Every new item must fail before the fix: verify's red check runs each one at the commit that added it, so an item that already passes there ("the existing tests still pass") fails the run; the checks already cover that. Criteria only: no `passes` or other result fields. Format: `product/README.md`.
6a. **Cross review** (only if `crossReview.enabled`; skip a small change and say why in one line): run `scripts/cross-review plan <slug>`, check each point yourself (no majority vote), fill the leader decision table in `cross-review.md` with accepted or rejected and the reason, and show it with the summary; a reviewer left out is named, not retried.
7. **One-page approval**: fill the summary at the top of `intent.md` (what and who, success criteria, decision table, AI assumptions, ⚠ decisions) and show it with `acceptance.json`. Change them until the person approves. Intent and criteria are one approval point (pmx-run 0).
8. Append to `progress.md`: `- <date> approved: intent and acceptance (<n> items) by <person>`. Write it only after the person's explicit approval in this conversation.
9. **Large change**: if any of these holds, write `implementation.md` after approval: backend and frontend change together; a table or API is new or changes; the work can be split for parallel sessions. Contents: a mermaid structure diagram, tables and APIs, the work order, and which work can run in parallel. It is the agreement parallel sessions share. Get it approved and append `- <date> approved: implementation plan by <person>`.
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
## 결정

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- <item> (추정): <default and why>

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- <decision>: 선택지 <a / b>, 고른 것 <a>, 이유 <…>, 바꿀 때 비용 <…>, 확인 <person, date>
```
