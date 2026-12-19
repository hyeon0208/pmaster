# one-base-rule intent

## 한 장 요약
- 무엇·누구: pmaster를 쓰는 사람과 AI가 `/pmx-status`와 `scripts/verify`에서 같은 기준 브랜치로 견준 결과를 보고, AI가 origin 추적 ref를 옮겨 비교 범위를 비우는 흔한 명령이 막힌다.
- 성공 기준: acceptance.json 5개.
- 결정표: `questions.md`의 "정한 것"
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇
1. 기준 브랜치를 고르는 규칙은 `scripts/lib/verify/git.mjs`의 `resolveBase` 하나다. `scripts/lib/status.mjs`의 자기 규칙(늘 origin/<base> 먼저)을 없애고 그것을 쓴다. T-014에서 정한 규칙(로컬이 origin 쪽보다 뒤일 때만 origin 쪽)은 그대로다.
2. `resolveBase`는 `refs/heads/<이름>`·`refs/remotes/origin/<이름>`을 전체 이름으로 읽는다. `origin/main`이라는 태그나 로컬 브랜치가 진짜 추적 ref를 가리지 못한다.
3. 로컬과 origin 쪽이 갈라졌을 때만, status의 "이미 합쳐졌나"는 양쪽의 TASKS.md를 본다.
4. guard는 진짜 원격에서 받는 것(`git fetch`, `git pull`) 말고 origin 추적 ref나 그 출처를 바꾸는 git 명령을 막는다.

## 왜
- status는 로컬 main이 앞선 때(사람이 로컬에서 합치고 아직 push하지 않음, fast 모드) 이미 합친 작업을 "판정·반영 대기"로 보인다. 또 `git.mergeInto`가 dev인데 dev가 없으면 verify는 기본 브랜치로 견주지만 status는 기준 없음이 된다.
- `refs/remotes/origin/main`이 HEAD로 옮겨지면 merge-base가 HEAD가 되어 verify·audit-run의 비교 범위가 빈다. 임시 저장소에서 확인한 길(2026-12-19): `update-ref`(`refs/REMOTES/…`도, macOS), `fetch . HEAD:refs/remotes/…`·`HEAD:remotes/…`, `fetch --refmap`, `push . HEAD:origin/main`, `remote set-url` 뒤 `fetch`, `remote set-head`(기본 브랜치 이름이 바뀜), `remote rename`·`branch -d -r`(ref가 사라짐), `origin/main`이라는 태그·브랜치(가림).

## 범위 밖
- 로컬 main·dev를 옮기는 길(`git branch -f main`, `git fetch origin main:main`): 사람과 AI가 평소 쓰는 명령이고 전부터 있던 길이다. CI(GITHUB_BASE_REF)와 judge·자율 작업 실행기(`--base`)의 판정은 로컬 main에 기대지 않는다. 남는 위험: 로컬 main을 HEAD로 옮기면 로컬 verify의 비교 범위가 빈다.
- 스크립트 파일·`node -e` 안의 git, 다른 checkout의 `.git` 파일 직접 쓰기, `git replace`: guard는 첫 겹이라 이미 문서화된 한계다.
- `scripts/review`·`scripts/cross-review`·`scripts/pmx-session`이 로컬 `git.mergeInto`를 그대로 쓰는 것과 자율 작업 실행기가 짧은 이름 `origin/main`을 쓰는 것: TASKS.md T-037(실행기 쪽을 먼저).

## 용어
없음

## 결정
`questions.md`의 "정한 것"과 progress.md.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 임시 저장소라도 같은 명령은 막음 (추정): worktree는 ref를 함께 쓰므로 폴더로는 안전을 알 수 없고, 시험은 테스트 파일로 하면 된다.

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 없음
