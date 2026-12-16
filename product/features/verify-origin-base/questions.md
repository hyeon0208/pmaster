# verify-origin-base: 자율 작업이 정할 질문 (T-014)

배경: `scripts/lib/verify/git.mjs`의 `resolveBase`는 후보를 `[GITHUB_BASE_REF의 origin 쪽], (mergeInto dev면 dev, origin/dev), <기본 브랜치>, origin/<기본 브랜치>` 순으로 보고, 처음 있는 ref와 HEAD의 merge-base를 비교 기준으로 쓴다. 로컬 main이 origin/main보다 뒤(GitHub에서 squash 머지한 뒤 받지 않음)이면 main에 이미 들어간 acceptance 항목이 새 항목으로 보여 red "already passed"로 NOT VERIFIED가 난다(T-008에서 8건). `scripts/lib/status.mjs`는 이미 origin/<base>를 먼저 쓴다. verify, audit-run, prove-check가 같은 `resolveBase`를 쓴다. 네트워크(fetch)는 쓰지 않는다.

## 질문 1. 로컬 기본 브랜치와 origin 쪽이 다를 때 무엇을 고르나

- A. (TASKS.md 작업 줄의 말) 로컬이 origin/<base>의 조상(뒤처짐 또는 같음)일 때만 origin/<base>, 로컬이 앞서거나 갈라졌으면 지금처럼 로컬. 이유: fast 모드에서 사람이 로컬 main에 `merge --ff-only` 하고 아직 push하지 않은 경우(로컬이 앞섬) 그 위에서 딴 브랜치를 origin/main과 견주면 반대로 이미 머지한 것이 새 것으로 보인다.
- B. status.mjs처럼 항상 origin/<base> 먼저. 단순하지만 위의 "로컬이 앞섬" 경우를 깨뜨린다.
- C. 두 ref 각각의 HEAD와의 merge-base 중 더 최근(다른 쪽의 자손)인 것을 고른다. 갈라진 경우도 다루지만 규칙이 덜 뻔하다.

추천: A.

## 질문 2. 같은 규칙을 mergeInto dev의 dev/origin/dev 쌍에도 쓰나

- 추천: 예. 같은 원인(로컬 dev가 뒤처짐)이 같은 거짓 실패를 낸다.

## 질문 3. 둘이 같은 커밋일 때 base 이름

- A의 조상 검사는 같은 커밋도 참이라 base가 `origin/main`으로 기록된다(merge-base는 같음). 결과 기록(result.json의 base)의 이름만 바뀐다. 그대로 둘지, 같으면 로컬 이름을 유지할지.
- 추천: 같은 커밋이면 로컬 이름 유지(지금과 같은 기록, 더 작은 변경).

## 질문 4. 수락 기준(버그, 재현 항목 먼저)

1. 재현: 로컬 main이 뒤처지고 기준이 이미 origin/main에 squash로 들어간 상태에서 origin/main에서 딴 브랜치의 `scripts/verify`가 red "already passed"를 내지 않고 VERIFIED.
2. `resolveBase(dir, "main")`이 로컬 main이 뒤처지면 origin/main과 갈라진 지점을 돌려준다.
3. `resolveBase(dir, "dev")`가 로컬 dev가 뒤처지면 origin/dev를 쓴다.
(로컬이 앞선 경우·origin 없는 경우는 지금도 통과하므로 기준이 아니라 회귀 테스트로 둔다: red 규칙상 새 기준은 지금 실패해야 한다.)

## 정한 것 (2026-12-17, 자율 작업)

다른 검토자 의견(사용자·기술·위험 관점)을 받은 뒤 정했다.

- 질문 1: A. 로컬이 origin/<base>의 조상이고 다른 커밋일 때만 origin 쪽. 앞서거나 갈라졌으면 로컬. `merge-base --is-ancestor`가 1이 아닌 오류로 끝나면 로컬(안전한 쪽). 기술 관점은 C(갈라진 경우도 고침)를 권했으나, 작업 줄의 말·위험 관점(갈라짐은 사람이 정리할 상황, 오래된 base는 더 엄격한 쪽)·더 작은 변경을 따랐다.
- 질문 2: 예, dev/origin/dev 쌍에도 같은 규칙.
- 질문 3: 같은 커밋이면 로컬 이름 유지.
- 질문 4: 기준 3개. 회귀 테스트: 로컬이 앞섬, 갈라짐, origin 없음(기존 테스트), 같은 커밋.
- 범위 밖으로 남김: status.mjs는 계속 origin 먼저(규칙이 다름). guard가 `git update-ref refs/remotes/...`를 막지 않아 에이전트가 origin 추적 ref를 HEAD로 옮기면 비교 범위가 비게 된다(로컬 main을 옮기는 길은 이미 있음; CI는 GITHUB_BASE_REF, judge는 --base로 기준을 받는다). 둘 다 TASKS.md에 적는다.
