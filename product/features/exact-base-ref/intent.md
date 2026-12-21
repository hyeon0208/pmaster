# 자율 작업과 리뷰가 기준 브랜치를 정확한 이름으로 읽기 (exact-base-ref) intent

- 상태: 자율 작업이 정함 (2026-12-22, 사람 검토 없음)
- 계기: TASKS.md T-037. git은 짧은 이름 `origin/main`·`main`을 같은 이름의 태그(또는 로컬 브랜치)에서 먼저 찾는다. 작업 폴더끼리 ref를 함께 쓰므로 리더가 그런 태그를 만들면 실행기가 견주는 범위가 줄어든다.

## 한 장 요약

- 무엇·누구: `/pmx-auto`로 밤새 일을 맡긴 사람이, 같은 이름의 태그나 브랜치 때문에 검사·검토가 빈 채로 머지되거나 다음 작업이 잘못된 코드에서 시작하는 일을 겪지 않는다. 평소 리뷰를 돌리는 사람은 이미 합쳐진 변경을 다시 보지 않는다.
- 성공 기준: acceptance.json 8개.
- 결정표: 아래 "결정"
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

1. 실행기는 main을 늘 `refs/remotes/origin/main`이라는 전체 이름으로 읽는다: 작업 폴더 만들기, 커밋이 있는지, main에 맞추기, 머지 판정, main CI를 볼 커밋, 최종 검사. 리더에게 주는 충돌 안내의 명령도 전체 이름이다.
2. 한 회차 안에서는 fetch 직후 그 이름을 커밋으로 한 번 바꾸고, 완료 기준 비교, 고정 검사의 `--base`, 검토자 수, 검토자가 받는 diff에 모두 그 커밋을 쓴다. 그 사이 도는 테스트(리더가 쓴 코드)가 ref를 옮겨도 범위가 줄지 않는다. 머지 판정은 다시 fetch해서 읽는다.
3. `scripts/verify`와 `scripts/audit-run`은 `--base <이름>`을 아래 "이름 읽는 순서"로 읽는다.
4. judge는 기준과 판정할 브랜치를 처음에 한 번 전체 이름으로 읽어 커밋으로 바꾸고, 검사 도구 꺼내기·설정 읽기·비교에 모두 그 커밋을 쓴다. 바꾸지 못하면 INCONCLUSIVE다.
5. `scripts/review`·`scripts/cross-review`·`scripts/pmx-session open`은 verify와 같은 규칙(`resolveBase`)으로 기준을 고르고, 명령에는 고른 커밋을 쓴다. 로컬이 origin보다 뒤일 때만 origin 쪽이다. 그래서 `mergeInto`가 dev인데 dev가 없으면 verify처럼 기본 브랜치를 쓴다. 기준을 찾지 못하면 오류로 멈춘다.

이름 읽는 순서 (`--base`):

| 받은 이름 | 읽는 것 |
|---|---|
| `refs/…`, 40자리 커밋 번호, `HEAD…` | 그대로 |
| `origin/x` | `refs/remotes/origin/x`. 없으면 오류 |
| `x` | `refs/heads/x`, 없으면 `refs/remotes/origin/x` |
| 둘 다 없는 `main`·`dev` | 오류. 같은 이름의 태그로 넘어가지 않음 |
| 둘 다 없는 다른 이름(`v1.0`, 짧은 커밋 번호) | 지금처럼 git이 읽는 대로 |

## 왜 (임시 저장소에서 확인, git 2.54.0)

- `git worktree add --detach <폴더> main`은 태그 `main`의 커밋을 꺼낸다. judge가 작업자의 스크립트로 작업자를 판정하게 된다.
- 태그 `origin/main`이 있으면 `git worktree add -b <브랜치> <폴더> origin/main`이 실패한다. 다음 작업이 모두 보류된다.
- 태그가 리더의 커밋을 가리키면 "main이 앞서 나갔나"도 늘 아니라고 나와, 맞추지 않은 커밋이 머지 판정을 지난다.
- PR을 GitHub에서 합치고 pull하지 않은 채 리뷰하면 이미 합쳐진 변경까지 크기와 diff에 든다.

## 범위 밖

- 리더가 도는 동안 `refs/remotes/origin/main` 자체를 옮기는 것: guard가 명령을 막고(T-027), 실행기는 리더가 끝난 뒤 다시 fetch한다.
- 로컬 `main`을 옮기는 것(`git branch -f main`): 실행기는 로컬을 쓰지 않는다. judge와 평소 verify에는 남는 위험이다(T-027에서 적음).
- `git replace`: 이름이 아니라 커밋 내용을 바꿔 보이는 다른 길이다. TASKS.md에 새 작업으로 남긴다.
- judge가 받은 로컬 `main`이 origin보다 뒤인 경우: 지금처럼 부른 쪽이 말한 브랜치를 쓴다.
- `scripts/prove-check --base`, `scripts/land`의 PR 제목, `pmx-correct`의 `git merge-base` 안내: 검사·검토의 범위를 정하지 않고, prove-check는 평소 `--base` 없이 `resolveBase`를 쓴다.
- 태그·브랜치 만들기를 guard로 막는 것: 정확히 읽으면 해가 없다.
- 로컬이 origin과 갈라졌을 때의 규칙: `resolveBase` 그대로.
- `pmx-session results`의 머지 순서 안내: 사람이 로컬 브랜치에 합치는 명령이라 로컬 이름이 맞다.
- CI의 요약 단계(`.github/workflows/ci.yml`의 `BASE: origin/…`): 사람에게 보이는 목록일 뿐이고 자율 작업은 `.github/`를 고치지 못한다. TASKS.md에 남긴다.

## 용어

없음

## 결정

| 항목 | 결정 | 근거 |
|---|---|---|
| `--base` 이름 읽기 | 위 표 | 의견 셋 일치. 전체 이름만 받기는 지금 쓰는 곳을 깨고, `resolveBase`로 바꾸기는 부른 쪽이 말한 뜻을 바꿈 |
| `main`·`dev` 브랜치가 없을 때 | 오류 | 의견 둘(사용자·위험). 태그로 넘어가면 이 작업이 막으려는 일 그대로 |
| 실행기가 넘기는 기준 | 회차마다 한 번 읽은 커밋 | 기획 검토자와 위험 의견. TASKS.md는 전체 이름을 말하지만 커밋은 그것보다 좁고, 목적(범위가 줄지 않게)이 같음 |
| judge | 커밋으로 한 번 바꿔 씀, 스크립트는 만들지 않음 | 의견 셋 일치 |
| 원격에 `main` 태그가 있을 때 | 실행기의 fetch도 `refs/heads/main`으로 | 의견 셋 일치. 짧은 이름이면 태그를 받고 추적 ref가 옛것으로 남음(확인함) |
| `pmx-session open` | 로컬이 뒤면 origin 쪽에서, 추적 없이. 연 커밋을 `from`에 적음 | 의견 셋 일치. main을 추적하면 guard가 `git push`를 막음 |

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- verify·audit-run이 보여 주는 기준 이름은 받은 그대로 둔다 (추정): 읽는 곳만 바뀐다
- judge.md의 명령은 테스트가 글에서 꺼내 그대로 돌려 확인한다 (추정): 판정 AI가 실제로 그 순서를 따르는지는 명령으로 확인할 수 없다

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음
