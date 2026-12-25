# auto-without-protection progress

- 2026-12-25 task: T-144
- 2026-12-25 note: 기획만 함. 검토와 승인 전이라 테스트와 코드는 없음
- 2026-12-25 확인: 판정 함수를 직접 돌림. 이름을 정하지 않으면 검사가 모두 건너뜀이거나 비밀값 검사만 끝나도 success. fast 모드의 pre-push 규칙은 main push를 허락함. pmx-init --github의 fast 규칙에는 PR 필수와 필수 CI가 없음
- 2026-12-25 확인 못 함: 무료 요금제 비공개 저장소의 실제 403 답(사용자가 전한 글로만 앎)
- 2026-12-25 risky: 자율 작업의 병합 조건과 main push를 막는 규칙을 바꿈
- 2026-12-25 reviewers: default (by hyeonjun)
- 2026-12-25 approval: 보호 규칙이 없을 때 남는 위험(리더가 guard가 읽지 못하는 방법으로 main에 올림)은 시작 화면에 알리고 진행함. T-093도 바로 함 (hyeonjun, "추천데로")
- 2026-12-25 review: plan 2 reviewers, 14 findings (12 fixed) — Codex는 사용 한도로 Claude가 대신함
- 2026-12-25 approval: 실행기가 병합하지 않은 main의 변경을 보고서에 알림 (hyeonjun, "필요해보이는데")
- 2026-12-25 note: 보호가 너무 빡빡하다는 말에 정해진 검사가 없으면 막던 기준(no-rule-unknown-ci)을 빼고 ?로 알림. 검토 뒤에 바뀐 것
- 2026-12-25 approval: PR의 CI가 끝나기를 꼭 기다리지 않음 (hyeonjun, "완료될떄 까지 꼭 기다려야하는게 아닌걸로해줘"). 처음 요청의 "병합 전 CI 통과 확인"을 대신함. 기획 검토 뒤에 바뀐 것
- 2026-12-25 approved: intent and acceptance (7 items) by hyeonjun
- 2026-12-25 approval: 승인된 기준 auto-fast/ci-with-review의 글을 "CI가 판정하는 변경은 둘 다 통과해야 머지한다"로 고침, 보호 파일 6개 변경 (hyeonjun)
- 2026-12-25 note: T-129가 병합되어(#141) 새 main(7a064f3)에서 시작. `scripts/lib/install/`은 연결한 프로젝트에 복사되지 않아, 보호 규칙의 내용과 검사 이름을 `scripts/lib/git-config.mjs`로 옮기고 `github.mjs`가 그것을 씀(보호 파일 2개가 더 바뀜)
- 2026-12-25 red: 기준 7개마다 실패하는 테스트가 있음 (21개 가운데 19개 실패, 2개는 지금도 지켜지는 것)
