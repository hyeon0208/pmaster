# 서비스 위키

<!-- pmaster:docs-index -->

`npm run docs:index`가 문서마다 제목과 description을 모아 만든다. 손으로 고치지 않는다.

## 서비스 한눈에 보기 (overview.md)

아직 없음.

## 정책 (policy/)

- [자율 작업의 승인과 머지 조건](policy/autonomous-merge.md): 자율 작업(/pmx-auto)에서 사람이 승인하는 것, 머지되는 조건, 검토자 수와 예외

## 기능 (features/)

- [자율 작업](features/autonomous-work.md): 자율 작업(/pmx-auto)을 켜고, 시작하고, 지켜보고, 멈추고, 이어 가는 법과 쓸 수 없는 때
- [만든 기능의 기록](features/built-features.md): pmaster에 기능을 더한 순서와 이유. 만들 때의 기록이라 지금 동작은 구조 쪽과 코드가 맞고, 뒤에 바뀐 것을 확인한 줄에만 표시가 있다

## 화면 (screens/)

아직 없음.

## 구조 (architecture/)

- [기존 프로젝트 연결 (`scripts/pmx-init --adopt`)](architecture/adopt.md): 기존 프로젝트에 pmaster를 연결하는 법(pmx-init --adopt): 미리 보기와 쓰기, 넣는 것과 건드리지 않는 것, 앱의 맨 위 package.json, 설정 검사기
- [AI에게 맡기는 단계 (`scripts/pmx-config ai`)](architecture/ai-level.md): AI에게 어디까지 맡길지 묻는 질문 하나: 네 단계와 git 설정, 지금 단계를 아는 법, 바꾼 설정을 그 자리에서 커밋하는 법, 사람만 바꾸게 하는 것
- [앱 목록](architecture/app-list.md): 앱이 어디에 있는지 아는 법: 설정의 앱 목록, 목록이 없는 프로젝트, 기본 검사, 연결할 때 앱을 찾는 법, 디자인 폴더
- [자율 작업: 비용 (T-264)](architecture/autonomous-cost.md): 자율 작업의 비용을 세는 법: 세션마다 금액 하나, 금액을 다 알지 못하는 세션, 세지 않는 것, 보고서와 로그에 남는 것
- [자율 작업: 이어받기와 줄 서기](architecture/autonomous-handover.md): 자율 작업이 어디서 무엇으로 언제 시작하나: 하던 브랜치 이어받기, main의 검사 도구로 시작하기, 도는 실행 뒤에 줄 서기
- [자율 작업: 따로 만든 저장소에서 판정하기](architecture/autonomous-judging.md): 자율 작업이 커밋을 따로 만든 저장소에서 판정하는 법: 저장소 만들기, 거기서 git이 보여 주는 것, 진짜 커밋 읽기
- [자율 작업: 머지 관문 (`scripts/lib/auto/gate.mjs`)](architecture/autonomous-merge-gate.md): 자율 작업이 머지해도 되는지 판정하는 법: 조건, CI를 보는 법, main 읽기, 완료 기준, 막힘으로 끝난 작업, 되돌리기
- [자율 작업: 함께 만들기와 함께 쓰는 .git](architecture/autonomous-parallel.md): 자율 작업이 겹치지 않는 작업을 함께 만드는 법: 겹침, 머지 차례, 바뀐 git 설정 되돌리기, 실행기가 origin에 닿는 길
- [자율 작업: 알림과 보고서](architecture/autonomous-report.md): 자율 작업의 알림과 보고서: 끝을 알리기, 보고서의 차례와 길이, 실패한 검사와 끝나지 않은 작업, 공개 이슈에 싣지 않는 것, 글의 언어와 PR 본문
- [자율 작업: 이어 가기 (`/pmx-auto resume`)](architecture/autonomous-resume.md): 멈춘 자율 작업을 이어 가는 법: 봉인한 상태, 되살리는 지적과 보류, 재개 때 확인하는 완료 기준, 재개하지 않는 때
- [자율 작업: 검토자](architecture/autonomous-review.md): 자율 작업의 검토자: 몇 명이 무엇을 보나, 위험한 작업, 구독 중인 Codex, 답을 세는 조건, 지적을 닫는 법, 최종 점검
- [자율 작업 실행기](architecture/autonomous-runner.md): 자율 작업 실행기의 흐름, 역할, 고정한 검사 도구, 상태 파일, 그리고 어느 파일을 고치든 지킬 규칙과 더 읽을 페이지
- [자율 작업: 세션과 작업 폴더](architecture/autonomous-sessions.md): 자율 작업의 리더와 검토자 세션: 어디에 쓸 수 있나, 언제 끊기나, 의존성 설치, 통과하지 못한 고정 검사의 로그
- [자율 작업: 시작](architecture/autonomous-start.md): 자율 작업을 시작하는 법: 시작 화면의 승인, 말로 맡기기와 번호 찾기, 사람이 정할 작업 빼기, main 보호 규칙 확인, 켜는 질문
- [검사 명령 돌리기와 끊기](architecture/check-commands.md): verify가 검사 명령을 돌리는 법: 제한 시간과 멈춘 명령 끊기, 다시 돌리기, 임시 폴더, 코드의 실패가 아닌 도구 문제
- [검사 증명과 의존성 설치](architecture/check-proof.md): 새 검사가 실수를 정말 잡는지 증명하는 scripts/prove-check와, 새 작업 폴더에 의존성을 넣는 scripts/worktree-deps가 하는 일과 끊는 법
- [CI의 검사](architecture/ci-checks.md): pmaster의 CI가 PR을 판정하는 법: 작업과 차례, 테스트를 네 대가 나눠 돌리고 그 결과를 믿는 조건, 결과를 다시 쓰는 완료 기준, 시간 표 새로 고치기
- [Claude Code의 동작을 시험한 기록](architecture/claude-code-behavior.md): pmaster가 기대는 Claude Code의 hook·스킬 동작을 시험한 결과. 2026-12-01에 2.1.333에서 확인했고, 그 뒤로는 일부만 다시 시험했다
- [Codex로 연 세션](architecture/codex-sessions.md): Codex로 연 세션에서 pmaster의 검사가 도는 법: hook이 Codex의 호출을 읽는 법, 막는 것, hook이 돈 흔적, 검토자, 확인하지 않은 것
- [무엇과 견주나(기준 브랜치)](architecture/comparison-base.md): 검사가 변경을 무엇과 견주나: 기준 브랜치를 고르는 규칙 하나, --base 이름을 읽는 법, 기준이 없을 때, 기준을 지키는 것
- [디자인 캔버스](architecture/design-canvas.md): 디자인 캔버스가 화면을 흐름대로 보여 주는 법, 디자인 승인과 화면 코드를 막는 때, 새 시안이 지금 화면이 되는 때, 검사하는 것
- [문서 guard](architecture/docs-guard.md): 코드를 고치기 전에 문서를 읽게 하는 hook(문서 guard): 무엇을 읽어야 하나, 읽었는지 아는 법, 큰 대화 기록을 읽는 법, 막지 않는 때
- [`.env` 파일과 비밀 값 검사](architecture/env-files.md): .env 파일을 누가 읽고 커밋할 수 있나, 일부러 커밋하는 파일(committedEnvFiles), 비밀 값 검사가 읽는 규칙과 그것을 지키는 법
- [GitHub에 올리고 규칙 걸기](architecture/github-setup.md): scripts/pmx-config github가 GitHub 저장소를 만들고 main을 올리고 보호 규칙을 거는 법: 상태마다 하는 일, 규칙을 바꾸는 때, AI를 막는 것
- [guard가 명령을 읽는 법](architecture/guard-commands.md): guard가 명령을 읽는 법: 막는 자리, 세 번 읽기, 묶음과 주석, 다른 명령을 실행하는 도구, 패키지 관리자, 시간 한도, 읽지 못하는 것
- [guard가 배포와 패치를 읽는 법](architecture/guard-deploys-and-patches.md): guard가 배포·게시 명령과 패치를 읽는 법: 막는 도구와 통과하는 꼴, 옵션을 두 가지로 읽기, 패치가 쓰는 폴더와 파일, 읽을 수 없는 패치
- [자율 작업과 도커](architecture/guard-docker.md): 자율 작업 세션이 도커로 멈추거나 지울 수 있는 것: 자기 이름, 막는 명령, compose, scripts/dev-up, 지키지 못하는 것
- [AI가 읽는 지침](architecture/guides.md): AI가 일을 시작할 때 읽는 지침: 전문가 지침과 서비스 맞춤 문장, 스택마다의 규칙과 검사 명령을 찾는 차례, 영어로만 쓰는 문서, 검사가 보는 것
- [끝난 변경 올리기 (`scripts/land`)](architecture/landing.md): scripts/land가 끝난 변경을 커밋하거나 PR로 올리는 법: 설정마다 하는 일, 커밋 메시지를 찾는 차례, --ci가 올리기 전에 보는 것
- [새 프로젝트 만들기 (`scripts/pmx-init`)](architecture/new-project.md): scripts/pmx-init이 새 프로젝트를 만드는 법: 설정 화면의 질문 차례와 움직임, 답 파일, 만드는 파일, 첫 커밋과 거기 쓰는 git 이름
- [Next.js 프로젝트의 구조와 검사](architecture/nextjs-structure.md): 새 Next.js 프로젝트의 폴더와 파일 이름, 요청이 들어오는 길, lint와 빌드가 막는 것과 보지 못하는 것, 규칙을 고칠 때 볼 곳
- [새 버전 가져오기의 안전장치](architecture/pmx-update-safety.md): pmaster 새 버전을 가져올 때의 안전장치: 태그 서명 확인, 약해지는 변경, 누가 반영하나, 준비 worktree의 보호, 원본의 자리
- [pmaster 새 버전 가져오기(pmx-update)](architecture/pmx-update.md): 연결한 프로젝트가 pmaster 새 버전을 가져오는 법(/pmx-update): 흐름, 파일 종류마다 하는 일, 설치 기록, 기준 내용, 새 버전 알림
- [보호 파일 변경 허락 창](architecture/protected-approval.md): AI가 보호 파일을 고칠 때 Claude Code 허락 창으로 묻는 법, 늘 막는 것, 보호 경로의 표와 ⚠ 목록
- [쌓이는 기록과 상태 파일](architecture/records.md): .pmaster/에 쌓이는 기록을 남기고 지우는 규칙: 검사 증거와 보관 개수, 같은 실패 횟수의 근거, 실수 기록, 함께 쓰는 상태 파일의 잠금, 문서 목록 검사
- [구현 전 확인(red)](architecture/red-check.md): 새 완료 기준이 구현 전에 실패했는지 verify가 확인하는 법: 어느 커밋에서 돌리나, 복사본에 무엇을 가져오고 두고 오나, 다시 돌려 판정하기
- [리뷰 (`scripts/review`)](architecture/review.md): 사람이 돌리는 리뷰(scripts/review): 언제 무엇을 보나, 검토자 수를 정하는 순서, 관점과 자리, 의견을 처리하는 법과 기록
- [명령으로 불렸는지 아는 스크립트](architecture/script-entry-points.md): scripts의 .mjs가 명령으로 불렸는지 스스로 아는 법: 링크나 빈칸·한글이 든 경로로 불러도 같게 돌게 하는 한 줄과 그것을 지키는 테스트
- [서비스 위키의 뼈대](architecture/service-wiki.md): 서비스 위키의 뼈대: 문서마다의 자리, 목차를 만들고 옮기는 법, 문서 검사가 보는 것, 검사를 켜는 표시, 주제 문서를 옮길 때의 검사
- [큰 작업 나누기와 함께 하기 (`scripts/pmx-session`)](architecture/split-work.md): 큰 작업을 조각으로 나누고, 겹치지 않는 것을 찾아 새 창에서 함께 만들고, PR을 합칠 순서대로 보는 법(scripts/pmx-session)
- [작업 목록과 이어 하기 (/pmx-status)](architecture/status-and-resume.md): 작업 목록과 단계를 기록에서 계산하는 법(/pmx-status), 세션 시작 요약과 압축 뒤의 한 줄, CI가 실패한 내 PR, 마지막 답의 첫 세 줄, "이어서 해줘"로 잇는 법
- [멈추기 전 확인(Stop hook)](architecture/stop-hook.md): 멈추기 전 확인(Stop hook)이 하는 일: 막지 않는 때, 제한 시간 안에 끝나지 않는 verify, 이미 확인한 내용을 다시 돌리지 않기
- [구독 중인 Codex를 검토자로](architecture/subscribed-codex.md): 사람이 구독 중인 Codex를 리뷰에 쓰는 법: 묻는 때, 답이 저장되는 곳, OpenAI로 가는 것과 학습, 자리 하나, 읽을 수 있는 곳, 확인하지 않은 것
- [작업 끝의 위키 기록](architecture/task-end-record.md): 기능·버그 작업을 끝낼 때 고친 위키 페이지나 이유를 남기게 하는 검사: 무엇을 언제 보나, 실패와 알림, 종류를 찾는 법, 따로 돌리는 명령
- [테스트와 단언 세기](architecture/test-counting.md): 테스트와 단언이 줄었는지 세는 법: 파일마다 견주기, 코드와 글과 주석 나누기, 건너뛰기 표시, 되돌리기의 예외, 잘못 읽을 수 있는 것
- [실패한 테스트의 이름](architecture/test-reports.md): verify가 실패한 테스트의 이름을 테스트 도구의 보고서에서 읽는 법: 도구마다 받는 곳, 실패 서명, 믿지 않는 입력으로 다루는 규칙
- [완료 판정(scripts/verify)](architecture/verify.md): scripts/verify가 완료를 판정하는 법: 보는 차례, 세 가지 결과, 완료 기준을 함께 돌리기, 같은 실패를 세고 멈추기, 겹친 작업 번호
- [위키 점검](architecture/wiki-check.md): 서비스 위키를 점검하는 법: 명령이 세는 것과 AI가 견주는 것, 끊어진 링크를 막는 규칙, 낡았을 수 있는 페이지를 세는 법, "코드와 견줌" 줄
- [위키에 묻고 채우기](architecture/wiki-filing.md): 위키에 묻고(pmx-ask) 채우는 법(pmx-wiki): 답하는 순서, 받은 문서를 정리하는 순서와 쓰지 않는 것, 첫 페이지, 끝난 기획서를 옮기고 지우는 방법
- [이슈, PR, 릴리즈 글의 틀](architecture/writing-templates.md): 이슈, PR, 릴리즈 글의 틀이 어디서 와서 어느 프로젝트에 들어가나, scripts/land와 자율 작업이 PR 글을 올리기 전에 검사하는 것

