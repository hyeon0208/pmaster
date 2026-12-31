---
description: 새 프로젝트 만들기, 기존 프로젝트 연결, .env 보호, Next.js 검사, GitHub 명령을 만들며 겪은 문제와 원인, 고칠 때와 시험을 쓸 때 지킬 것
---
# 새 프로젝트, 연결, 앱, 스택, GitHub에서 배운 점

지금 동작은 [새 프로젝트](../architecture/new-project.md), [연결](../architecture/adopt.md), [앱 목록](../architecture/app-list.md), [`.env` 파일](../architecture/env-files.md), [맡기는 단계](../architecture/ai-level.md), [GitHub에 올리기](../architecture/github-setup.md), [Next.js 구조](../architecture/nextjs-structure.md)에, 고른 이유는 [결정](../decisions/projects.md)에 있다.

## 겪은 일

| 겪은 일 | 원인 | 바꾼 것 | 원본 기능 |
|---|---|---|---|
| 입력이 끊기거나 Ctrl+D를 치면 터미널이 망가짐 | 취소로 치지 않음 | 취소로 다루고, 오류로 끝나도 화면을 되돌림 | `setup-wizard` |
| 만들 폴더에 파일 경로를 넣으면 죽음 | 폴더인지 보기 전에 읽음 | 쓸 수 있는 폴더인지 먼저 보고 다시 물음. 이름을 고칠 때도 같음 | `setup-wizard` |
| git이 지어낸 이름으로 첫 커밋이 만들어짐 | 명령을 실행한 저장소에만 적힌 이름도 셈 | 저장소에만 적힌 값을 뺌 | `init-identity` |
| 앱의 `package.json` 때문에 연결이 거절되고 앱 스크립트 68개가 잠김 | pmaster가 맨 위 폴더를 자기 것으로 봄 | 바깥 패키지를 없애고 이름으로 잠금 | `adopt-root-package` |
| 설정 검사기가 `constructor` 같은 키를 통과시킴 | 물려받은 속성까지 봄 | `Object.hasOwn`으로 봄 | `adopt-root-package` |
| CI에서 패키지 설치 스크립트가 검사 파일을 덮을 수 있음 | 설치가 판정보다 먼저 돎 | 설치 뒤 검사 파일이 그대로인지 봄 | `adopt-root-package` |
| 프로젝트의 규칙이 다른 파일을 이어받으면 비밀 값 검사가 약해짐 | 설정을 한 겹 더 감쌈 | 감싸지 않고 뒤에 덧붙임 | `adopt-followup` |
| 연결한 프로젝트의 `AGENTS.md`가 없는 파일과 명령을 가리킴 | pmaster의 글을 그대로 넣음 | 그 프로젝트에 있는 것만 가리키고 꺼진 검사의 줄은 뺌 | `adopt-followup` |
| `.env` 보호가 보통의 검색과 명령까지 막음 | 넓게 막은 뒤 정상 명령으로 시험하지 않음 | 막지 말아야 할 명령도 시험에 넣음 | `adopt-followup` |
| 견본 앱 넷 모두에서 Next.js를 찾지 못함(2026-12-24) | `frontend/`만 봄 | 추적되는 모든 `package.json`을 봄 | `nextjs-adopt` |
| 스크립트가 물을 것이 사람에게 닿지 않음 | 답 파일을 주면 질문을 보이지 않음 | 답 초안과 함께 stderr로 보이고, 고친 답에도 남은 질문을 보임 | `nextjs-adopt`, `connect-missed-apps` |
| 답을 고치지 않은 프로젝트의 CI도 업데이트에서 바뀔 뻔함(검토에서 찾음) | 새 규칙으로 다시 계획함 | 옛 답은 전과 같은 줄을 만듦 | `nextjs-adopt` |
| 서버만 맡는 npm 앱이 CI에서 설치되지 않음 | 화면이 있는지로 설치를 정함 | 앱 목록과 검사로 정함 | `connect-missed-apps` |
| Spring Boot 앱을 놓치고, 라이브러리는 앱으로 봄 | 빌드 파일의 글자로 앎 | 시작하는 클래스와 켠 플러그인으로 봄 | `connect-missed-apps` |
| workspace의 앱을 엉뚱한 폴더에 설치 | 문서 경로용 glob을 다시 씀 | Node의 `path.matchesGlob`과 `!` 제외. 옛 Node에는 이 함수가 없어 대신할 길도 둠 | `connect-missed-apps` |
| Next.js의 서버 작업에 지침이 안내되지 않음 | 없는 폴더를 말없이 뺌 | 스택으로 폴더를 찾음 | `nextjs-handoff` |
| 정상 import가 막힘: 그림, `instrumentation`, Sentry 설정 | 규칙을 코드 파일만 생각하고 씀 | 자료 파일과 `src` 바로 아래 파일을 엶 | `stack-structure` |
| 그 고침이 `server` 안의 JSON까지 엶 | 넓게 연 규칙 | 연 뒤 `server`를 다시 막음 | `stack-structure` |
| 검사를 돌아가는 길: 모르는 폴더, 깊은 폴더, `.js` 파일, 시험 파일 | 정해진 모양만 봄 | 모르는 폴더는 실패, 이름 끝으로 봄, 같은 규칙을 JS에도 | `stack-structure` |
| 액션이 서비스를 건너뛰어도 통과 | `server` 안이라는 것만 봄 | 들어오는 곳에는 모두 같은 규칙 | `actions-through-service` |
| 실패 글을 따라 하면 다른 규칙에 걸림(기획 검토에서 찾음) | 레포지토리만 말함 | 그 기능의 서비스로 부르라고 말함 | `actions-through-service` |
| 답 파일로 AI가 자동 병합을 켤 수 있음(기획 검토에서 찾음) | 답 파일은 AI가 씀 | 거절함 | `ai-level` |
| 비밀 값 검사가 0개를 검사하고 통과(기획 검토에서 찾음) | 없는 브랜치 이름을 줌 | 커밋 번호로 부름 | `github-setup` |
| `main`만 올라가면 `dev`가 영영 빠짐(기획 검토에서 찾음) | 두 번에 나눠 올림 | 한 번에 올림 | `github-setup` |

