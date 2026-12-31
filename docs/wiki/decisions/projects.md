---
description: 새 프로젝트, 기존 프로젝트 연결, 앱 목록, .env, AI에게 맡기는 단계, GitHub, Next.js 구조에서 무엇을 왜 골랐고, 무엇을 버렸고, 누가 정했나
---
# 새 프로젝트, 연결, 앱, 스택, GitHub에 관한 결정

지금 동작은 [새 프로젝트](../architecture/new-project.md), [연결](../architecture/adopt.md), [앱 목록](../architecture/app-list.md), [`.env` 파일](../architecture/env-files.md), [맡기는 단계](../architecture/ai-level.md), [GitHub에 올리기](../architecture/github-setup.md), [Next.js 구조](../architecture/nextjs-structure.md)에 있다. 겪은 일은 [배운 점](../lessons/projects.md)에 있다.

"AI"는 AI가 정했고(자율 작업도) **사람이 따로 검토하지 않은** 결정이다. "AI, 기획 승인"은 AI가 정해 기획서에 적었고 사람이 그 기획을 승인한 것이다. "지휘 세션"은 사용자가 맡긴 AI 세션이다. 결정 기록이 있는 것은 여기에 되풀이하지 않는다.

## 설정 화면 (T-101)

| 결정 | 이유 | 버린 방법 | 정한 쪽 |
|---|---|---|---|
| 화면 모양은 써 본 시안대로, 차례는 언어, 이름, 규모, 구성, 스택, 폴더 구조, 나머지 | 몇 개가 남았고 고르면 무엇이 달라지는지 보여야 함 | 글자만 있는 옛 화면 | hyeonjun, 2026-12-23 |
| 화면 도구는 사본으로 둠 | [0026](../../adr/0026-wizard-screen-tool-kept-as-copy.md) | 의존성 | hyeonjun, 2026-12-23 |
| 아직 없는 것은 "준비 중"으로 보이고 고를 수 없음 | 고를 수 있는데 동작하지 않으면 안 됨 | | AI, 기획 승인 |
| 뒤로 가기는 ←만 | 백스페이스를 누르고 있으면 앞 질문으로 넘어감 | 백스페이스도 | AI 검토의 지적, hyeonjun이 써 보고 승인 |
| Esc는 아무것도 만들지 않음, `NO_COLOR`는 색만 끔, 규모에 따라 추천 | | | AI, 기획 승인 |

## 새 프로젝트의 첫 커밋 (T-155, AI, 2026-12-25)

git 이름을 저장소 밖에서 읽지 않고 저장소에만 적힌 값을 뺀다. 밖에서 읽으면 `includeIf`로 폴더마다 이름을 정한 사람이 거절당한다. 테스트를 고치지 않고 `pmx-init`을 고쳤다: 테스트가 본 것이 진짜 버그였다.

## 연결할 때 앱의 것을 건드리지 않기 (T-020, T-022)

| 결정 | 이유 | 버린 방법 | 정한 쪽 |
|---|---|---|---|
| 스키마 검사 패키지(ajv)를 없애고 작은 검사기를 둠. 되돌리기 어려운 결정 | 앱의 `package.json`과 lock을 건드리지 않음 | 앱의 `package.json`에 합치기(처음 고른 것) | 사용자, 2026-12-16 |
| 연결한 앱만 `scripts/`의 pmaster 파일 이름으로 잠금. 되돌리기 어려운 결정 | 앱의 스크립트까지 잠겼음. pmaster와 새 프로젝트의 보호는 줄이지 않음 | 모든 프로젝트에서 이름으로 잠그기 | 사용자, 2026-12-16 |
| 문서와 설정 검사를 바로 실행하는 것은 연결한 앱에서만 | 있던 테스트가 npm 명령으로 실패를 흉내 냄 | 모든 프로젝트에서 | 사용자, 2026-12-16 |
| pmaster의 실행 파일을 자기 폴더로 옮기지 않음 | 이름 목록과 표시가 없어지지만 크고 되돌리기 어려움. 사람이 정할 일로 남김 | 지금 옮기기 | AI |
| 이름 목록은 배열 하나에서 잠금과 CODEOWNERS를 모두 만듦 | 두 곳이 어긋나지 않음 | | AI, 기획 승인 |

## `.env` 파일 (T-022, 2026-12-16)

