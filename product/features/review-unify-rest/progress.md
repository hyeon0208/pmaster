# review-unify-rest 진행 기록

T-026: review-unify(T-006) 리뷰에서 T-019 뒤에 남은 지적 (이슈 #29).

- 2026-12-17 task: T-026
- 2026-12-17 reviewers: 1 (by 자율 작업, 시작 화면에서 승인된 "검토 1")
- 2026-12-17 decision: 운영(로그·성능)은 새 관점 없이 bugs 코드 글(실패 때 로그, 성능)·security 코드 글(로그의 개인정보·비밀값)·structure 기획 글(로그 수준·알림·성능)에 넣는다 — 승인된 관점 표와 배정 계산·기존 테스트를 그대로 두고 되돌리기 쉬움. 선택지: 늘 있는 ops 관점, 조건부 ops 관점, 기존 글에 넣기. decide 3명 모두 기존 글(위험 관점: 개인정보는 security에) (by 자율 작업)
- 2026-12-17 decision: 승인 범위가 없거나 틀린 실행은 시작(run·resume) 때 작업 없이 정지하고 이유를 남기며, 검토 회차의 `need ?? 3`을 없앤다 — 리더 3회·검토 9회 낭비를 막고 보고서에 고칠 방법이 남음. 선택지: 시작 때 정지, 작업만 보류, 예외로 기록 없이 끝냄. decide 3명 모두 정지 (by 자율 작업)
- 2026-12-17 decision: pmx-plan 2단계에서 acceptance.json 초안을 다 쓰고 기획 리뷰, 리뷰 뒤 바뀐 기준(verify 명령은 강조)은 한 장 승인에 따로 — 사람이 정한 순서(리뷰 → 다듬기)를 지키면서 리뷰가 완성된 기준을 봄. 선택지: 초안 완성, 초안 완성 + 리뷰 뒤 다시 짧은 리뷰, 리뷰를 6단계 뒤로. decide 3명 모두 초안 완성 (by 자율 작업)
- 2026-12-17 decision: 리더 지시문은 pmx-review 코드 단계만 건너뛰고 승인 범위를 알린다. 자율 작업 세션의 scripts/review는 실행기 run.json(리더가 쓸 수 없음)의 승인 범위를 --reviewers·progress.md보다 먼저 쓴다. 실행 번호가 다르거나 기록이 없으면 평소 순서 — 리더가 지시를 잘못 옮겨 기획 리뷰 인원을 낮추지 않게(위험 관점 의견, `PMX_AUTO_RUN`을 지운 세션까지 막지는 못함). 실행기가 progress.md 줄을 직접 쓰는 안은 시작 때 기능 폴더 이름을 몰라 받지 않음 (by 자율 작업)
- 2026-12-17 decision: 크기 계산은 `scripts/lib/review/change.mjs` 한 함수(기록 파일 빼기, rename은 두 경로·줄은 rename 감지)를 scripts/review와 실행기가 같이 쓴다. 안전장치 파일 목록은 기록 파일을 포함한 전체 이름 목록 그대로 (by 자율 작업)
- 2026-12-17 decision: 시작 화면 줄은 `검토자 <범위>명 (<요청한 범위|설정 review.reviewers>, <고정|작업 크기로 그 안에서 고름>…)`, 범위 오류는 출처와 값이 든 이유 — decide 의견(출처를 보여 주기, 값을 넣기) (by 자율 작업)
- 2026-12-17 approved: acceptance (bug, 7 items) by 자율 작업
- 2026-12-17 기준·실패 테스트 커밋(afdea1c) → 구현(d26769e): 공통 크기 함수 `scripts/lib/review/change.mjs`, 실행기 `roundPlan`·`rangeProblem`·`runFromApproval`, 리더 지시문, 자율 작업 세션의 승인 범위, 운영 관점 글, 범위 오류 글, pmx-plan 순서 → scripts/verify VERIFIED (tests 597 -> 604, 증거 .pmaster/evidence/review-unify-rest/20261216-223321-442-45eb) (human interventions: 0, none)
- 2026-12-17 decision: `scripts/lib/review/change.mjs`를 보호 경로 표에 `lineup.mjs`와 같은 줄로 넣음 — 자율 작업 실행기와 검사가 불러오는 파일이라 core-closure 테스트가 요구 (by 자율 작업)
- 2026-12-17 확인 못 함: 실행기 시작 때 정지(범위 없음)와 회차 정지는 `rangeProblem`·`roundPlan` 단위 테스트로만 봤고 Runner.start 전체(gh 필요)는 돌리지 않음. 실제 밤샘 실행에서 리더가 기획 리뷰를 돌리는지는 보지 않음(이번 실행의 실행기는 고정 복사본이라 이 변경을 쓰지 않음) (by 자율 작업)
- 2026-12-17 self-correct: `scripts/mistakes due`의 항목은 모두 T-009·T-017·T-019·T-020에서 쌓인 것으로 T-029가 맡음. 이번 작업에서 새로 생긴 실패 없음 (by 자율 작업)
- 2026-12-17 마지막 확인 뒤 고침: 머지 판정 facts를 실행기가 부르는 `roundFacts`로 빼고 range-wiring에 그 출력→gateReasons를 더함, leader-plan-review에 말과 다른 범위(3-5)로 지시문을 보는 확인을 더함. 임시 사본에서 facts의 need 고정(1·2·5), 지시문 범위 줄 삭제, task.need 삭제, 승인 범위 읽기 삭제가 모두 테스트 실패로 잡힘. how-it-works 3개 언어에 리더의 기획 리뷰 한 문장 (by 자율 작업)
- 2026-12-17 scripts/verify VERIFIED (tests 597 -> 604, 증거 .pmaster/evidence/_run/20261216-224459-172-d0d5), scripts/audit-run PASS (human interventions: 0, none)
