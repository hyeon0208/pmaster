# nextjs-adopt 진행 기록

T-065: 루트나 모노레포에 있는 Next.js 앱을 연결하고 서버와 화면 기준을 경로로 고르기.

- 2026-12-24 task: T-065
- 2026-12-24 확인: 임시 폴더의 견본 앱 4개로 지금의 `scripts/pmx-init --adopt` 미리 보기를 돌림(쓰지 않음). 결과는 intent의 "왜"
- 2026-12-24 확인: Next.js 공식 문서(Context7 `/vercel/next.js` v16.4.5, nextjs.org의 route, backend-for-frontend, data-security, use-cache-private)
- 2026-12-24 review: plan 1 reviewers, 9 findings (8 fixed), 나머지 1개(`areas`가 필요한가)는 사람에게 물음(intent의 9)
- 2026-12-24 approved: intent and acceptance (6 items) by hyeonjun, 원문 "승인한다"
- 2026-12-24 승인할 때 사람이 본 것: 승인 요청의 추천 내용. 질문 1은 `areas` 설정을 만들지 않고 늘 모두 읽음, 2는 서버 코드 없는 앱에 서버 스킬을 미리 넣지 않음, 3은 테스트 명령 제안과 버전 비교를 따로 함, 완료 기준 6개, 보호 파일 5개
- 2026-12-24 approval: 보호 파일 5개 변경 by hyeonjun: `scripts/lib/install/adopt.mjs`, `scripts/lib/install/install.mjs`, `.claude/skills/`의 `be-feat`, `fe-feat`, `pmx-adopt`의 `SKILL.md`
- 2026-12-24 순서: T-102(#126)와 T-106이 병합된 뒤에 구현함
- 2026-12-24 승인 뒤 기획을 6개 기준에 맞게 고침. 뜻은 그대로임. 승인 요청 글에 따로 적지 않았던 세부 2개: 서버 코드가 있다는 것을 답 파일의 `backend: "nextjs"`로 남김, 그때 딸려 오는 Java 설치와 Kotlin 알림을 뺌
- 2026-12-24 완료 기준 파일은 아직 커밋하지 않음. 구현 직전 최신 main에서 실패하는 시험과 함께 커밋함. 그때 견줄 지문: `acceptance.json` sha256 fea2e9d5d53dbd7f
- 2026-12-24 확인: #126(09fa841)을 읽기만 함. 기획에 닿는 것은 용어 절(사람이 확인한 용어만 표로 적음)뿐이라 용어를 "없음"으로 둠. `adopt.mjs`와 `install.mjs`는 서로 다른 자리를 고침
- 2026-12-24 순서 바꿈 by hyeonjun: "T-106을 기다리지 않고 #127만 병합되면 시작할까요"에 원문 "네". #126은 닫히고 #127로 바뀌어 병합됨(fc5d36e)
- 2026-12-24 reviewers: 1 (by hyeonjun)
- 2026-12-24 red: 최신 main(fc5d36e) 위에서 `scripts/test/nextjs-adopt.test.mjs`의 6개가 모두 기능이 없다는 이유로 실패함. `acceptance.json`의 지문은 승인 때와 같음(fea2e9d5d53dbd7f)
- 2026-12-24 구현: `adopt.mjs`, `install.mjs`, 스킬 3개, Next.js 참고 문서의 `server/`, `docs/adr/0028`. 보호 파일은 승인받은 5개만 바꿈. 전부터 있던 `expert-guides` 시험은 두 스킬이 세 지침을 가리키도록 기대값을 고침(건너뛰라고 적힌 문단은 "모두 설치됨" 확인에서 뺌)
- 2026-12-24 확인: 임시 폴더의 견본 앱 7개를 `--yes`로 끝까지 연결함(검토의 지적을 고친 뒤 새 견본으로 다시 함). 원래 있던 파일은 모두 그대로. 진짜 Next.js 16.4.5 앱에서 서버 문서의 예시 코드가 `next build`를 통과함. 예전에 연결한 프로젝트가 답을 고치고 업데이트를 받으면 스킬, 지침, `stack`이 더해짐
- 2026-12-24 확인: 연결한 견본에서 `scripts/verify --all`은 앱 검사, 설정, 문서가 통과하고 비밀값 검사만 실패함. `.pmaster/installed.json`에 적힌 `scripts/check-secrets`의 지문을 비밀값으로 잘못 봄. 이 변경 전의 코드(fc5d36e)로 연결해도 같은 전부터 있던 문제라 고치지 않고 사람에게 알림
- 2026-12-24 review: code 1 reviewers, 8 findings (7 fixed), 나머지 1개(`scripts/lib/session.mjs`)는 승인된 보호 파일 밖이라 사람에게 알림
- 2026-12-24 확인: 관련 시험 235개, `check:docs`, `check:config` 통과
- 2026-12-24 self-correct: nothing due
- 2026-12-24 re-review: CLEAR (content:4001fdd11083)