## 운영 (operations/)

- [릴리스 서명 열쇠 (사람)](operations/release-signing.md): pmaster 릴리스에 서명하는 열쇠를 만들고 등록하고 바꾸는 법, 서명한 태그를 다는 명령

## 결정 요약 (decisions/)

- [git, 세션, 함께 만들기에 관한 결정](decisions/autonomous-git.md): 큰 작업 나누기, 함께 만들기, 함께 쓰는 .git, 세션의 git 로그인, 세션이 남긴 프로세스에서 무엇을 왜 골랐고, 무엇을 버렸고, 누가 정했나
- [자율 작업의 판정과 재개에 관한 결정](decisions/autonomous-judging.md): 자율 작업의 막힘, 완료 기준, 고정 검사, 먼저 머지된 PR, 재개, 최종 점검에서 무엇을 왜 골랐고, 무엇을 버렸고, 누가 정했나
- [자율 작업의 시작, 맡기기, 보고에 관한 결정](decisions/autonomous-start.md): 자율 작업의 시작 화면, 말로 맡기기, 이어받기, 사람이 정할 작업, 보호 규칙, 알림과 보고서, 글의 언어에서 무엇을 왜 골랐고 누가 정했나
- [자율 작업에 관한 결정](decisions/autonomous-work.md): 자율 작업(/pmx-auto)에서 무엇을 왜 골랐고, 무엇을 버렸고, 누가 정했나
- [검사의 복사본, 의존성, 시간, CI에 관한 결정](decisions/check-speed.md): 구현 전 확인의 복사본, 검사 증명, 의존성 설치, 제한 시간, CI, land에서 무엇을 왜 골랐고, 무엇을 버렸고, 누가 정했나
- [디자인, 지침, 글의 틀에 관한 결정](decisions/design-and-guides.md): 디자인 캔버스, 전문가 지침과 맞춤 문장, 스택 규칙, 영어로만 쓰는 문서, PR 글의 틀에서 무엇을 왜 골랐고, 무엇을 버렸고, 누가 정했나
- [guard에 관한 결정](decisions/guard.md): guard와 보호 파일 허락 창에서 무엇을 왜 골랐고, 무엇을 버렸고, 누가 정했나, 아직 정하지 않은 것
- [새 프로젝트, 연결, 앱, 스택, GitHub에 관한 결정](decisions/projects.md): 새 프로젝트, 기존 프로젝트 연결, 앱 목록, .env, AI에게 맡기는 단계, GitHub, Next.js 구조에서 무엇을 왜 골랐고, 무엇을 버렸고, 누가 정했나
- [리뷰에 관한 결정](decisions/review.md): 리뷰와 검토자(단계, 인원, 자리, 구독 중인 Codex, 답을 세는 법, 지적을 남기고 닫는 법)에서 무엇을 왜 골랐고, 무엇을 버렸고, 누가 정했나
- [서비스 위키에 관한 결정](decisions/service-wiki.md): 서비스 위키의 자리와 목차, 묻기, 받은 문서 정리하기, 작업 끝의 기록, 점검, 끝난 기획서 옮기기에서 무엇을 왜 골랐고, 무엇을 버렸고, 누가 정했나
- [업데이트, 기록 정리, 이어 하기에 관한 결정](decisions/update-and-records.md): 새 버전 가져오기, 설치 기록의 지문, 쌓이는 기록과 문서 읽기, 작업 목록과 이어 하기에서 무엇을 왜 골랐고, 무엇을 버렸고, 누가 정했나
- [완료 판정에 관한 결정](decisions/verify.md): 완료 판정, 비교 기준, 테스트 세기, 명령 끊기, Stop hook에서 무엇을 왜 골랐고, 무엇을 버렸고, 누가 정했나

