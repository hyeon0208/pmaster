# 깊은 폴더의 패키지도 이어 주기 (red-nested-packages) intent

- 상태: 자율 작업이 정함 (2026-12-26, 사람 검토 없음)
- 종류: 버그 (TASKS.md T-153)
- 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-153과 잰 결과로 말할 수 있음.

## 한 장 요약

- 무엇·누구: `scripts/verify`를 쓰는 에이전트와 사람이, 패키지가 없어서 난 실패를 "구현 전에 맞게 실패함"으로 읽지 않는다.
- 성공 기준: ① 어느 깊이의 폴더든 설치된 패키지로 구현 전 확인이 돈다 ② Next.js 앱도 거기서 빌드된다 ③ `npx`가 패키지를 찾지 못해 난 실패는 INCONCLUSIVE다.
- 결정표:

| 항목 | 결정 | 근거 |
|---|---|---|
| 이어 줄 폴더 | 꺼낸 코드의 모든 폴더 가운데 지금 `node_modules`가 있는 곳 | git에 있는 폴더만 보므로 작고, 자리를 정해 두지 않아도 됨 |
| Next.js | `node_modules/next`가 있으면 복사, 나머지는 링크 | 링크는 바로 아래 폴더에서도 `next build`가 거절함(잼) |
| 남은 패키지 없음 | `npx canceled due to missing packages`와 가짜 `tsc` 문구를 도구 문제로 봄 | 잰 것 가운데 알아보지 못한 두 가지 |
| 복사 실패 | 기준을 돌리지 않고 INCONCLUSIVE | 반쪽 설치의 실패는 뜻이 없음 |
| 다른 lockfile | 지금 설치된 것을 씀(전과 같음) | 구현이 패키지를 더하면 늘 다름 |

- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

1. `scripts/lib/verify/red.mjs`: 임시 worktree의 폴더를 끝까지 따라가며(`node_modules`, `.git` 제외) 같은 자리에 지금 `node_modules`가 있으면 이어 준다. git에 있는 링크 폴더는 따라가지 않는다. 커밋하지 않은 기준과 테스트 파일을 넣은 **뒤에** 이어 주어, 그때 생긴 폴더도 받는다. 그 안에 `next`가 있으면 링크 대신 복사한다. 지금 `node_modules`가 링크여도 가리키는 폴더의 내용을 복사한다. 디스크가 되면 copy-on-write로 하고, 실패한 `cp`가 남긴 것은 지우고 다음 방법을 쓴다. 복사는 verify의 명령 실행기(`sh`)로 돌려, 멈춘 복사는 끊기고 verify가 멈추면 함께 끝난다.
2. 복사가 실패하면 그 커밋의 기준은 돌리지 않고 까닭과 함께 INCONCLUSIVE.
3. `scripts/lib/verify/run.mjs`의 도구 문제 목록에 두 문구를 더한다.
4. `CHANGELOG.md`.

## 왜

`linkNodeModules`가 저장소와 바로 아래 폴더만 보아 `templates/frontend/nextjs`, `examples/example-domain/frontend`에는 패키지가 없다. 그러면 어떤 기준이든 거기서 실패하고, 문구를 알아보지 못하면 "맞게 실패함"이 된다: 처음부터 통과하던 기준이 지나간다. 알아보면 INCONCLUSIVE라 끝낼 수 없다.

## 범위 밖

- 지금 폴더에 설치된 것이 낡아 패키지 하나만 없는 경우의 모든 문구.
- 스크립트가 출력을 삼켜 패키지가 없다는 문구가 보이지 않는 경우.
- `scripts/worktree-deps`: lockfile이 있는 정한 자리만 보고 `npm ci`를 하는 다른 일. 복사하는 순서는 같지만 bash 함수 하나를 함께 쓰려면 파일을 새로 나눠야 해서 따로 둔다.
- pnpm workspace처럼 앱의 `node_modules/next`가 그 폴더 밖을 가리키는 설치의 `next build`.
- 패키지가 없는 폴더를 문구 없이 알아보고 알리기: T-163.

## 용어

없음

## 결정

- 한 장 요약의 표와 같고, 기록은 progress.md의 decision 줄.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 복사 제한 시간은 폴더마다 10분 (추정): 기준 하나의 제한과 같음
- 복사는 새 기준이 main에 들어가기 전까지 verify를 돌릴 때마다, 기준을 처음 넣은 커밋마다 한 번씩 함 (추정): copy-on-write가 안 되는 디스크에서는 Next.js 앱 하나에 약 550MB를 잠깐 씀

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음
