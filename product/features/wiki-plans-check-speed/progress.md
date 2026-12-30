# wiki-plans-check-speed 진행 기록

T-245: 끝난 기획서 옮기기, 검사의 복사본, 의존성, 시간, CI.

- 2026-12-31 task: T-245 (other)
- 2026-12-31 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-31 size: small — 문서와 테스트 한 파일뿐이고, 지우는 문서는 git 기록에 남음. 방법은 T-143에서 이미 정함
- 2026-12-31 decision: 원본을 줄마다 다시 쓰지 않고 지금 쓸모 있는 것만 코드를 보고 씀. 나머지는 이유를 `moved.md`에 적음 — T-143의 방법 (by 자율 작업)
- 2026-12-31 decision: 구현 전 확인, 검사 증명과 의존성 설치, CI, land는 설명하는 페이지가 없어 새로 만들고, 나머지는 있는 페이지에 더함 (by 자율 작업)
- 2026-12-31 decision: 되돌리기 예외는 `docs/wiki/architecture/test-counting.md`에 적고 머지 관문에서 링크함 — 예외가 풀어 주는 것이 테스트와 단언의 수이고, 그 코드를 고치는 사람이 읽는 페이지임 (by 자율 작업)
- 2026-12-31 decision: 새 결정 기록을 만들지 않음 — 0015, 0018, 0019, 0055, 0057에 없는 결정은 `docs/wiki/decisions/check-speed.md`에 적음 (by 자율 작업)
- 2026-12-31 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-31 compare: f3fddf00 원본 38개를 만들지 않은 검토자 2명이 나눠 줄마다 새 페이지, 코드, 결정 기록과 대조함. 첫 대조에서 찾은 것: 빠짐 28, 틀림 14, 고치지 않은 빈틈의 꼴 0. 모두 고친 뒤 다시 봄: 빠짐 0, 틀림 2(페이지의 문장 하나, `moved.md`의 다섯 줄). 그것은 검토자가 준 글 그대로 고침. 마지막 결과: missing 0, wrong 0, open gaps shown 0
