# 디자인, 기획, 전문 지침의 기획서를 위키로(wiki-plans-guides) intent

- 상태: 자율 작업이 정함 (2026-12-31, 사람 검토 없음)
- 계기: TASKS.md T-249. 나눈 표와 방법은 `product/features/wiki-finished-plans/intent.md`, 큰 그림은 `product/features/service-wiki/intent.md`(hyeonjun 승인, 2026-12-25)

## 한 장 요약
- 무엇·누구: pmaster를 고치는 사람과 AI가 "전문가 지침은 왜 이렇게 짧나", "명령은 어디에 적나", "디자인을 승인하기 전에 무엇이 막히나", "PR 글은 무엇으로 검사하나"를 위키에서 찾는다. 지금은 끝난 기능 10개의 기획서 20개에 흩어져 있고, 지침과 글의 틀을 설명하는 페이지가 없다.
- 동작이 하나 바뀐다: 문서 guard를 켠 모든 프로젝트에서 AI가 `docs/experts/`의 지침을 고치기 전에도 관련 문서를 읽어야 한다. 읽을 것이 늘 뿐 막던 것이 풀리지 않는다.
- 성공 기준: `acceptance.json` 3개. 만든 쪽이 아닌 검토자가 대조한 뒤에만 원본을 지운다.
- 결정표: 옮기는 것, 옮기지 않는 것, 고치지 않은 빈틈을 적는 법은 T-143과 같다.
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

| 페이지 (`docs/wiki/`) | 담는 것 | `paths` |
|---|---|---|
| `architecture/guides.md` (새로) | 전문가 지침, 서비스 맞춤 문장, 스택마다의 규칙과 명령, 영어로만 쓰는 문서 | `docs/experts/**`, `backend/AGENTS.md`, `pmx-fit`·`be-feat`·`fe-feat` 스킬, `scripts/check-docs.mjs` |
| `architecture/writing-templates.md` (새로) | 이슈, PR, 릴리즈 글의 틀과 PR 글 검사 | `scripts/lib/pr-body.mjs`, `scripts/lib/install/github/**` |
| `architecture/design-canvas.md`, `architecture/pmx-update-safety.md` | 빠진 것과 원본 표시만 더함 | 그대로 |
| `decisions/design-and-guides.md` (새로) | 고른 것, 버린 것, 이유, 정한 쪽 | 없음 |
| `lessons/design-and-guides.md` (새로) | 겪은 일, 잰 수, 고칠 때와 시험을 쓸 때 배운 것 | 없음 |

- 원본의 모든 줄에 옮긴 곳이나 옮기지 않은 이유를 `moved.md`에 적는다. 원본은 커밋 6eb4f2fb의 것이다.
- 지금 동작은 원본이 아니라 코드를 보고 적는다.
- docs guard가 `docs/experts/`의 지침을 고치기 전에도 문서를 요구하게 한다(`scripts/lib/docs-index.mjs`의 `FREE`에서 이 폴더만 뺌). 기준 `read-before-change`가 이것을 약속하는데, 지금은 `docs/`의 파일에는 아무것도 요구하지 않아 페이지의 `paths`에 적어도 소용이 없다. 위키 페이지, 결정 기록, `docs/reference-code/`, `product/`는 전처럼 읽지 않고 고친다. 문서 guard를 켠 프로젝트에서는 진행 중인 기능의 `intent.md`, `acceptance.json`, `progress.md`도 함께 읽게 된다(다른 코드와 같음). `guides.md`는 pmaster에만 있고 설치되지 않으므로, 다른 프로젝트에서는 이 기능 문서만 더 읽는다. 읽을 것이 늘 뿐 줄지 않는다.
- 기획서가 아닌 파일: `stack-neutral-guidance/rule-map.md`는 테스트가 읽으므로 남긴다. `design-canvas/mockup.html`, `expert-guides/drafts/`, `expert-guides/comparison/`은 지운다. 읽는 테스트와 문서가 없고, 앞의 둘은 만들어진 캔버스와 `pmx-fit`이 대신하며, 비교의 결과는 배운 점에 적는다.

## 범위 밖
- 디자인 캔버스, 지침의 글, 글의 틀의 동작을 바꾸기(지침을 고치기 전에 읽는 문서만 위처럼 바뀜)
- `docs/reference-code/`를 고칠 때도 읽게 하기, `paths`가 아무 파일에도 듣지 않으면 `check:docs`가 알리게 하기

## 용어
없음

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 지침과 글의 틀을 두 페이지로 나눔 (추정): 고치는 코드와 읽는 때가 다름
- 디자인 단계를 묻지 않는 것은 디자인 캔버스 페이지에 적음 (추정): 설치 화면 전체의 페이지는 T-250이 씀
- 느슨해진 점을 적는 법은 새 버전 가져오기의 안전장치 페이지에 더함 (추정): 그 줄을 읽는 코드의 페이지임
- `docs/experts/`만 뺌 (추정): AI의 행동을 정하는 글이라 코드에 가깝고, plan gate도 이미 코드처럼 막음

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음 (지운 문서는 git 기록에서 되살릴 수 있음)
