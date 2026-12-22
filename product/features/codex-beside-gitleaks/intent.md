# 테스트가 이 컴퓨터의 진짜 codex를 부르지 않게 하기 (codex-beside-gitleaks) intent

- 상태: 자율 작업이 정함 (2026-12-23, 사람 검토 없음)
- 종류: 버그 (TASKS.md T-078, 자율 작업 FINAL-FIX)
- 계기: 자율 작업 20261222-170224의 최종 점검이 `9c8573c`에서 NOT VERIFIED. 같은 커밋의 CI는 통과했다.

## 무엇이 잘못됐나

`scripts/test/cross-review.test.mjs`의 "criterion 3: rate limit, …"는 codex가 없는 컴퓨터를 흉내 내려고 PATH를 `/usr/bin:/bin`, node의 폴더, gitleaks의 폴더로 줄인다. codex가 gitleaks와 같은 폴더(macOS Homebrew의 `/opt/homebrew/bin`)에 깔려 있으면 진짜 codex가 불린다. 네트워크와 사용 한도를 쓰고, `codex CLI not installed`가 아닌 답이 와서 테스트가 실패한다. CI에는 codex가 없어 드러나지 않았다.

- 이 컴퓨터에서 재현함: `- codex: codex exit 1: ERROR: You’ve hit your usage limit.`
- 최종 점검의 검토자가 같은 커밋에서 전체 테스트를 돌렸을 때 실제 실패는 이것 하나였다. 최종 점검의 로그는 남지 않아(로그를 남기는 T-054는 이 실행이 시작된 뒤 머지됨) 이것이 그 실패라는 것은 재현에 근거한 판단이다.

## 고침

테스트가 도구의 폴더를 통째로 PATH에 넣지 않고, 필요한 도구(node, gitleaks)만 링크한 임시 폴더를 넣는다. npm으로 깐 codex는 node의 폴더에도 들어갈 수 있어 node도 같이 한다. `scripts/cross-review`는 바꾸지 않는다: 깔린 codex를 부르는 것은 맞는 동작이다.

## 함께 고치는 것

최종 점검의 검토자가 찾은 겹친 작업 번호: T-076이 두 작업(머지된 #97, T-055가 남긴 예정 작업)을 가리켜 예정 작업이 끝난 것으로 읽힌다. 예정 작업을 T-085로 바꾸고 가리키는 곳을 고친다. 머지된 쪽은 커밋과 PR 제목에 번호가 있어 그대로 둔다.

## 범위 밖

- 겹친 번호를 막는 검사: TASKS.md T-086.
- `/usr/bin`에 깔린 codex: 테스트에 git과 bash가 필요해 이 폴더는 뺄 수 없다.
