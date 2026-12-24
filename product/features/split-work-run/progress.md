# split-work-run 진행 기록

T-106: 실행기가 겹치지 않는 조각을 동시에 만들고 차례로 머지하기.

- 2026-12-24 task: T-106
- 2026-12-24 reviewers: default (by 자율 작업, 시작 화면에서 승인)
- 2026-12-24 읽은 문서: product/PRODUCT.md, product/features/split-work/(intent, acceptance, progress), docs/topics/autonomous-work.md, docs/adr/0018·0020·0023, docs/experts/planner.md, pmx-run·pmx-plan·pmx-review·pmx-tdd·pmx-auto 스킬
- 2026-12-24 인터뷰 생략: 누가 쓰는지, 왜, 성공이 승인된 기획과 T-106에 적혀 있음
- 2026-12-24 size: 작지 않음 — 머지를 정하는 실행기, 로그인을 쓰는 git, 재개 기록을 바꿈
- 2026-12-24 decision: 완료 기준은 새 기능 폴더 `split-work-run`에 둠 — `split-work`에는 이미 6개가 있어 10개 제한을 넘고, 승인된 기획이 조각마다 자기 폴더를 두라고 함 (by 자율 작업)
- 2026-12-24 decision: 겹침은 `scripts/pmx-session plan`과 같은 코드로 `TASKS.md`의 files·feature·depends를 견줘 정하고, 겹치는 뒤 작업은 앞 작업이 끝난 뒤에만 시작함. 파일을 모르는 작업은 혼자 돎 — 의견 셋 일치 (by 자율 작업)
- 2026-12-24 decision: 설정은 `auto.parallel`, 1~4, 기본 2. 틀린 값이면 시작 화면을 만들지 않고, 값이 없는 옛 실행은 1 — 의견 셋 일치 (by 자율 작업)
- 2026-12-24 decision: 함께 쓰는 .git이 바뀌었을 때 그사이 일한 리더가 여럿이면 아무도 보류하지 않고 멈추고 모두 이름을 적음 — 의견 셋 일치. 죄 없는 작업을 보류하면 사람의 밤이 낭비됨 (by 자율 작업)
- 2026-12-24 decision: 그런 실행의 재개는 바뀐 것이 되돌려져야 됨 — 의견 셋이 모두 단 조건. 아니면 바뀐 설정이 새 기준이 됨 (by 자율 작업)
- 2026-12-24 decision: 실행기의 fetch·push·봉인·gh는 시작할 때의 git 설정을 담은 실행기 자신의 저장소에서 함 — 의견 셋 일치. 명령 앞뒤로 견주면 그 사이에 바뀔 수 있음 (by 자율 작업)
- 2026-12-24 decision: push는 마지막에 올린 커밋을 적은 `--force-with-lease`로 함 — 의견 둘. 추적 ref는 리더도 옮길 수 있음 (by 자율 작업)
- 2026-12-24 decision: main을 고치는 작업은 빈자리에서 바로 시작하고, 도는 작업은 관문에서 기다림 — 의견 셋이 첫째에 일치. 리더가 끝나자마자 기다리게 하자는 의견(기술)은 따르지 않음: 받은 CI와 검토 결과를 함께 줄 수 있고, main 때문에 난 실패는 지금도 세지 않음 (by 자율 작업)
- 2026-12-24 decision: TASKS.md 충돌은 지금처럼 리더가 리베이스하고, 겹친 파일을 로그에 남김 — 의견 셋 일치 (by 자율 작업)
- 2026-12-24 decision: 고정 검사를 기다리는 동안에도 실행기가 다른 작업을 보게 바꾸고 폴더를 작업마다 둠 — 의견(기술)이 먼저 할 것으로 꼽음 (by 자율 작업)
- 2026-12-24 review: plan 2 reviewers, 15 findings (14 fixed)
- 2026-12-24 decision: 다른 작업이 먼저 머지돼 다시 맞추는 작업은 머지 차례를 그대로 가짐 — 기획 검토 둘이 찾음. 놓으면 작은 작업이 잇달아 먼저 머지될 때 큰 작업이 시간을 다 씀 (by 자율 작업)
- 2026-12-24 decision: 순서만 필요한 작업은 작업 파일의 `after`로 적고 앞 작업이 보류돼도 시작함 — 지금까지는 하나씩 돌아 순서가 저절로 지켜졌음 (by 자율 작업)
- 2026-12-24 decision: 멈춘 이유에는 바뀐 설정의 값과 이름 가운데 부분을 적지 않고, 처음 값은 이 컴퓨터의 본인만 읽는 파일에 둠 — 멈춘 이유는 공개 이슈에 실림 (by 자율 작업)
- 2026-12-24 decision: 홈의 git 설정은 앞뒤로 견주지 않음 — 다른 프로그램도 바꾸고, T-093이 정하기로 되어 있음 (by 자율 작업)
- 2026-12-24 decision: 겹침 규칙은 그대로 두고 `files`에 폴더 대신 정확한 파일을 적게 안내함 — 의견 셋 일치. 테스트와 문서를 세지 않으면 진짜 겹침이 가려짐 (by 자율 작업)
- 2026-12-24 decision: PR은 하나로 하고 실행기 자신의 저장소를 첫 구현 커밋으로 함 — 의견 셋 일치 (by 자율 작업)
- 2026-12-24 approved: intent and acceptance (10 items) by 자율 작업
- 2026-12-24 구현 1: 실행기 자신의 저장소(`scripts/lib/auto/origin.mjs`). fetch·push·봉인·gh가 시작할 때의 git 설정으로 돎. 커밋 `feat: the runner reaches origin from a repository of its own`
- 2026-12-24 구현 2: 무엇을 언제 시작하고 누가 머지 차례인지는 `order.mjs`, 함께 쓰는 `.git`의 앞뒤 비교는 `shared-git.mjs`, 나머지는 `main.mjs`
- 2026-12-24 decision: 겹침 규칙을 `scripts/lib/session.mjs`에서 `scripts/lib/task-records.mjs`로 옮김 — 실행기가 읽는 파일은 보호 목록에 있어야 하는데 `session.mjs`는 거기에 없고 `task-records.mjs`는 있음. 규칙은 그대로임 (by 자율 작업)
- 2026-12-24 decision: 작업 파일의 `after`는 목록에서 앞에 있는 작업만 적을 수 있음 — 뒤의 것을 적으면 서로 기다릴 수 있음 (by 자율 작업)
- 2026-12-24 decision: add-task의 번호는 실행 폴더의 `added/` 안에 파일을 먼저 만든 쪽이 가짐 — 두 리더가 같은 때에 불러도 번호가 겹치지 않음 (by 자율 작업)
- 2026-12-24 decision: 열린 작업의 `files`를 정확한 파일로 좁히는 일은 여기서 하지 않고 T-128로 남김 — 작업마다 코드를 봐야 하고 이 변경과 따로 검토할 수 있음 (by 자율 작업)
- 2026-12-24 검증: 완료 기준 10개, 관련 테스트 527개, check:config, check:docs 통과. scripts/verify와 전체 테스트는 PR의 CI가 돌림
- 2026-12-24 확인 못 함: 진짜 GitHub에서 실행기 자신의 저장소로 fetch·push·봉인·gh가 되는지 (테스트는 이 컴퓨터의 폴더를 origin으로 쓰고 gh는 대역임)
- 2026-12-24 확인 못 함: 진짜 리더 둘이 함께 도는 밤샘 실행과 그때 줄어드는 시간
- 2026-12-24 확인 못 함: SSH 주소의 origin, 키체인 로그인, git-lfs를 쓰는 프로젝트, Windows
- 2026-12-24 self-correct: nothing due
