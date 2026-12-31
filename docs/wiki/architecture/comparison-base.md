---
description: 검사가 변경을 무엇과 견주나: 기준 브랜치를 고르는 규칙 하나, --base 이름을 읽는 법, 기준이 없을 때, 기준을 지키는 것
paths:
  - scripts/lib/verify/git.mjs
---
# 무엇과 견주나(기준 브랜치)

pmaster의 검사는 대부분 "기준 브랜치에서 갈라진 뒤 무엇이 바뀌었나"를 본다. 기준이 틀리면 새 것이 없다고 보거나, 이미 합쳐진 것을 새 것으로 본다. 그래서 고르는 규칙은 `scripts/lib/verify/git.mjs`의 `resolveBase` 하나다.

쓰는 곳: `scripts/verify`, `scripts/audit-run`, `scripts/prove-check`, `/pmx-status`, `scripts/review`, `scripts/cross-review`, `scripts/pmx-session open`, 문서 검사와 위키 검사, Stop hook. 자율 작업의 실행기는 이 규칙이 아니라 origin의 main을 직접 읽는다([머지 판정](autonomous-merge-gate.md)).

## 고르는 차례 (`resolveBase`)

```mermaid
flowchart TD
  A{"GITHUB_BASE_REF"} -->|"있음 (PR의 CI)"| B["origin의 그 브랜치"]
  A -->|없음| C{"git.mergeInto가 dev이고 dev가 있나"}
  C -->|예| D["dev"]
  C -->|아니오| E["origin/HEAD가 가리키는 브랜치, 없으면 main"]
  D --> F{"로컬이 origin 쪽보다 뒤인가"}
  E --> F
  F -->|예| G["origin 쪽"]
  F -->|"앞섬, 갈라짐, 같음, git 오류"| H["로컬"]
```

- **로컬이 뒤일 때만 origin 쪽**이다. GitHub에서 머지하고 받지 않은 로컬 main과 견주면 이미 들어간 기준이 새 것으로 보여 거짓 실패가 난다. 반대로 로컬에서 합치고 아직 올리지 않았을 때 origin과 견주면 합친 것이 새 것으로 보인다.
- 갈라졌으면 로컬이다. 사람이 정리할 상황이고, 오래된 기준은 더 엄격한 쪽이다.
- 네트워크를 쓰지 않는다. 이 컴퓨터가 아는 origin만 본다.
- 첫 후보에 HEAD와 함께하는 커밋이 없으면 다음 후보로 간다.
- 돌려주는 것: `base`(보여 줄 짧은 이름), `ref`(git에 줄 전체 이름), `mergeBase`, `head`. **git에는 언제나 `ref`나 커밋을 준다.** 짧은 이름은 같은 이름의 태그나 브랜치가 가릴 수 있다. 추적 ref를 읽을 때 `--short`도 쓰지 않는다: 같은 이름의 태그가 있으면 다른 꼴이 나온다.

`/pmx-status`만 하나를 더 본다. 로컬과 origin 쪽이 갈라졌으면 어느 한쪽의 `TASKS.md`가 완료로 적어도 합쳐진 작업으로 본다([상태와 이어 하기](status-and-resume.md)). 보여 주는 글에만 쓰고 판정에는 쓰지 않는다.

## `--base <이름>`을 읽는 법 (`namedBase`)

| 받은 이름 | 읽는 것 |
|---|---|
| `refs/…`, 40자리나 64자리 커밋 번호, `HEAD…` | 그대로 |
| `origin/x` | `refs/remotes/origin/x`. 없으면 오류 |
| `x` | 로컬 브랜치 `x`, 없으면 origin의 `x` |
| 둘 다 없는 `main`, `dev` | 오류. 같은 이름의 태그로 넘어가지 않는다 |
| 둘 다 없는 다른 이름(`v1.0`, 짧은 커밋 번호) | git이 읽는 대로 |

- `verify`와 `audit-run`이 쓴다. 보고에는 받은 이름이 그대로 나온다. `prove-check --base`는 이름을 git이 읽는 대로 쓴다.
- 없는 이름이면 아무것도 돌리지 않고 종료 코드 2로 끝난다.
- `--base HEAD`는 커밋하지 않은 변경만 견준다. 커밋 전에 보는 정상 쓰임이라 막지 않고 `note`로 알린다.
- judge는 기준과 판정할 브랜치를 처음에 한 번 전체 이름으로 읽어 커밋으로 바꾸고, 뒤의 모든 명령에 그 커밋을 쓴다. 바꾸지 못하면 INCONCLUSIVE다(`.claude/agents/judge.md`).