## 배운 점 (lessons/)

- [git, 세션, 함께 만들기에서 배운 점](lessons/autonomous-git.md): 함께 쓰는 .git, 함께 만들기, 세션이 남긴 프로세스에서 겪은 문제와 원인, 잰 수, 이 코드를 고칠 때와 시험을 쓸 때 지킬 것
- [자율 작업의 판정과 재개에서 배운 점](lessons/autonomous-judging.md): 자율 작업의 판정, 머지, 재개를 만들며 겪은 문제와 원인, 잰 수, 이 코드를 고칠 때와 시험을 쓸 때 지킬 것
- [자율 작업의 시작, 맡기기, 보고에서 배운 점](lessons/autonomous-start.md): 자율 작업의 시작, 말로 맡기기, 이어받기, 보고서를 만들며 겪은 문제와 원인, 이 코드를 고칠 때와 시험을 쓸 때 지킬 것
- [자율 작업에서 배운 점](lessons/autonomous-work.md): 자율 작업(/pmx-auto)에서 겪은 문제, 원인, 그래서 바꾼 것
- [검사의 복사본, 의존성, 시간, CI를 고치며 배운 점](lessons/check-speed.md): 검사의 복사본, 의존성 설치, 제한 시간, CI를 고치며 겪은 문제와 원인, 잰 수, 고칠 때와 시험을 쓸 때 지킬 것
- [디자인, 지침, 글의 틀에서 배운 점](lessons/design-and-guides.md): 디자인 캔버스, 전문가 지침, 스택 규칙, PR 글의 틀을 만들며 겪은 문제와 원인, 지침의 효과를 잰 결과, 고칠 때와 시험을 쓸 때 지킬 것
- [guard를 고치며 배운 점](lessons/guard.md): guard를 고치며 겪은 문제와 원인, 고칠 때마다 풀린 것과 잘못 막은 것을 재는 법
- [새 프로젝트, 연결, 앱, 스택, GitHub에서 배운 점](lessons/projects.md): 새 프로젝트 만들기, 기존 프로젝트 연결, .env 보호, Next.js 검사, GitHub 명령을 만들며 겪은 문제와 원인, 고칠 때와 시험을 쓸 때 지킬 것
- [리뷰를 만들며 배운 점](lessons/review.md): 리뷰와 검토자를 만들며 겪은 문제와 원인, 잰 수, 검토 코드를 고칠 때와 시험을 쓸 때 지킬 것
- [서비스 위키에서 배운 점](lessons/service-wiki.md): 서비스 위키를 만들고 문서와 끝난 기획서를 옮기며 겪은 일, 대조에서 찾은 것의 수, 옮길 때와 시험을 쓸 때 지킬 것
- [업데이트, 기록 정리, 이어 하기에서 배운 점](lessons/update-and-records.md): 새 버전 가져오기, 설치 기록, 쌓이는 기록과 문서 읽기, 작업 목록과 이어 하기를 만들며 겪은 문제와 원인, 고칠 때와 시험을 쓸 때 지킬 것
- [완료 판정을 고치며 배운 점](lessons/verify.md): 완료 판정을 고치며 겪은 문제와 원인, 잰 수, 검사를 고칠 때와 시험을 쓸 때 지킬 것