| 결정 | 이유 | 버린 방법 | 정한 쪽 |
|---|---|---|---|
| `committedEnvFiles`를 `git` 블록 밖에 둠 | `pmx-init --mode`가 그 블록을 다시 씀 | `git` 안 | AI |
| 목록에 있어도 AI는 읽고 쓰고 커밋하지 못함 | 목록은 사람의 커밋을 위한 것 | guard가 목록을 읽기 | 지휘 세션 |
| Claude Code의 Bash는 막지 않음 | 보통 명령이 너무 많이 막힘. 대신 문서에 사실대로 적음 | Bash도 막기 | 지휘 세션, 범위는 AI |
| `.example`이 아닌 `.env.sample`, `.env.template`도 막음 | 규칙이 하나로 남음 | 예시 이름을 더 열기 | 지휘 세션 |
| `.gitleaksignore`와 이어받는 규칙 파일도 보호 | 규칙 파일처럼 검사를 끌 수 있음 | `.gitleaks.toml`만 | AI |

## 앱 목록과 폴더 (T-188, T-207, T-208, T-218)

방향과 되돌리기 어려운 세 가지(설정은 `apps`만, 디자인은 맨 위 한 곳, 옛 프로젝트의 설정은 그대로)는 [0045](../../adr/0045-one-folder-per-deployed-app.md), [0048](../../adr/0048-apps-takes-the-place-of-stack.md), [0049](../../adr/0049-one-design-folder-at-the-top.md)에 있다. PR 셋으로 나눈 것도 hyeonjun이 정했다(2026-12-26).

| 결정 | 이유 | 버린 방법 | 정한 쪽 |
|---|---|---|---|
| 업데이트가 `apps`를 넣지 않고 폴더도 옮기지 않음 | 업데이트는 사람의 설정을 바꾸지 않음 | 업데이트가 넣어 주기 | hyeonjun, 2026-12-27 |
| 검사가 없는 앱은 실패가 아니라 매번 알림 | 테스트가 없는 앱도 연결할 수 있어야 함 | 실패 | AI, 기획 승인 |
| 목록에서 앱을 빼는 것도 알림 | 설정은 사람이 승인해야 바뀌고, 일부러 빼는 길도 있어야 함 | 실패(검토 의견) | AI, 기획 승인 |
| 적은 앱의 폴더가 없으면 실패 | 오타 하나로 검사가 조용히 빠지지 않음 | 알림 | AI, 기획 승인 |
| 스킬은 설정을 해석하지 않고 `apps.mjs`의 출력을 읽음 | 옛 프로젝트의 처리가 한 곳에만 있음 | | AI, 기획 승인 |
| 같은 역할의 앱이 여럿이면 작업의 `files`로 앱을 정하고, 그래도 모르면 물음 | 짐작하지 않음 | | AI, 기획 승인 |
| 참고 문서와 지침의 폴더 이름, `TASKS.md`의 `[frontend]`·`[backend]` 표시는 그대로 | 앱의 자리가 아니라 분야의 이름 | | AI, 기획 승인 |
| 연결의 답 파일에서 `apps`와 `frontend`, `backend`를 함께 받지 않음 | 어긋날 수 있음 | 모두 적고 맞는지 검사 | AI |
| 맨 위 앱의 검사는 `"./"`(모든 파일) | 나중에 생긴 폴더도 봄 | 지금 있는 폴더를 하나씩 적기 | AI |
| 앱은 있는데 명령이 없으면 `checks: []` | 기본 검사가 늘 실패함 | 실패하게 두기 | AI |
| 모르는 스택도 어디에 있든 물음 | 말없이 빠지지 않음 | `frontend/`와 `backend/`만 묻기 | AI |
| 모바일 앱의 `android/`는 묻지 않음 | 그 앱의 일부 | | AI |
| 옛 프로젝트의 CODEOWNERS에 줄을 더하지 않음 | 이미 연결한 프로젝트는 그대로 | 다음 업데이트에서 더하기 | AI |

## Next.js 앱 연결과 지침 (T-065, T-133)

지침을 늘 모두 읽는 까닭은 [0028](../../adr/0028-nextjs-reads-every-guide.md)에 있다.

| 결정 | 이유 | 버린 방법 | 정한 쪽 |
|---|---|---|---|
| 서버 코드가 없는 앱에는 서버 스킬을 미리 넣지 않음 | 맞는 지침만 넣음 | | hyeonjun, 2026-12-24 |
| 앱의 폴더를 옮기지 않음 | | | 상위 기획(hyeonjun 승인) |
| 서버 코드가 있다는 것은 새 설정 없이 나타냄(지금은 앱의 `server` 역할) | 이미 받는 값 | `areas` 설정 | AI, 기획 승인 |
| 서버 코드는 Next.js가 정한 것으로만 찾음 | 폴더 이름은 짐작 | `server/`, `db/`로 짐작 | AI, 기획 승인 |
| 지침 폴더를 두 분야에 복사하지 않고 안내만 고침 | 같은 글이 두 곳에서 달라짐 | 복사 | AI, 2026-12-26 |
| 사용자별 캐시 규칙은 공식 문서보다 엄격함 | 승인된 규칙. 공식 방법을 따르는 기존 앱은 그대로 둬도 됨 | | hyeonjun이 기준을 승인 |