## 기준을 찾지 못했을 때

- `whyNoBase`가 까닭과 할 일을 준다. 이력이 잘린 저장소면 `git fetch --unshallow`, 그 밖에는 기준 브랜치를 받거나 만들기, 한 번만이면 `--base <갈라져 나온 브랜치나 커밋>`. Stop hook과 `scripts/land`는 `--base`를 받지 않으므로 브랜치가 있어야 한다. 기본 브랜치의 이름이 main이 아니면 `git remote set-head origin -a`가 git에 알려 준다.
- 저장소 전체에 커밋이 하나도 없는 새 프로젝트만 예외다. 놓칠 커밋이 없어 그대로 판정하고, 스테이징한 파일도 바뀐 파일로 센다. 커밋이 있는 저장소의 빈 브랜치는 여기에 들지 않는다.

| 명령 | 기준이 없으면 |
|---|---|
| `scripts/verify` | 검사는 돌리고 INCONCLUSIVE(2). 실패가 있으면 NOT VERIFIED(1) |
| `scripts/audit-run`, `scripts/prove-check` | 아무것도 하지 않고 2 |
| 리뷰, `scripts/pmx-session open` | 오류로 멈춤 |
| 문서 검사(`npm run check:docs`) | 그대로 돌지만, 옮긴 문서의 `paths`는 HEAD와 견주어 커밋한 것을 보지 못함. verify 안에서는 verify가 통과시키지 않음 |
| Stop hook | 지난 VERIFIED를 인정하지 않고 verify를 돌림 |

`scripts/pmx-session open`은 고른 커밋에서 추적 없이 브랜치를 만든다. main을 추적하면 그 브랜치의 `git push`를 guard가 막는다.

## 기준을 지키는 것

- **진짜 커밋**: `git replace`와 grafts는 이 컴퓨터에서만 커밋을 다르게 보여 준다. `git.mjs`를 부르는 프로세스와 그것이 띄운 모든 명령은 `REAL_COMMITS`로 진짜 커밋을 본다. `.githooks/pre-push`도 같은 두 변수를 쓴다. 커밋을 판정하는 폴더에서는 사람의 git 설정도 빼는데, 그것은 [따로 판정하기](autonomous-judging.md)에 있다.
- **추적 ref**: guard는 원격에서 받는 평범한 `git fetch`, `git pull`과 `git remote set-head origin -a` 말고, origin의 추적 ref나 그 출처를 바꾸거나 없애는 git 명령을 막는다(`guard.mjs`의 `movesTracking`). 임시 저장소라도 같다: worktree는 ref를 함께 쓰므로 폴더만 보고 안전한지 알 수 없다.
- guard는 첫 겹이고 목록이 완전하다고 보지 않는다. 마지막 판정은 저마다 자기 기준으로 한다: CI의 `Verify`는 `GITHUB_BASE_REF`, `Verify (base checks)`는 머지 커밋의 첫 부모, judge는 받은 기준, 실행기는 origin이 답한 커밋.

## 한계

- 로컬 verify와 judge의 결과는 로컬 기준 브랜치만큼만 믿을 수 있다. CI와 실행기의 판정은 거기에 기대지 않는다. judge가 로컬 브랜치를 쓰는 까닭: judge를 쓰는 프로젝트는 대개 PR 없이 로컬에 합쳐 로컬이 앞선다.
- `.github/workflows/ci.yml`의 요약은 짧은 이름 `origin/<브랜치>`로 견준다. 사람에게 보여 주는 목록이고 판정에는 쓰지 않는다.

왜 이렇게 했나: [결정](../decisions/verify.md), 진짜 커밋을 읽는 것은 [git에 관한 결정](../decisions/autonomous-git.md). 겪은 일: [배운 점](../lessons/verify.md).

원본: `product/features/verify-origin-base/`, `product/features/one-base-rule/`, `product/features/exact-base-ref/`, `product/features/verify-needs-base/`의 기획서와 검토 기록(커밋 4c45bbb2), `product/features/git-replace/`의 기획서와 검토 기록(커밋 30693d4a)

코드와 견줌: 2026-12-30 (4c45bbb2d477)