## 고칠 때

- 있던 프로젝트가 업데이트를 받으면 무엇이 달라지는지 먼저 본다. 스킬은 새것으로 바뀌는데 앱 폴더의 규칙과 참고 문서는 그대로다. 스킬에 새 자리 이름을 적으면 옛 프로젝트에서 틀린다.
- 옛 버전의 프로젝트가 정말 그 모양인지 그 버전의 파일을 열어 본다. 기억으로 적은 업데이트 기준 하나가 틀렸었다.
- 막는 규칙을 열 때는 같은 자리에서 새 틈이 생겼는지 다시 읽는다.
- 막지 못하는 것은 문서에 사실대로 적는다. 막는다고 적고 막지 않는 것이 더 나쁘다.
- 되돌리지 못하는 일(올리기)은 만들기 전에 검사하고, 검사한 바로 그 커밋을 올린다.
- 명령이 스스로 저장하거나 올리면 입구만이 아니라 그 함수도 AI 세션에서 거절하게 한다.
- 설치 화면의 그림은 언어마다 줄 수가 다르다. 80x24에서 가장 긴 언어로 잰다.

## 시험을 쓸 때

- `node --test`는 맞는 테스트가 0개여도 통과하고 파일도 하나로 센다. 완료 기준의 명령은 이름이 붙은 테스트가 `ok`인지 본다.
- 기준과 실패하는 테스트는 한 커밋에 넣고, **왜** 실패했는지 적는다. 패키지가 없어서 난 실패가 맞는 실패로 보인 적이 있다(지금은 알려진 문구면 INCONCLUSIVE). 터미널이 아니어서 나는 거절처럼 지금도 통과하는 것은 가짜 터미널로 실패를 먼저 보인다.
- 다른 저장소의 설정에 기대는 테스트는 내 폴더에서만 통과할 수 있다. git 이름을 읽는 테스트가 그랬다.
- 예시 코드는 임시 프로젝트에 넣어 정말 빌드한다. 액션 예시 하나가 중간에 끊겨 있었다.
- Vitest는 `server-only`를 찾지 못한다. `next/dist/compiled/server-only/empty.js`로 잇고 `resolve.tsconfigPaths`를 켠다.
- 같은 폴더 안의 가져오기까지 보려면 `eslint-plugin-boundaries`의 `checkInternals`를 켠다.
- 거짓 `gh`로 한 확인은 실제 GitHub의 확인이 아니다. "확인 못 함"으로 적는다.

원본: `product/features/<원본 기능>/`의 기획서, 검토 기록과 진행 기록(커밋 914070dc): `product/features/setup-wizard/`, `product/features/init-identity/`, `product/features/adopt-root-package/`, `product/features/adopt-followup/`, `product/features/nextjs-adopt/`, `product/features/connect-missed-apps/`, `product/features/nextjs-handoff/`, `product/features/stack-structure/`, `product/features/actions-through-service/`, `product/features/ai-level/`, `product/features/github-setup/`