## Next.js의 폴더와 검사 (T-150, T-152)

구조는 [0040](../../adr/0040-nextjs-screens-and-server-apart.md)(hyeonjun), 데이터베이스와 액션의 규칙은 [0059](../../adr/0059-nextjs-database-only-through-repositories.md)(AI)에 있다. 구조는 되돌리기 어렵다: 바꾸면 두 구조를 함께 돌봐야 한다.

| 결정 | 이유 | 버린 방법 | 정한 쪽 |
|---|---|---|---|
| 들어오는 길의 표. `route.ts`는 우리 화면도 쓰는 컨트롤러 | 사용자가 바로잡음 | 다시 읽기만 `route.ts`의 예외로 열기(AI 추천) | hyeonjun, 2026-12-25 |
| 레포지토리는 같은 기능의 서비스만 부름 | 다른 기능의 것은 그 서비스를 거침 | 아무 서비스나 | hyeonjun, 2026-12-25 |
| 정해진 폴더 밖의 코드는 실패 | 거기서 다시 내보내면 다른 검사가 모두 놓침 | | AI, 기획 승인 |
| `'use server'`는 `*-actions.ts`에만, `server` 파일은 `server-only` 필수 | 저장 요청을 받는 자리가 흩어지지 않고 빌드도 막음 | | AI, 기획 승인 |
| 브라우저 도구는 `lib/browser/`, 자동으로 만드는 타입은 `schemas/`, API 클라이언트는 `server/integrations/` | 주소와 열쇠를 아는 코드는 서버에만. 타입은 화면도 써야 함 | | AI, 기획 승인 |
| 다른 폴더는 `@/`로 가져옴 | 어느 폴더인지 바로 보임 | `../../` | AI, 기획 승인 |
| 폴더 이름이 양쪽에서 같은지는 검사하지 않음 | 한쪽만 있는 기능이 있음 | | AI, 기획 승인 |
| 입력 검사 라이브러리를 넣지 않음 | 틀에 입력을 받는 화면이 없음 | | AI, 기획 승인 |
| React + Vite는 `platform`의 이름만 `integrations`로 | | | hyeonjun, 2026-12-25 |
| 액션이 쓰는 역할 없는 도우미는 `lib`, `schemas`나 서비스로 | `route.ts`와 `page.tsx`가 이미 그럼 | | AI, 2026-12-29 |

## 맡기는 단계 (T-145)

[0054](../../adr/0054-one-question-for-how-far-the-ai-may-go.md)에 있다. 질문 하나와 네 단계, 설정 이름을 그대로 두는 것, 그 자리에서 커밋을 묻는 것은 hyeonjun(2026-12-25), 나머지 방법은 AI가 정했다. 거기 없는 것: 설정 화면에서 처음 골라 둔 것은 "명령만 보여 주기"다(지금 기본값과 같은 동작). 예전 방식(`fast`, `team`, `custom`)은 설명만 쉽게 바꾸자는 의견 대신 "직접 정하기" 아래에 남겼다.

## GitHub에 올리기 (T-146)

[0056](../../adr/0056-one-command-puts-a-project-on-github.md)에 있다. 사람이 치는 명령 하나로 하는 것과 공개·비공개만 묻는 것은 hyeonjun(2026-12-25), 방법은 AI가 정했다.

| 결정 | 이유 | 버린 방법 |
|---|---|---|
| Enter는 비공개 | 되돌릴 수 있는 쪽 | |
| 우리 것과 똑같은 규칙은 PR 필수로 바꿈 | 막던 것은 그대로 막고 더해지기만 함 | 누가 걸었는지 모르니 두기(검토 의견) |
| 빈 origin이 공개이거나 남의 것이면 한 번 더 물음 | 방금 만든 것이 아니고 올린 것은 되돌릴 수 없음 | 질문을 하나로 지키기 |
| 한 명령이 만들기와 규칙을 다 함 | hyeonjun이 한 번에 하는 것을 원함. 실패한 뒤 이어 가려면 상태를 봐야 함 | 명령 둘로 나누기, 규칙만 맡기 |

원본: 기획서, 질문, 검토 기록과 진행 기록(커밋 914070dc) `product/features/setup-wizard/`, `product/features/init-identity/`, `product/features/adopt-root-package/`, `product/features/adopt-followup/`, `product/features/app-folders/`, `product/features/app-folders-list/`, `product/features/app-folders-new/`, `product/features/app-folders-connect/`, `product/features/connect-missed-apps/`, `product/features/nextjs-adopt/`, `product/features/nextjs-handoff/`, `product/features/stack-structure/`, `product/features/actions-through-service/`, `product/features/ai-level/`, `product/features/github-setup/`
