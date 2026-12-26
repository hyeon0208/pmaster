# Next.js 서버 작업에 지침 안내 (nextjs-handoff) intent

- 상태: 자율 작업이 정함 (2026-12-26, 사람 검토 없음)
- 종류: 버그 (TASKS.md T-133)
- 계기: T-065에서 찾아 따로 남긴 문제.

## 무엇이 잘못됐나

`scripts/pmx-session open`은 새 세션이 먼저 읽을 문서를 `.pmaster/handoff.md`에 적는다. 지침 폴더는 `docs/reference-code/<영역>/<스택>/`으로 찾고, 없는 폴더는 말없이 뺀다. 서버 코드도 Next.js 앱에 있는 프로젝트는 백엔드 스택이 `nextjs`인데, 지침은 `docs/reference-code/frontend/nextjs/` 한 곳에만 있다. 그래서 백엔드만 고치는 작업에는 지침이 하나도 안내되지 않는다.

## 고침

백엔드 스택이 `nextjs`이면 `docs/reference-code/frontend/nextjs/`를 안내한다. `be-feat` 스킬이 읽으라고 하는 폴더와 같다. 화면과 서버를 함께 고치는 작업에는 한 번만 적는다. 다른 스택은 그대로다.

## 범위 밖

- pmaster에 지침이 없는 스택 이름을 쓴 프로젝트에 "지침이 없다"고 알리기.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 폴더 하나를 두 영역에 복사하지 않고 안내만 고침: 같은 지침이 두 곳에 있으면 서로 달라짐

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 없음
