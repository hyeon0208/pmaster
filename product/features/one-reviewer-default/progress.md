# one-reviewer-default 진행 기록

T-114: 검토자 기본값을 1명으로, 위험한 작업만 2~3명으로.

- 2026-12-23 task: T-114
- 2026-12-23 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-23 읽은 문서: docs/topics/autonomous-work.md, docs/adr/0002, product/PRODUCT.md, TASKS.md T-114, pmx-run·pmx-plan·pmx-review·pmx-tdd 스킬
- 2026-12-23 size: small 아님 — 머지 판정이 쓰는 검토자 수를 바꾸므로 decide와 기획 리뷰를 함
- 2026-12-23 decision: 위험은 바뀐 경로와 이 변경이 progress.md에 더한 `risky:` 줄로 잼. 줄은 늘리기만 함 — 의견 셋이 `scripts/review`의 옵션은 머지 판정에 닿지 않는다고 함. AI가 내용을 보고 정하는 것은 회차마다 답이 달라질 수 있어 쓰지 않음 (by 자율 작업)
- 2026-12-23 decision: 초안 목록에 비밀 값 검사(check-secrets, gitleaks 설정, env-files, cross-review), `status.mjs`(land가 재검토 줄을 읽음), 뿌리 package.json(CI가 돌릴 것을 정함)을 더함. 설치·업데이트 코드는 사람이 말한 목록에 없어 넣지 않음 — 의견 셋 (by 자율 작업)
- 2026-12-23 decision: 실행기 폴더는 화면 글까지 통째로 위험한 작업으로 봄 — 의견 둘은 표시만 하는 파일을 빼자고 했지만, 사람이 "자율 작업 실행기"라고 말함 (by 자율 작업)
- 2026-12-23 decision: 위험한 작업은 2명, 크기가 큼이면 3명 — 처음 안(보통부터 3명)은 기획 검토가 재 보니 최근 위험한 머지 14개에서 늘 3명이 됨. 다시 물은 의견 셋이 모두 이 안을 고름 (by 자율 작업)
- 2026-12-23 decision: DB 변경은 줄 수와 상관없이 3명. 크기를 재는 목록에 Rails·Alembic 등의 마이그레이션 폴더와 `schema.prisma`를 더해 모두 큼으로 잼 — 잃은 데이터는 되돌릴 수 없음. 사람이 범위를 정한 작업에서도 이 파일들은 큼이 됨 (by 자율 작업)
- 2026-12-23 decision: 기획 리뷰는 작업의 `files:`로 재고 코드와 같은 크기 규칙을 씀 — 의견 하나는 기획은 늘 2명이라 했지만 규칙을 하나로 두고, 리더가 `--size`로 크기를 말함 (by 자율 작업)
- 2026-12-23 decision: 최종 점검은 합친 변경이 위험하면 3명, 아니면 1명 — 늘 3명은 사람이 정한 기본값과 다름 (by 자율 작업)
- 2026-12-23 decision: 수를 정하지 않은 것은 `default`라는 낱말로 남김. 값이 없으면 전처럼 멈춤 — 의견 셋 일치 (by 자율 작업)
- 2026-12-23 decision: 10줄 이하 규칙은 그대로 두되 위험한 작업으로 잡힌 변경은 넣지 않음 — 지금도 로그인·권한·결제 경로는 빠져 있고, 빠져 있던 낱말(jwt 등)과 `risky:` 줄만 더해짐. 검토가 늘기만 함 (by 자율 작업)
- 2026-12-23 decision: `pmx-run`의 추천 선택지를 고르면 숫자가 아니라 `default`로 적음 — 숫자로 적으면 위험한 작업도 1명이 됨 (by 자율 작업)
- 2026-12-23 decision: 보호 표에서 ⚠인 `scripts/` 파일은 위험한지 아닌지를 테스트가 모두 적어 둠 — 새 판정 코드가 모르는 사이에 1명으로 떨어지지 않게 (by 자율 작업)
- 2026-12-23 review: plan 1 reviewers, 10 findings (8 fixed)
- 2026-12-23 approved: intent and acceptance (8 items) by 자율 작업
- 2026-12-23 구현: `scripts/lib/review/`(기본값, 위험 규칙, `risky:` 줄, 기획의 `files:`), `scripts/lib/auto/`(시작 화면, 리더 지시, 회차 인원, 최종 점검). 설정 설명, 스킬 셋, 동작 문서, 변경 기록을 함께 바꾸고 `docs/adr/0022`가 0002를 대신함
- 2026-12-23 decision: `scripts/test/review.test.mjs`의 fresh-start 테스트에 `--reviewers 1-5`를 적음 — 옛 기본값에 기대어 2명이 나오던 테스트이고, 보는 것(백지에서 다시 자리와 결정 표)은 그대로 (by 자율 작업)
- 2026-12-23 decision: 위험한 작업에서 보안 관점의 자리는 TASKS.md T-116으로 남김 — 자리 배정은 이 작업의 범위 밖 (by 자율 작업)
- 2026-12-23 self-correct: nothing due
- 2026-12-23 확인 못 함: 실제 밤샘 실행에서 새 기본값(가짜 `gh`·`claude`로만 확인)
- 2026-12-23 확인 못 함: 전체 `scripts/verify`와 Linux에서의 실행(PR의 CI가 확인)
- 2026-12-23 확인 못 함: 시작 화면과 동작 문서의 영어·중국어 글은 원어민이 보지 않음
