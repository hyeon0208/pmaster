# expert-guides 진행 기록

T-062: 전문가 가이드.

- 2026-12-22 task: T-062
- 2026-12-22 인터뷰 생략: 누가·왜·성공 기준이 승인된 상위 기획(expert-guides 기획(저장소 밖))에 있음
- 2026-12-22 reviewers: 1-5 (by hyeonjun)
- 2026-12-22 decision: Spring 지침(backend/AGENTS.md, application 참고 문서와 .ko.md)에 "외부 호출이 있는 흐름은 쓰기 서비스 전체 트랜잭션의 예외" 한 줄을 이번에 추가 (by hyeonjun)
- 2026-12-22 decision: 기준 문서는 concurrency, external-calls, access-and-errors 3개 먼저. queries와 schema-changes는 T-063로 (by hyeonjun)
- 2026-12-22 decision: 짧은 지침(be-feat 질문 10줄)도 함께 비교. 6번 실행 (by hyeonjun)
- 2026-12-22 decision: 판정은 엄격하게. "지금"이 0이면 멈추고 상의, 차이 1~2개면 2번씩 더 (by hyeonjun)
- 2026-12-22 review: plan 3 reviewers, 16 findings (15 fixed, 1 partly)
- 2026-12-22 approved: intent and acceptance (6 items) by hyeonjun
- 2026-12-22 approval: T-062 기획과 완료 조건 6개 ("승인한다.")
- 2026-12-22 red: 테스트 6개 모두 실패 확인(문서·표·예외·설치·업데이트·비교 기록이 아직 없음). 비교 시험의 시작 코드는 `./gradlew test` 통과
- 2026-12-22 점검 실행(claude-haiku-5-5, 지금 지침, 결과에 넣지 않음): 실행기 동작, 빌드·테스트 통과, 채점 빠짐 6/9(1·2·4·5·6·9번). 과제로 차이를 잴 수 있음
- 2026-12-22 decision: "짧은" 쪽에도 외부 호출 예외 문장을 넣음 — 넣지 않으면 4번이 질문과 문서의 차이가 아니라 규칙 충돌을 잼 (AI가 정함, 사용자에게 알림)
- 2026-12-22 decision: CLI 2.1.355 복사본을 모든 실행에 씀, 채점자는 backend/src만 받고 이름을 가림, 컴파일되지 않으면 9개 모두 빠짐, 순서는 지금·짧은·지금·짧은
- 2026-12-22 비교 1차(문서 쓰기 전): 지금 1+2=3, 짧은 2+0=2 (각 18개 중). 네 번 모두 테스트 통과, 7.6~11.5분, 읽은 지침 35~43KB. 빠짐은 모두 2번·3번이고, 결제 승인이 1~2분 넘게 늦을 때만 깨지는 경우
- 2026-12-22 note: 채점이 고르지 않음 — short-2의 3번은 다른 셋과 같은 틈을 비고 2에 적고도 있음으로 판정함. 같게 보면 짧은 2+1=3으로 지금과 같음. 채점 원문은 고치지 않음
- 2026-12-22 멈춤: 지금 지침이 거의 빠뜨리지 않아 문서의 효과를 이 과제·모델로 보이기 어려움. 문서를 쓰기 전에 사람에게 방향을 물음
- 2026-12-22 decision: 방향 변경. gstack처럼 전문가 역할과 가이드를 넣고, 효과 비교는 통과 조건에서 뺌 (by hyeonjun)
- 2026-12-22 decision: 공통 가이드 위에 서비스 맞춤 부분을 얹음. PRODUCT.md 승인 뒤 제안(T-063) (by hyeonjun)
- 2026-12-22 decision: 백엔드만이 아니라 기획·디자인·QA 등 모든 전문가에 한 번에 적용 (by hyeonjun)
- 2026-12-22 note: 앞의 승인(6 items)은 옛 완료 조건의 것. 새 완료 조건 6개는 승인 대기이며 옛 테스트 6개는 새로 써야 함(지금 이름으로는 테스트 없이 통과함). 한국어 초안 7개와 예매 서비스 예시를 drafts/에 씀. 기능 폴더 이름 backend-standards → expert-guides
- 2026-12-22 decision: 전문가 문서는 역할과 관점만. 순서·표·제출물로 제한하지 않음 (by hyeonjun)
- 2026-12-22 decision: AI가 읽는 지침은 영어로만, 번역 없음 (by hyeonjun)
- 2026-12-22 note: 긴 한국어 초안을 약 0.5KB짜리 영어 초안으로 바꿈
- 2026-12-22 review: plan 2 reviewers, 12 findings (10 fixed)
- 2026-12-22 approved: intent and acceptance (6 items) by hyeonjun
- 2026-12-22 approval: 새 범위(전문가 7명, 역할과 관점만, 영어)의 기획과 완료 조건 6개 ("승인한다.")
- 2026-12-22 red: 새 테스트 6개 모두 실패 확인(가이드, 스킬 안내, 폴더 안내, 예외, 설치, 업데이트가 아직 없음)
- 2026-12-22 iteration 1: 구현. 새 테스트 6/6, 관련 테스트 19파일 217개, check:docs 통과. 전체 scripts/verify는 돌리지 않음(CI가 판정)
- 2026-12-22 review: code 5 reviewers, 12 findings (10 fixed)
- 2026-12-22 iteration 2: 리뷰 반영. expert-guides·pmx-init·pmx-adopt·check-docs·skill-chain·codeowners 테스트 82개와 check:docs 통과
- 2026-12-22 self-correct: nothing due
- 2026-12-22 re-review: CLEAR (content:fb298c89bbc4)
