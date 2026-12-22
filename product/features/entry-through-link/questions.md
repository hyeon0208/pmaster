# entry-through-link 결정 질문 (scripts/pmx-auto decide, 2026-12-23)

고른 것과 이유는 progress.md의 decision 줄에 있다. 계획 전체는 `product/features/entry-through-link/intent.md`.

배경: `scripts/lib/`의 여러 `.mjs`는 import될 때는 가만히 있고 명령으로 불렸을 때만 일한다. 그 판정 가운데 여섯 곳(`prove-check`, `mistakes`, `cross-review`, `pmx-config`, `review/main`, `auto/main`)이 `import.meta.url`(Node가 링크를 푼 경로)과 `process.argv[1]`(부른 그대로의 경로)을 그대로 견준다. 그래서 링크가 든 경로(macOS의 `/var`, `/tmp`, 링크로 건 홈이나 작업 폴더)로 부르면 아무 출력 없이 종료 코드 0으로 끝난다. `scripts/prove-check`에서는 증명하지 않았는데 통과처럼 보인다. 나머지 열세 곳(`scripts/check-skills.mjs` 포함)은 이미 `realpathSync`로 양쪽의 실제 경로를 견준다(같은 한 줄이 파일마다 있음). `auto/main`은 경로를 URL 글자 그대로 견줘서 링크가 없어도 폴더 이름에 빈칸이나 한글이 있으면 같은 일이 난다.

시작 화면에서 참고하라고 한 `~/pmaster-runner/t055-t056.patch`는 이 컴퓨터에 없다(폴더째 없음). 그래서 그 코드가 어떤 방법을 골랐는지 알 수 없다.

1. **판정 방법**: (a) 여섯 곳을 나머지 열세 곳과 같은 한 줄(양쪽 `realpathSync` 비교, 실패하면 false)로 바꿈(추천. 새 파일이 없고 이미 쓰는 방법이며 되돌리기 쉬움. 같은 줄이 열아홉 곳에 있게 됨) (b) 함수 하나를 새 파일(`scripts/lib/is-main.mjs`)에 두고 여섯 곳만, 또는 열아홉 곳 모두 그것을 씀(중복이 없어지지만 guard·hook·검사가 모두 읽는 새 파일이 생기고, 보호 목록에도 넣어야 하며, 고치지 않아도 되는 열세 파일을 건드림) (c) Node의 `import.meta.main`(한 단어. 공식 문서에 Stability 1.0 Early development, v22.18·v24.2부터. 더 낮은 Node에서는 값이 없어 지금과 똑같이 아무 말 없이 0으로 끝남).
2. **다시 생기지 않게**: (a) 테스트가 `scripts/`에서 이런 판정이 있는 파일을 스스로 찾아, 링크로 부른 결과와 실제 경로로 부른 결과(종료 코드, 출력)가 같은지 봄. 새 진입점도 저절로 들어감(추천) (b) 여섯 파일만 이름으로 적어 봄.
3. **빈칸·한글 폴더에서 `scripts/pmx-auto`가 아무것도 하지 않는 것**: (a) 같은 줄을 고치면 함께 풀리므로 이번에 완료 기준으로 넣음(추천) (b) 작업 제목이 링크이므로 TASKS.md에만 적음.

정정: 물을 때는 이미 맞는 곳을 열두 곳(모두 열여덟)으로 적었다. 의견이 `scripts/check-skills.mjs`를 찾아 열세 곳(모두 열아홉)으로 고쳤다. 답은 셋 모두 1(a), 2(a), 3(a).
