# 어떤 경로로 불러도 도는 스크립트 (entry-through-link) intent

- 상태: 자율 작업이 정함 (2026-12-23, 사람 검토 없음)
- 계기: TASKS.md T-056. T-048에서 `scripts/prove-check`를 링크가 든 절대 경로로 부르니 아무것도 하지 않고 종료 코드 0으로 끝남.
- 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-056과 T-048 기록(`product/features/cut-with-children/progress.md`)으로 말할 수 있음.

## 한 장 요약

- 무엇·누구: pmaster 스크립트를 부르는 사람과 에이전트가, 링크가 든 경로(macOS의 `/var`·`/tmp`, 링크로 건 폴더)나 빈칸·한글이 든 폴더에서 불러도 실제 경로로 부른 것과 같은 출력과 종료 코드를 받는다.
- 성공 기준: ① 재현을 잡지 못하는 검사를 링크로 건 `scripts/prove-check`로 돌리면 종료 코드 1과 NOT PROVEN이 나오고 proof가 남는다 ② 명령으로 불렸는지 스스로 판정하는 `scripts/`의 모든 `.mjs`(`scripts/test/` 제외)가 링크로 불러도 실제 경로로 부른 것과 같은 출력·종료 코드를 낸다 ③ 빈칸과 한글이 든 폴더에서도 같다.
- 결정표:

| 항목 | 결정 | 근거 |
|---|---|---|
| 판정 방법 | 여섯 곳을 나머지 열세 곳과 같은 한 줄(양쪽 `realpathSync` 비교, 실패하면 false)로 바꿈 | 의견 셋 일치. 이미 쓰는 방법이고 새 파일이 없으며 되돌리기 쉬움. 공통 함수 파일은 guard와 hook이 모두 읽는 파일이 하나 생기고 멀쩡한 파일 열셋을 건드림. `import.meta.main`은 v22.18·v24.2보다 낮은 Node에서 값이 없어 지금과 같은 말없는 0이 남고, 공식 문서가 초기 개발 단계(1.0)로 적음 (선택지: 같은 한 줄 / 공통 함수 / `import.meta.main`) |
| 다시 생기지 않게 | 테스트가 판정이 있는 파일을 스스로 찾아 모두 봄 | 의견 셋 일치. 이름 목록은 다음에 생길 진입점을 놓침. 의견이 단 조건: 찾은 목록에 여섯이 들어 있어야 함, 실제 경로 쪽이 아무 말도 하지 않으면 실패(둘 다 조용한 것을 같다고 하지 않음), `scripts/`의 임시 복사본에서 없는 옵션으로만 부름 (선택지: 스스로 찾기 / 여섯 이름만) |
| 빈칸·한글 폴더 | 이번에 완료 기준으로 넣음 | 의견 셋 일치. 같은 줄로 풀리고, 링크 없이도 `scripts/pmx-auto`가 말없이 끝나는 더 흔할 수 있는 문제 (선택지: 이번에 / TASKS.md에만) |

- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

1. 아래 여섯 파일의 "명령으로 불렸나" 판정을 양쪽의 실제 경로(`realpathSync`)로 견준다: `scripts/lib/prove-check.mjs`, `scripts/lib/mistakes.mjs`, `scripts/lib/cross-review.mjs`, `scripts/lib/pmx-config.mjs`, `scripts/lib/review/main.mjs`, `scripts/lib/auto/main.mjs`. 판정 뒤에 하는 일은 그대로이고, 쓰지 않게 된 import는 지운다.
2. 새 테스트 파일 `scripts/test/entry-points.test.mjs`: `scripts/`에서 이런 판정(`process.argv[1]`, `import.meta.main`)이 있는 `.mjs`를 스스로 찾아(`scripts/test/`는 뺌: 글자로만 든 테스트와 자기 자신이 걸림) 세 가지(실제 경로, 링크, 빈칸·한글 폴더)로 부른 결과를 견준다. 입력이 없으면 조용한 hook 셋(`docs-guard`, `plan-gate`, `auto/hook`)에는 말하게 하는 입력을 준다. 부르는 환경은 실제 저장소와 떼어 놓는다: 현재 폴더와 HOME은 임시 폴더, `PMX_*`는 지우고 `PMX_AUTO_HOME`과 `CLAUDE_PROJECT_DIR`은 임시 폴더(hook은 `CLAUDE_PROJECT_DIR`을 먼저 봄. `docs-index.mjs`는 없는 옵션을 폴더 이름으로 읽어 현재 폴더에 만듦). 견줄 때 글자 경로와 `file://` 경로를 모두 맞춘다.
3. `scripts/test/cut-with-children.test.mjs`의 `proveBin`은 이 문제를 피하려고 실제 경로로 부르고 있다. 피할 까닭이 없어지므로 받은 경로 그대로 부른다(그 위 주석과 쓰지 않게 된 import도 지움).
4. `CHANGELOG.md`에 한 줄.

## 왜

Node는 `import.meta.url`에는 링크를 푼 경로를, `process.argv[1]`에는 부른 그대로의 경로를 준다. 여섯 곳은 둘을 그대로 견주므로 링크가 끼면 "import된 것"으로 보고 아무것도 하지 않은 채 0으로 끝난다. 부른 쪽은 종료 코드 0을 통과로 읽는다. `scripts/prove-check`에서는 증명하지 않은 검사가 증명된 것처럼 보이고, `scripts/pmx-auto stop`은 정지를 기록하지 않았는데 멈춘 것처럼 보인다. 셸 시작기(`scripts/prove-check` 등)도 `cd … && pwd`로 링크를 그대로 넘기므로 함께 겪는다. `auto/main.mjs`는 경로를 URL 글자(`%20`, `%ED…`)로 견주어 링크가 없어도 빈칸이나 한글이 든 폴더에서 같은 일이 난다.

## 범위 밖

- 이미 실제 경로로 견주는 열세 파일의 코드: 고치지 않음(테스트에는 들어감).
- 실행 파일 자체에 건 링크(`~/bin/prove-check` → `scripts/prove-check`): 셸 스크립트가 `~/bin/lib/…`을 찾다가 오류로 끝남. 말없이 통과하지 않으므로 이번 문제가 아님.
- 빈칸·한글 폴더에서 스크립트가 시작된 뒤의 동작(자율 작업 전체 등): 이번에는 시작되는지만 봄.

## 용어

- 진입점: import될 때는 가만히 있고 명령으로 불렸을 때만 일하는 `.mjs`.

## 결정

- 진입점 판정 자체를 없애기(명령만 하는 얇은 파일로 나눔)는 하지 않음: 파일 여섯이 늘고 시작기도 바뀜. 같은 꼴이 또 문제를 내면 그때 봄 (기획 리뷰의 다른 방법).
- 나머지는 한 장 요약의 표와 같고, 기록은 progress.md의 decision 줄.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 시작 화면에서 참고하라고 한 `~/pmaster-runner/t055-t056.patch`는 없어서(폴더째 없음, 같은 이름의 파일도 찾지 못함) 보지 못하고 TASKS.md의 글로 만듦 (추정): 원인과 고칠 곳은 코드에서 모두 확인됨

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음
