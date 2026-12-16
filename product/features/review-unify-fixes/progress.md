# review-unify-fixes 진행 기록

T-019: review-unify(T-006) 리뷰에서 남은 정확성 버그 (이슈 #29). 범위: 정확성 버그 먼저(2026-12-16 사람 선택).

- 2026-12-16 task: T-019
- 2026-12-16 reviewers: 1-2 (by hyeonjun)
- 2026-12-16 approved: acceptance (bug, 8 items) by hyeonjun
- 2026-12-16 review: code 2 reviewers, 11 findings (6 fixed, 5 rejected) — 고침: 이름 바꾼 파일은 경로만 따로 세고 줄은 rename 감지로(옮긴 파일이 커지지 않음), 검토자 줄 정상 형식·기능 이름을 댄 실행·코드 2파일 small 반대 사례 테스트, 보고서 문구를 buildReport 출력으로 확인, 안내 글의 "(1~5명)" 뺌, 스키마 설명에 min ≤ max, T-026에 자율 작업 크기 계산이 기록 파일·rename을 다르게 셈을 적음. 받지 않음: acceptance.json을 크기에 세기(승인된 기준이 product/features/**를 기록으로 정함, 보안 관점은 인원과 상관없이 늘 배정됨), 'not used' 줄 형식 통일(경미), 문구 검사를 README·skills로 넓히기(지금 없음), check-config가 lineup.mjs를 가져옴(같은 판단을 한 곳에서), 검토자 줄 겹친 괄호 허용(멈추는 쪽이라 안전)
- 2026-12-16 작업 사본 scripts/verify --base origin/main → VERIFIED (tests 561 -> 571). 이 checkout은 고침이 보호 경로 패치(/private/tmp/claude-501/s/527568510682/scratchpad/T-019.patch)에 있어 사람이 `! git apply` 하기 전까지 NOT VERIFIED(red 8개) — 사람 대기
- 2026-12-16 13:42 same-failure: check root-test-scripts: ✔ a change that keeps or adds assertions passes (N.Nms) ×3 (limit 3). Stopped; premises and attempts follow.
- 2026-12-16 13:42 same-failure: acceptance review-unify-fixes/range-line-malformed: ✖ range-line-malformed: a reviewers line like 'N - N' is an error, not N (N.Nms) ×3 (limit 3). Stopped; premises and attempts follow.
- 2026-12-16 13:42 same-failure: acceptance review-unify-fixes/schema-min-max: ✖ schema-min-max: check:config rejects review.reviewers {min:N,max:N} (N.Nms) ×3 (limit 3). Stopped; premises and attempts follow.
- 2026-12-16 13:42 same-failure: acceptance review-unify-fixes/two-in-progress-code: ✖ two-in-progress-code: <path> code with two feature tasks in progress asks which feature (N.Nms) ×3 (limit 3). Stopped; premises and attempts follow.
- 2026-12-16 13:42 same-failure: acceptance review-unify-fixes/rename-paths: ✖ rename-paths: a renamed screen file still counts as a screen change (N.Nms) ×3 (limit 3). Stopped; premises and attempts follow.
- 2026-12-16 13:42 same-failure: acceptance review-unify-fixes/security-label-kept: ✖ security-label-kept: a finding the reviewer marked security stays security (N.Nms) ×3 (limit 3). Stopped; premises and attempts follow.
- 2026-12-16 13:42 same-failure: acceptance review-unify-fixes/misconfigured-model-recorded: ✖ misconfigured-model-recorded: a broken outside model is named with its reason, not dropped silently (N.Nms) ×3 (limit 3). Stopped; premises and attempts follow.
- 2026-12-16 13:42 same-failure: acceptance review-unify-fixes/size-ignores-records: ✖ size-ignores-records: records do not count toward the code size (N.Nms) ×3 (limit 3). Stopped; premises and attempts follow.
- 2026-12-16 13:42 same-failure: acceptance review-unify-fixes/reviewer-count-wording: ✖ reviewer-count-wording: the report names the approved reviewers (N.Nms) ×3 (limit 3). Stopped; premises and attempts follow.
- 2026-12-16 premises: 위 same-failure 멈춤은 고침이 보호 경로 패치에만 있고 사람이 적용하기 전 Stop hook이 돈 결과(시도 없음, 같은 red 8개). 사람이 `git apply` 한 뒤 scripts/verify --base origin/main → VERIFIED (tests 561 -> 571, 증거 .pmaster/evidence/review-unify-fixes/20261216-134729-561-c8b6)
- 2026-12-16 judge: VERIFIED (content:56504578de11)
- 2026-12-16 self-correct: 이번 실수 기록 9건은 사람이 패치를 적용하기 전의 red(고침 없음)로 원인이 이미 적혀 있고, 남은 due 항목은 T-014(로컬 main이 뒤처진 base)와 같은 원인 — 새 검사 없음
- 2026-12-16 decision: bypassPermissions 세션에서는 보호 경로 수정을 작업 사본에서 만들어 시험한 패치로 사람에게 넘김(guard 안내대로) (by Claude)
- 2026-12-16 judge: VERIFIED (content:c6351b99ee28) — origin/main d74e347(T-017 머지) 위로 rebase한 8104768, tests 563 -> 573
