# one-base-rule: 자율 작업이 정할 질문 (T-027)

배경은 같은 폴더 intent.md. 비교 기준은 verify·audit-run·prove-check가 `resolveBase`(`scripts/lib/verify/git.mjs`)로, `/pmx-status`·이어 하기는 `scripts/lib/status.mjs`의 `baseRef`(늘 origin/<base> 먼저)로 고른다. guard(`scripts/lib/guard.mjs` checkGit)는 첫 겹이고 CI·judge·자율 작업 실행기가 마지막 판정을 한다.

## 질문 1. 하나로 할 규칙
- A(추천): T-014에서 정한 verify의 규칙을 status도 씀. 로컬이 origin 쪽보다 뒤일 때만 origin, 앞서거나 갈라지거나 같으면 로컬. status가 `resolveBase`를 부르고 자기 규칙은 지운다.
- B: verify를 status처럼 늘 origin 먼저로. T-014의 결정과 테스트 세 개(앞섬·갈라짐·같음)를 뒤집어야 하고, 로컬에서 합치고 push하지 않은 기준이 새 것으로 보인다.

## 질문 2. `origin/main`이라는 태그·로컬 브랜치가 추적 ref를 가리는 길
- A(추천): `resolveBase`가 `refs/remotes/origin/…`·`refs/heads/…` 전체 이름으로 읽음. 보이는 이름(`origin/main`)은 그대로.
- B: guard가 그런 이름의 태그·브랜치 만들기를 막음. 만드는 명령이 많아 빠뜨리기 쉽다.
- C: 이번에 하지 않음.

## 질문 3. guard가 막을 git 명령
- A(추천): 확인한 길을 모두: `update-ref`의 대상이 refs/remotes/(대소문자 무시, `-d` 포함)이거나 `--stdin`(볼 수 없음), `symbolic-ref`로 refs/remotes/를 쓰거나 가리키게 함, `fetch`·`pull`의 refspec·`--refmap` 도착지가 remotes/, `fetch --stdin`, `push`의 도착지가 remotes/ 또는 origin/, `remote set-url|rename|remove|rm|set-head origin`(`set-head --auto`는 엶), `branch -r -d origin/…`, git 설정 `remote.<이름>.fetch`(쓰기와 `-c`). 계획 검토가 더한 것: `remote add --mirror`, `remote set-branches origin`, `fast-import`, `config --remove-section|--rename-section remote.<이름>`.
- B: 작업 줄에 적힌 `git update-ref refs/remotes/...`만. 남은 길로 같은 일을 그대로 할 수 있다.
- 열어 두는 것: `git fetch [origin [main]] [--prune]`, `git pull --ff-only`, `git remote -v`·`get-url`·`add`, 읽기(`symbolic-ref refs/remotes/origin/HEAD`, `rev-parse`, `for-each-ref`), `update-ref refs/heads/x origin/main`, `git branch -d x`, `git branch -r`.

## 질문 4. 로컬 main·dev를 옮기는 길도 막나
- A(추천): 아니오. 평소 쓰는 명령(`git pull --ff-only`, `git fetch origin main:main`)과 겹치고 작업 줄이 "이미 있음"이라고 적은 범위 밖.
- B: 예.

## 질문 5. 수락 기준(버그, 재현 먼저, 지금 모두 실패)
1. `status-local-ahead`: 로컬 main이 앞서고 거기서 작업이 완료로 합쳐졌으면 `/pmx-status`가 대기 작업으로 보이지 않음.
2. `status-default-branch`: mergeInto가 dev인데 dev가 없으면 status도 기본 브랜치로 견줌.
3. `base-not-shadowed`: `origin/main` 태그·브랜치를 HEAD에 만들어도 resolveBase의 merge-base가 그대로.
4. `guard-tracking-refs`: ref를 직접 쓰는 명령(update-ref, symbolic-ref, fetch·pull·push의 도착지, branch -r -d)을 막음.
5. `guard-tracking-source`: 출처를 바꾸는 명령(remote set-url·rename·remove·set-head, remote.*.fetch 설정)을 막음.

기준 4·5의 테스트는 열어 두는 명령이 막히지 않는 것도 함께 본다(전부 막는 구현이 통과하지 않게). T-014의 규칙(뒤처짐 → origin)은 지금도 통과하므로 회귀 테스트로 둔다.

## 질문 6. 로컬 main과 origin/main이 갈라졌을 때 status의 "이미 합쳐졌나"
로컬 main에 push하지 않은 커밋이 있고 GitHub에서 작업이 squash로 합쳐지면, 지금 status는 origin을 보고 합쳐짐으로 안다. 질문 1의 A로 바꾸면 로컬을 골라 "대기"로 잘못 보인다(계획 검토의 지적).
- A: 받아들이고 적어 둔다.
- B(추천): 견주는 기준은 `resolveBase` 하나로 두고, "작업이 이미 합쳐졌나"(base의 TASKS.md가 완료로 적음)만 로컬과 origin 쪽 어느 하나라도 완료면 합쳐진 것으로 본다. 앞섬·뒤처짐·갈라짐을 모두 맞게 본다.

## 정한 것 (2026-12-19, 자율 작업)

계획 검토 1명과 사용자·기술·위험 의견을 받은 뒤 정했다.
- 질문 1: A. status의 새 기준 판단(hasRed)은 verify처럼 merge-base와, "이미 합쳐졌나"는 기준 브랜치의 끝과 견준다.
- 질문 2: A. `resolveBase`가 전체 이름 `ref`도 돌려주고 status는 그것을 쓴다. `origin/HEAD`도 `--short` 없이 읽는다(태그가 있으면 `remotes/origin/main`이 나와 기준이 없어짐).
- 질문 3: A에 계획 검토가 더한 것까지. 목록이 완전하다고 적지 않는다(첫 겹).
- 질문 4: A. 남는 위험: 로컬 main을 HEAD로 옮기면 로컬 verify의 비교 범위가 여전히 빈다.
- 질문 5: 다섯 기준, 4·5는 열어 두는 명령도 봄. 갈라짐은 지금 통과하므로 회귀 테스트.
- 질문 6: B, 갈라졌을 때만 양쪽을 보고 activeTask와 elsewhere에 함께. 로컬이 뒤처졌으면 origin만 본다(GitHub에서 되돌린 작업이 옛 로컬 때문에 완료로 보이지 않게). 보이는 글에만 쓰고 verify·audit·머지 판단에는 쓰지 않는다.
- 실행기(`scripts/lib/auto/`)의 짧은 이름 `origin/main`: 기술·위험 의견은 먼저 고치라고 했다. 이 작업 줄(status·verify·guard) 밖이고 머지 관문을 바꾸는 일이라 자기 테스트와 검토가 필요해, TASKS.md T-037에 먼저 할 것으로 남긴다.