## 결정 기록 (왜 그렇게 골랐나)

| 문서 | 언제 읽나 |
|---|---|
| [0001 리뷰 기록 파일 이름은 cross-review.md 그대로 둔다](../adr/0001-review-record-file-name.md) | Read when you wonder why reviews are still recorded in cross-review.md, or want to rename it. |
| [0002 자율 작업의 머지 검토자 수는 사람이 승인한 범위에서 정한다](../adr/0002-autonomous-review-count-from-range.md) | Read when you wonder why autonomous work no longer needs three or five reviewers to merge, or want to change the reviewer count rule. |
| [0003 문서를 읽었는지는 세션 대화 기록으로 판단한다](../adr/0003-docs-read-from-transcript.md) | Read when you wonder why the docs guard reads the Claude Code transcript instead of keeping its own read records, or when Claude Code's transcript format changes. |
| [0004 같은 실패 연속 횟수는 verify 증거에서 센다](../adr/0004-same-failure-count-from-evidence.md) | Read when you wonder why the same-failure STOP is counted from .pmaster/evidence results and not from attempts.json or the mistake log, or want to change how it is counted. |
| [0005 /pmx-status는 프롬프트 hook이 모델 없이 답한다](../adr/0005-status-answered-by-prompt-hook.md) | Read when you wonder why /pmx-status is answered by the prompt hook without the model and why the session-start summary comes from skills-hook.mjs, or want to move them into hooks of their own. |
| [0006 작업 단계는 기록에서 계산한다](../adr/0006-stage-from-records.md) | Read when you wonder how /pmx-status and resume compute the stage of a task, why pmx-run records a judge line, or want to change a stage rule. |
| [0007 보호 파일 변경은 Claude Code 허락 창으로 묻고 승인 기록을 두지 않는다](../adr/0007-protected-edits-asked-in-claude-code-prompt.md) | Read when you wonder why a protected file edit goes to Claude Code's permission prompt and no approval record is kept, or want to change how protected changes are approved. |
| [0008 다른 브랜치의 진행 중 작업은 hook이 남긴 기록으로 찾는다](../adr/0008-active-task-record.md) | Read when you wonder how /pmx-status and resume find a task on another branch, why the prompt hook writes a record in the git folder, or why stage-from-structured-records and model-free resume phrases were kept as they are. |
| [0009 연결된 프로젝트는 pmaster 파일마다 지문을 남긴 기록으로 업데이트한다](../adr/0009-update-record.md) | Read when you wonder why connected projects keep .pmaster/installed.json with a hash per pmaster file, why it is force-added to git, or want to change how pmx-update tells a project's own change from pmaster's. |
| [0010 pmaster 업데이트 반영은 새 버전 코드가 하고, 사람은 허락 창에서 승인한다](../adr/0010-update-apply-asked-in-prompt.md) | Read when you wonder why applying a pmaster update needs the preview's digest and Claude Code's permission prompt, why the update code comes from the new release, or want to change who may apply an update. |
| [0011 pmaster 업데이트 반영은 사람이 자기 터미널에서 한다](../adr/0011-update-applied-in-persons-terminal.md) | Read when you wonder why a pmaster update is applied by a person in their own terminal and not through Claude Code's permission prompt, or want to change who may apply an update. |
| [0012 릴리스 태그는 프로젝트에 등록된 열쇠의 서명이어야 한다](../adr/0012-release-tags-signed-by-registered-key.md) | Read when you wonder why pmx-update checks a release tag's signature only once a key is registered, where the trusted keys live, or want to change the signing policy. |
| [0013 pmx-init 프로젝트의 .gitignore도 pmaster 블록을 가진다](../adr/0013-gitignore-block-in-init-projects.md) | Read when you wonder why a pmx-init project's .gitignore has a pmaster block, how projects made before it get one, or want to change what the block holds. |
| [0014 기준 내용은 옛 릴리스의 자기 planner가 낸다](../adr/0014-old-release-plans-itself.md) | Read when you wonder why pmx-update runs an older release's own planner in a child process, what --dump-plan promises to later releases, or which commits may be run. |
| [0015 pull request를 쓰는 프로젝트는 CI가 판정한다](../adr/0015-ci-judges-pull-requests.md) | Read when you wonder why projects with pull requests have no judge agent, why the CI job "Verify (base checks)" is not a required check, or want to change who gives the completion verdict. |
| [0016 출력 없는 실패는 따로, 두 배 상한으로 센다](../adr/0016-no-output-failure-counted-apart.md) | Read when you wonder why a failure that prints nothing has the signature "<name>: no output", stops only at twice maxSameFailure and makes no mistake-log line, or want to change how such failures are counted. |
| [0017 이슈·PR·릴리즈 템플릿은 pmaster가 계속 관리한다](../adr/0017-github-templates-stay-managed.md) | Read when you wonder why the issue, pull request and release templates in .github/ stay managed by pmaster over updates, how a project's own template is told apart, or want to change who owns them. |
| [0018 CI가 판정하는 곳에서는 전체 검사를 되풀이하지 않는다](../adr/0018-ci-instead-of-repeated-checks.md) | Read when you wonder why autonomous work runs no frozen checks where CI judges, does not wait for main's CI, merges very small changes without a reviewer, or why the Stop hook runs no verify in those projects. |
| [0019 전체 테스트가 통과시킨 완료 기준은 다시 돌리지 않는다](../adr/0019-suite-results-reused-for-acceptance.md) | Read when you wonder why an acceptance item in pmaster says it used the test suite's result, when verify runs it anyway, or why the example-domain and pmx-init checks are in projects.yml. |
| [0020 재개는 봉인한 상태로만 이어 간다](../adr/0020-resume-from-sealed-state.md) | Read when you wonder why /pmx-auto resume does not trust run.json, why the runner pushes a hash to refs/pmx-auto/ at each save, why a run without that record cannot be resumed, or want to change what a resume checks. |
| [0021 구독 중인 Codex에는 사람이 답한 뒤에만 코드를 보낸다](../adr/0021-code-to-openai-after-persons-answer.md) | Read when you wonder why reviews ask before they use the person's Codex, why only the hook saves that answer, what Codex may read during a review, or want to add another AI as a reviewer. |
| [0022 검토자는 기본 1명이고 위험한 작업만 2~3명이다](../adr/0022-one-reviewer-by-default.md) | Read when you wonder why one reviewer looks at a change by default, why risky work gets two or three, how risky work is told, or want to change the reviewer count rule. |
| [0023 자율 작업은 커밋을 따로 만든 저장소에서 판정한다](../adr/0023-judged-in-a-repository-of-its-own.md) | Read when you wonder why autonomous work judges commits in a repository of its own, why the checks and reviewers have no git worktree, why a shallow or partial clone cannot be used, or want to change where the runner reads a commit. |
| [0025 guard는 명령을 두 번 읽는다](../adr/0025-guard-reads-commands-twice.md) | Read when you wonder why the guard reads every shell command twice, which grouped or wrapped forms it still cannot read, or want to change how it parses commands. |
| [0026 설정 화면 도구는 저장소에 사본으로 둔다](../adr/0026-wizard-screen-tool-kept-as-copy.md) | Read when you wonder why the pmx-init wizard's screen tool (@clack/core) is a copy in scripts/lib/install/screen/vendor/ and not a dependency, or want to update or replace it. |
| [0027 한 실행기가 겹치지 않는 작업을 함께 만들고 하나씩 머지한다](../adr/0027-one-runner-several-leaders.md) | Read when you wonder why autonomous work makes at most two tasks at the same time in one runner, how it tells which tasks overlap, why merges keep their turn, why nobody is held when the shared .git changed, or why the runner reaches origin from a repository of its own. |
| [0028 Next.js 앱에서는 지침을 경로로 고르지 않고 모두 읽는다](../adr/0028-nextjs-reads-every-guide.md) | Read when you wonder why be-feat and fe-feat always read the backend, security and frontend guides in a Next.js app, why there is no setting that picks guides by file path, or want to add one. |
| [0029 설치 기록의 지문에 `sha256:`을 붙여 적는다](../adr/0029-record-hashes-named-sha256.md) | Read when you wonder why the hashes in .pmaster/installed.json start with sha256:, why the secret check has no exception for that file, or want to change how the record is written. |
| [0030 서비스 위키는 종류별 폴더와 목차 하나로 둔다](../adr/0030-wiki-by-kind-of-page.md) | Read when you wonder why the service wiki has a folder per kind of page, why the docs index moved to docs/wiki/index.md, why an update stops at a project's own docs/wiki/, or want to change any of these. |
| [0031 받은 문서의 원본은 git에 올리지 않고, 승인받은 계획대로만 위키에 쓴다](../adr/0031-raw-documents-stay-out-of-git.md) | Read when you wonder why docs/raw/ is ignored by git, why some projects do not get that rule, why pmx-wiki writes without an intent and acceptance items, or want to change any of these. |
| [0032 자율 작업은 바뀐 git 설정을 되돌리고 계속한다](../adr/0032-changed-git-settings-are-put-back.md) | Read when you wonder why autonomous work puts changed git settings back and goes on, why a changed mark (git replace, grafts, attributes, shallow) still stops the run, why leaders have no .git of their own, or want to change either. |
| [0033 자율 작업은 main 보호 규칙 없이도 시작하고, 이 컴퓨터에서 검사한 변경은 CI를 기다리지 않는다](../adr/0033-main-rule-optional-and-ci-not-awaited.md) | Read when you wonder why autonomous work starts without a protection rule on main, merges while the pull request's CI still runs, reads main's CI by the names of its checks, or want to change any of these. |
| [0040 Next.js 새 프로젝트는 화면과 서버를 폴더로 나누고 파일 이름으로 역할을 말한다](../adr/0040-nextjs-screens-and-server-apart.md) | Read when you wonder why a new Next.js project has components/, server/, schemas/ and lib/ instead of features/, platform/ and shared/, why there is no index.ts, why both lint and server-only guard the server code, or want to change that structure. |
| [0041 자율 작업 세션의 git은 이 컴퓨터의 저장소에만 닿는다](../adr/0041-session-git-reaches-only-this-computer.md) | Read when you wonder why git in the sessions of autonomous work cannot fetch or push over the network, why public repositories are refused too, what this does not stop, or want to change any of these. |
| [0042 guard는 주석을 셸처럼 건너뛰는 읽기를 하나 더 한다](../adr/0042-guard-reads-comments-as-the-shell.md) | Read when you wonder why the guard reads a command a third time, how it tells a comment or the end of a $( … ) apart, or want to drop one of the readings. |
| [0043 다른 명령을 실행하는 도구는 표 하나로 읽는다](../adr/0043-one-table-of-tools-that-run-a-command.md) | Read when you wonder how the guard reads the command behind timeout, xargs or find -exec, which such tools it does not read, or want to add one. |
| [0044 새로 겹친 작업 번호만 실패시키고, 전부터 있던 것은 알린다](../adr/0044-new-duplicate-task-numbers-fail.md) | Read when you wonder why verify fails on a task number used twice only when this change made it so, why scripts/land --ci looks at TASKS.md merged with the latest base, or want every duplicate to fail. |
| [0045 따로 배포하는 앱마다 역할 이름의 폴더 하나를 두고, 설정에 앱 목록으로 적는다](../adr/0045-one-folder-per-deployed-app.md) | Read when you wonder why a new project's folders are named after their role (web/, mobile/, backend/), why a web-only project keeps its server inside web/, or why apps are a list in workflow.config.json, or want to add a stack or platform. |
| [0046 패키지 관리자는 실행하는 하위 명령일 때만 앞에 붙는 도구로 읽는다](../adr/0046-package-runners-read-by-their-subcommand.md) | Read when you wonder how the guard reads the command behind npm exec, pnpm dlx, yarn or bunx, why a version after a name is dropped, which deploys still pass, or want to add a package manager. |
| [0047 위험한 작업은 둘째 자리가 보안부터 보고, 그 자리는 Claude가 맡는다](../adr/0047-security-leads-the-second-seat.md) | Read when you wonder why security leads the second review seat for risky work, why an outside model never holds that seat, why two-seat code reviews keep Codex's seat, or want to change who looks at what. |
| [0048 앱 목록 `apps`는 `stack`을 대신하고, 옛 프로젝트의 설정은 바꾸지 않는다](../adr/0048-apps-takes-the-place-of-stack.md) | Read when you wonder why workflow.config.json may not have both apps and stack, why an update does not write apps into an older project, or want to add a tool that moves projects to the list. |
| [0049 디자인 페이지는 맨 위 `design/` 한 곳에 둔다](../adr/0049-one-design-folder-at-the-top.md) | Read when you wonder why design pages are in design/ at the top and not inside a screen app, or why an older project keeps frontend/design/. |
| [0050 사람이 친 말을 자율 작업의 승인으로 보고, 누가 쳤는지는 대화 기록으로 확인한다](../adr/0050-a-persons-words-start-autonomous-work.md) | Read when you wonder why a sentence a person types starts autonomous work without a button, why Claude Code's transcript is trusted for who typed it, or want to change either. |
| [0051 디자인은 서비스 전체의 캔버스 하나에 그리고, 화면마다 파일을 둔다](../adr/0051-one-design-canvas-with-a-file-per-screen.md) | Read when you wonder why the design canvas is one page with a file per screen in iframes, why its frame lives in the design-sync skill, or why older design pages were not moved. |
| [0052 새 시안은 작업을 끝낼 때 명령으로 지금 화면이 되고, 코드와 같은 PR로 머지된다](../adr/0052-drafts-become-current-with-the-code.md) | Read when you wonder why a design draft becomes the current screen through a command on the task's branch, why it needs that task's approval line, or why small features may change a current screen without one. |
| [0053 디자인을 승인하기 전에는 화면 코드를 막고, 승인 줄에 시안의 지문을 적는다](../adr/0053-design-approval-carries-a-key-of-the-drafts.md) | Read when you wonder why screen code is blocked until the design is approved, why the approval line has a key of the drafts, or why autonomous work approves its own design. |
| [0054 AI가 어디까지 해도 되는지 질문 하나로 정한다](../adr/0054-one-question-for-how-far-the-ai-may-go.md) | Read when you wonder why one question sets the commit, push and merge settings, why the setting names stayed, or why the AI cannot answer it or open it for the person. |
| [0055 CI는 전체 스크립트 테스트를 4대로 나눠 한 번만 돌린다](../adr/0055-ci-shares-the-script-tests-over-four-machines.md) | Read when you wonder why pmaster's CI runs the script tests in four jobs, why verify says it did not run the suite or that it did not use the parts, or why a new commit stops the CI of the one before it. |
| [0056 GitHub에 올리고 보호하는 것은 사람이 치는 명령 하나로 한다](../adr/0056-one-command-puts-a-project-on-github.md) | Read when you wonder why scripts/pmx-config github scans before it makes a repository, why it leaves most rules alone, or why the guard refuses gh repo create whatever git.autoPush says. |
| [0057 CI는 테스트 파일을 걸린 시간으로 나누고, 긴 파일 하나는 둘이 나눠 돌린다](../adr/0057-ci-shares-test-files-by-how-long-they-take.md) | Read when you wonder how pmaster's CI decides which machine runs which test file, how to bring scripts/test/file-times.json up to date, or why auto-handover-work-2.test.mjs only imports another test file. |
| [0058 새 프로젝트는 고른 폴더 구조의 지침과 검사만 받는다](../adr/0058-a-project-gets-only-the-folder-structure-it-picked.md) | Read when you wonder why the folder structure is in "apps", why a project has the guides of one structure only, or how pmaster keeps the layered guides and code without a second copy. |
| [0059 Next.js의 데이터베이스는 레포지토리와 server/auth만 가져오고, 액션은 route.ts와 같은 규칙을 받는다](../adr/0059-nextjs-database-only-through-repositories.md) | Read when you wonder why in a new Next.js project only repositories and server/auth may import server/db, why a service may not open a transaction itself, why an action may import only what route.ts may, or want to loosen either. |
| [0060 핵심과 연결 분리 구조에서 핵심은 허용한 것만 가져다 쓴다](../adr/0060-core-apart-from-its-links.md) | Read when you wonder what the core of a hexagonal project may import and why, why ErrorCode has no HTTP status there, or why it has a JPA entity apart from the domain class. |
| [0061 pmaster 사용법은 서비스 위키와 따로 docs/pmaster/에, 프로젝트의 언어 하나로 둔다](../adr/0061-usage-docs-apart-from-the-service-wiki.md) | Read when you wonder why how to use pmaster is in docs/pmaster/ and not in the service wiki, why a project gets it in one language and as a copy, or want to move it. |
| [0062 배포와 패치는 그 도구가 읽는 대로 읽고, 애매하면 두 가지로 읽는다](../adr/0062-patches-and-deploys-read-as-the-tool-reads-them.md) | Read when you wonder which deploy and publish commands the guard stops, how it reads a patch given from another folder or from a pipe, why an option before a subcommand is read two ways, or want to add a deploy tool. |
| [0063 자율 작업은 모든 단계의 앞뒤를 견주고, 재개할 때 origin이 그대로인지 먼저 본다](../adr/0063-every-step-is-compared-and-a-resume-checks-origin.md) | Read when you wonder why autonomous work compares the shared git settings and .git/hooks around every step and not only around a leader, why an install that turns on git hooks is no problem, why a resume is refused when origin or the login settings of the repository differ, or want to change any of these. |
| [0064 실패 서명의 테스트 이름은 테스트 도구의 보고서에서 읽는다](../adr/0064-failure-signature-from-test-reports.md) | Read when you wonder why a failure signature holds a test's file and name with its numbers, why verify passes PMX_TEST_REPORTS to every command, or want to change how failed tests are named. |
| [0065 끝난 기능·버그 작업은 고친 위키 페이지나 이유를 기록하고, scripts/verify가 검사한다](../adr/0065-finished-tasks-record-their-wiki-pages.md) | Read when you wonder why scripts/verify, not check:docs, asks a finished feature or bug for its wiki line, why a task line without a kind is only a note, or want to accept other places or judge the reason. |
| [0066 위키 점검은 명령이 세고 AI가 견주며, 끊어진 링크만 막는다](../adr/0066-wiki-check-counts-and-ai-compares.md) | Read when you wonder why a broken wiki link fails check:docs while a stale page is only listed, why a page carries a "compared with the code" line with a commit of the base branch, or want to run the wiki check by itself. |
| [0067 Codex도 같은 검사를 거치고, Claude에는 사람이 켠 뒤에만 코드를 보낸다](../adr/0067-codex-runs-the-same-checks.md) | Read when you wonder why Codex goes through the same guard and plan gate, why an edit it would have to ask about is blocked, why verify refuses in a Codex session without a trace, or why Claude reviews there only after a person turns it on. |
| [0068 자율 작업은 자기 이름의 컨테이너만 멈추고 지운다](../adr/0068-autonomous-work-stops-only-its-own-containers.md) | Read when you wonder why autonomous work may stop or delete Docker containers only by a name with its folder's hash, why compose up without that name is blocked too, or why commands inside scripts and data in volumes are not covered. |
| [0069 마지막 답은 끝났는지부터 말하고, 창에서 CI를 기다리지 않는다](../adr/0069-answers-say-done-and-ci-is-not-awaited.md) | Read when you wonder why a last answer starts with three lines, why the window does not wait for CI after a pull request opens, why nobody is asked for the number of reviewers, or why a session start asks GitHub for failed pull requests. |
| [0070 guard가 시간을 넘기면 막는다](../adr/0070-a-guard-out-of-time-blocks.md) | Read when you wonder why a call is refused when the guard hook times out but goes through when it crashes, why the plan and docs hooks let calls through in both, or want to add a second layer behind the guard. |
| [0071 main에 다시 맞춘 뒤 변경이 그대로면 검토를 다시 받지 않는다](../adr/0071-same-patch-is-not-reviewed-again.md) | Read when you wonder why a task of autonomous work that was rebased onto a newer main is merged without a new review, when it is reviewed again after all, or want to change what counts as the same patch. |

## 정책, 용어, 화면, 기획이 있는 곳

| 문서 | 위치 |
|---|---|
| 제품 정책 | [product/PRODUCT.md](../../product/PRODUCT.md) |
| 용어집 (용어와 코드 이름) | product/GLOSSARY.md: 아직 없음. |
| 화면 디자인 (캔버스 index.html 하나. 그 전의 디자인은 기능마다 폴더 하나) | [frontend/design/](../../frontend/design/) |
| 기능별 기획 (기능마다 폴더 하나. 무엇을 왜 만들기로 했나. 끝났는지는 TASKS.md에 있다) | [product/features/](../../product/features/) |
