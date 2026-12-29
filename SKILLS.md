# Skills

Pick the skill by the kind of work and the folder it changes. Write the choice on the task in `TASKS.md`. If none fits, follow the general rules; if the same procedure comes up twice, make it a skill with `pmx-correct`.

Only the entry skills are on (the model sees their descriptions). The others are off (`disable-model-invocation: true`): `pmx-run` reads them with `Read .claude/skills/<name>/SKILL.md`, and a person can start one with `/<name>`. Skills you add yourself go in the folder they are for (for example the design folder's `.claude/skills/`) and load when a session starts in that folder. Such a session runs none of the root hooks (guard, plan gate, docs guard, Stop hook), so change code from a session started at the root. `npm run check:skills` reports skills that do the same job.

| Owner folder | When | On | Skill |
|---|---|---|---|
| all | Make a new project from the pmaster clone (pmaster only) | on | `pmx-start` |
| all | Connect pmaster to an existing project (pmaster only) | on | `pmx-adopt` |
| all | Build a feature, plan only, fix a bug or refactor, end to end | on | `pmx-run` |
| all | Autonomous work overnight: a person types `/pmx-auto <scope>`, or says that work should go on as autonomous work; tasks are built, reviewed and merged until the scope is done | off | `pmx-auto` |
| all | See the tasks in progress, next and done and the stage of the task in progress: a person types `/pmx-status` (answered by the prompt hook, no model) | off | `pmx-status` |
| all | Ask about the service (how it works, why, what is planned) or how to use pmaster: a person types `/pmx-ask <question>` and gets an answer with the doc and line it comes from | off | `pmx-ask` |
| all | File a document a person gives into the service wiki: they say "위키에 정리해줘" or type `/pmx-wiki <file or text>`; the plan is shown and approved first. `/pmx-wiki start` makes the first pages of a service that is already there; `/pmx-wiki check` ("위키 점검해줘") shows what contradicts, is out of date or is missing | off | `pmx-wiki` |
| all | Bring a connected project to a newer pmaster release: a person types `/pmx-update` (preview, choices; the person applies in their own terminal) | off | `pmx-update` |
| `product/` | Plan a feature: intent and acceptance criteria approved by a person, no code | off | `pmx-plan` |
| `product/` | Planning: interview when the goal is unclear | off | `pmx-interview` |
| `product/` | Planning: question the intent draft in rounds | off | `pmx-grill` |
| `product/` | Planning: explain the plan back in plain words before approval | off | `pmx-restate` |
| `product/` | After the product policy is approved: fit the expert guides to this service | off | `pmx-fit` |
| all | Test-first inner loop under the acceptance items | off | `pmx-tdd` |
| all | Shape modules and interfaces, decide where tests go | off | `pmx-architecture` |
| all | Review a plan before approval and a change before the judge or CI: 1 to 5 reviewers with expert personas, Claude fills any seat an outside model cannot, one fresh-start view | off | `pmx-review` |
| all | Prove a feature works and collect evidence before saying done | off | `verify` |
| all | A mistake repeats, or a person states a rule to keep | off | `pmx-correct` |
| the design folder | Create or change a screen design, compare it with the built screen | off | `design-sync` |
| the server app, or the server code of a Next.js app | Change the API, domain or persistence | off | `be-feat` |
| the apps with screens | Change screens or frontend code | off | `fe-feat` |
| `infra/` | Change Terraform | off | `infra-check` |

## Sources

Skills taken from other projects, changed for pmaster. Copyright notices and license texts: `THIRD_PARTY_NOTICES.md`.

| Area | Source (pinned commit) | License | Why | Added | History | Skill |
|---|---|---|---|---|---|---|
| planning | https://github.com/addyosmani/agent-skills/tree/57d90c8b288b6d87787e6451f24af6e095ef4488/skills/interview-me | MIT | find what the person really wants before writing intent | 2026-12-10 | added | `pmx-interview` |
| planning | https://github.com/mattpocock/skills/tree/1fffdf0c54d934d4cde43044cdf7477ec5284dfd/skills/productivity/grilling | MIT | settle every decision of the intent draft in rounds | 2026-12-10 | added | `pmx-grill` |
| testing | https://github.com/mattpocock/skills/tree/1fffdf0c54d934d4cde43044cdf7477ec5284dfd/skills/engineering/tdd | MIT | inner red-green loop under the acceptance items | 2026-12-10 | added | `pmx-tdd` |
| review | https://github.com/mattpocock/skills/tree/1fffdf0c54d934d4cde43044cdf7477ec5284dfd/skills/engineering/code-review | MIT | one review for plans and code, 1 to 5 reviewers with personas and a fresh-start view (review-unify) | 2026-12-10 | added; changed 2026-12-15 | `pmx-review` |
| design | https://github.com/mattpocock/skills/tree/1fffdf0c54d934d4cde43044cdf7477ec5284dfd/skills/engineering/codebase-design | MIT | shared ideas for module shape and test seams | 2026-12-10 | added | `pmx-architecture` |

`pmx-restate` is written for pmaster (the in-your-own-words approach of pstack, no text copied). The expert guides in `docs/experts/` are short summaries of the roles and viewpoints of [garrytan/gstack](https://github.com/garrytan/gstack) (MIT).
