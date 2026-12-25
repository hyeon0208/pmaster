# wiki-ingest 결정할 질문 (T-140)

사람이 문서를 주면 위키로 정리하는 스킬 `pmx-wiki`를 만든다. 기획은 `product/features/wiki-ingest/intent.md`, 큰 그림은 `product/features/service-wiki/intent.md`. 관련 코드: `scripts/lib/install/{install,adopt,update}.mjs`, `.gitignore`, `AGENTS.md`, `docs/wiki/README.md`, `.claude/skills/pmx-run/SKILL.md`, `scripts/lib/status.mjs`(`notReReviewed`), `scripts/lib/plan-gate.mjs`.

## Q1. "위키에 정리해줘"라는 평소 말이 스킬에 닿는 방법
모델이 스스로 부르는 스킬은 `pmx-run`, `pmx-start`, `pmx-adopt`뿐이다(테스트가 지킴).
- a (추천): 스킬은 꺼 둔 채로 두고 `AGENTS.md`에 "문서를 위키에 넣어 달라고 하면 이 스킬을 읽고 따른다"는 한 줄을 둔다. `pmx-ask`와 같은 방법이고, 모든 세션에 늘 있다.
- b: 이 스킬도 모델이 스스로 부르게 켠다.
- c: 세션 시작 안내에 한 줄을 더한다.

## Q2. `docs/raw/`를 git에서 빼는 규칙의 자리
- a (추천): `.gitignore`의 pmaster 블록에 `/docs/raw/`를 넣는다. 새 프로젝트, 연결, 업데이트에 모두 전달된다. 자기 문서 체계를 쓰는 연결한 프로젝트(위키가 없음)에는 넣지 않는다. 스킬은 원본을 두기 전에 `git check-ignore`로 확인하고, 무시되지 않으면 두지 않는다.
- b: 스킬이 `docs/raw/.gitignore`(`*`)를 만든다. 설치 코드를 고치지 않지만, 사람이 먼저 폴더에 파일을 넣으면 막지 못한다.
- 걱정: 이미 `docs/raw/`를 쓰던 프로젝트는 업데이트 뒤 그 폴더의 새 파일이 조용히 커밋에서 빠진다.

## Q3. 승인 뒤에 쓰고 반영하는 길
작업 줄이 `In Progress`이고 기능이 있으면, 계획 승인 장치가 `intent.md`와 승인 줄을 요구하고 `docs/`에 쓰는 것을 막는다. `scripts/land --ci`는 끝난 작업의 기능 폴더에서 `re-review: CLEAR`를 찾는다.
- a (추천): 새 브랜치에서 쓴다. `TASKS.md`의 줄은 페이지를 다 쓴 뒤 바로 `Completed`에 적고(`-> feature: wiki-<주제>`), 그 폴더에는 승인과 검토를 적은 `progress.md`만 둔다. 완료 기준과 테스트는 만들지 않는다. 검토와 반영은 `pmx-run`의 4~7절 그대로.
- b: 문서 하나를 넣을 때마다 기획서와 완료 기준을 만들고 승인받는다.
- c: 지금 브랜치에 바로 쓰고 커밋은 사람에게 맡긴다.

## Q4. 옮긴 것이 원본과 같은지 확인하는 방법
- a (추천): 쓴 쪽이 아닌 검토자(하위 에이전트) 한 명이 원본과 페이지를 대조해 빠진 것, 더한 것, 뜻이 바뀐 것을 찾는다. 원본은 다른 회사 모델에 보내지 않는다.
- b: 쓴 AI가 스스로 다시 읽는다.

## Q5. 사람이 없는 실행(자율 작업, CI, `claude -p`)
- a (추천): 계획만 보여 주고 아무것도 쓰지 않는다.
- b: 자율 작업에서는 리더가 승인하고 쓴다.
