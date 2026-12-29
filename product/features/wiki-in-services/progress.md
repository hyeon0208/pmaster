# wiki-in-services 진행 기록

T-141: 서비스 위키와 pmaster 사용법을 새 서비스와 연결한 프로젝트에 넣기.

- 2026-12-29 task: T-141
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 decision: 사용법은 고른 문서 언어 하나만, 언어 표시 없는 이름으로 `docs/pmaster/`에 넣음 — 스크립트와 스킬이 언제나 같은 경로를 가리킴 (by 자율 작업)
- 2026-12-29 decision: 사람이 고친 예전 사용법은 그 자리에 남기고 새 자리를 알림 — 고친 내용을 잃지 않게 (by 자율 작업)
- 2026-12-29 decision: 이미 있는 서비스의 첫 페이지는 `pmx-wiki`의 시작 방식(`/pmx-wiki start`)으로 만듦 — 전에 연결한 프로젝트도 쓸 수 있음 (by 자율 작업)
- 2026-12-29 decision: 목록은 서비스 전체를 보여 주고 사람이 고른 것만 씀, 처음에는 다섯 안팎을 권함 — 수십 장을 한꺼번에 주면 읽지 않고 승인하게 됨 (by 자율 작업)
- 2026-12-29 decision: 새 서비스는 제품 정책을 승인할 때 `overview.md`, 기획만 하는 작업은 승인 뒤 "예정"으로 페이지를 씀 — 승인된 "첫 기획 때부터"의 뜻 (by 자율 작업)
- 2026-12-29 decision: `docs/topics/README.md`는 이번에 빼지 않음 — 업데이트가 옛 기록에서 이 파일로 자기 문서를 쓰는지 판단함 (by 자율 작업)
- 2026-12-29 decision: 서비스의 위키 목차에 사용법을 적지 않음 — 두 위키를 나눈다는 승인과 같음 (by 자율 작업)
- 2026-12-29 review: plan 2 reviewers, 16 findings (12 fixed)
- 2026-12-29 approved: intent and acceptance (6 items) by 자율 작업
- 2026-12-29 note: T-150은 끝나 있어 `install.mjs`와 `pmx-start`에서 겹치지 않음
- 2026-12-29 decision: `docs/pmaster`나 그 안의 사용법 파일이 링크이거나 폴더가 아니면 업데이트를 거절함 — 링크를 따라 업데이트 브랜치 밖의 파일을 쓰게 됨 (by 자율 작업)
- 2026-12-29 decision: 기록을 남기지 않던 v1.0.0으로 연결한 프로젝트에서는 pmaster의 것과 글자까지 같은 예전 설정 문서만 지움 — 다른 것은 프로젝트의 것일 수 있음 (by 자율 작업)
- 2026-12-29 note: 새 용어 `usage docs`(pmaster 사용법: pmaster를 쓰는 법을 적은 문서, `docs/pmaster/`)는 `product/GLOSSARY.md`에 넣지 않음. 사람이 확인하면 넣음
- 2026-12-29 note: `docs/topics/README.md`를 새 프로젝트에서 빼는 일은 `TASKS.md`의 T-240으로 남김
- 2026-12-29 확인 못 함: 실제 대화에서 서비스 질문과 pmaster 사용법 질문의 답이 맞는 곳에서 나오는지(받은 지침의 글만 확인함)
- 2026-12-29 확인 못 함: 실제 서비스에서 `/pmx-wiki start`가 만든 목록과 페이지가 맞고 쉬운지, 승인 전에 쓰지 않는지(받은 지침의 글만 확인함)
- 2026-12-29 확인 못 함: 설정 문서와 새 사용법 문서의 중국어, 영어 글을 그 언어를 쓰는 사람이 읽어 보지 않음
- 2026-12-29 iteration: 사용법 옮기기, 연결과 업데이트, 묻기와 첫 페이지 지침을 만듦 → 실패 → 완료 기준 6개, 관련 테스트 파일 60개, `check:docs`, `check:config` 통과 (human interventions: 0, none)
- 2026-12-29 self-correct: nothing due
- 2026-12-29 decision: 자기 문서를 쓰는 프로젝트는 위키를 적지 않은 `pmx-ask`를 받음 — 없는 위키를 먼저 찾게 하지 않으려고 (by 자율 작업)
- 2026-12-29 decision: 연결할 때 `docs/pmaster/`에 프로젝트의 파일이 하나라도 있으면(숨은 파일은 빼고) 거절함. 업데이트는 그대로 두고 미리보기에서 알림 — 이 폴더는 pmaster의 것이라 섞이면 안 됨 (by 자율 작업)
- 2026-12-29 decision: 연결한 프로젝트에서는 pmaster의 스크립트만 `docs/pmaster/documents.md`와 견줌 — 프로젝트의 스크립트 때문에 pmaster의 문서를 고치라고 하지 않으려고 (by 자율 작업)
- 2026-12-29 iteration: 검토 1회차의 지적 9개를 고침 → 통과 → 완료 기준 6개와 관련 테스트, `check:docs`, `check:config` (human interventions: 0, none)
