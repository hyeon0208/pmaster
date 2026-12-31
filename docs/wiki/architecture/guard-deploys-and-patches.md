---
description: guard가 배포·게시 명령과 패치를 읽는 법: 막는 도구와 통과하는 꼴, 옵션을 두 가지로 읽기, 패치가 쓰는 폴더와 파일, 읽을 수 없는 패치
paths:
  - scripts/lib/guard.mjs
---
# guard가 배포와 패치를 읽는 법

목표는 같은 일을 하는 명령을 어떻게 적어도 같게 판정하는 것이다. 그래서 도구가 읽는 대로 읽고, 한 가지로 정할 수 없으면 가능한 것을 모두 본다. 배포는 `pre-push`와 CI가 잡지 못하고, 바뀐 보호 파일은 CODEOWNERS와 CI가 다시 본다. 명령을 나누고 앞에 붙는 도구를 벗기는 법은 [guard가 명령을 읽는 법](guard-commands.md)에 있다.

## 배포와 게시 (`DEPLOY`)

| 도구 | 막는 것 | 통과 |
|---|---|---|
| `terraform`, `kubectl`, `helm` | 표에 적힌 바꾸는 하위 명령(`apply`, `delete`, `upgrade` 등). `kubectl rollout`은 읽기만 하는 것도 막음 | `kubectl get` 등 |
| `vercel` | `deploy`, `promote`, `rollback`, `redeploy`, `alias`, `--prod`, 하위 명령이 없는 것, 경로 꼴로 적은 폴더(`vercel ./web`) | `vercel ls` |
| `netlify`, `netlify-cli`, `ntl` | `deploy` | `netlify dev` |
| `wrangler` | `deploy`, `publish`, `preview`, `rollback`, `delete`, `versions`·`triggers`·`pages`의 배포와 올리기, `pages`의 프로젝트와 배포 지우기, `secret`의 `put`·`delete`·`bulk` | `wrangler dev`, `deploy --dry-run` |
| `fly`, `gcloud`, `aws`, `az` | `deploy` | |
| `docker` | `push`, `image push`. 자율 작업에서는 더 막음([자율 작업과 도커](guard-docker.md)) | |
| `npm`, `pnpm`, `pn`, `yarn`, `bun` | `publish`(`yarn npm publish`도) | `pnpm run publish` |

- **미리보기 배포도 막는다.** 코드가 바깥 주소로 열린다.
- `wrangler deploy --dry-run`은 만들기만 해서 통과한다. 값 없이 한 번만 썼을 때만이고, 뜻이 애매하면 막는다. `rollback --dry-run`과 `npm publish --dry-run`은 막는다.
- `run` 뒤의 낱말은 스크립트의 이름이라 게시로 보지 않는다.
- 도구를 더할 때는 `DEPLOY`에 한 줄을 적는다. 패키지 관리자 뒤의 이름도 이 표에서 가져온다.

## 옵션을 두 가지로 읽기 (`saidWords`)

값을 받는 옵션을 도구마다 목록으로 적으면, 하나만 빠져도 뒤의 하위 명령이 숨는다. 그래서 옵션 뒤의 낱말은 값으로도, 하위 명령으로도 본다(`kubectl -n prod apply`). 하위 명령의 낱말 사이에서도 같다. 값이 없는 것이 분명한 스위치(`--silent` 등) 뒤의 낱말은 값으로 보지 않는다.

하위 명령이 없는 `vercel`만 값을 받는 것이 분명한 옵션(`VERCEL_VALUED`)을 값으로 본다. `vercel --debug ls`가 통과해야 해서다.

## 패치 (`patchWrites`)

`patch`, `git apply`, `git am`이 모두 이 함수로 온다.

```mermaid
flowchart TD
  P[패치 명령] --> F[도구가 쓸 수 있는 폴더를 모두 찾음]
  F --> R{패치를 읽을 수 있나}
  R -->|예| N[이름마다, 가능한 깊이마다, 폴더마다]
  N --> H{보호 파일인가}
  H -->|예| X[막음]
  H -->|아니오| O[통과]
  R -->|아니오| I{폴더가 프로젝트 안이거나 프로젝트를 담고 있나}
  I -->|예| X
  I -->|아니오| O
```

- **폴더**: `patch`와 `git apply`의 폴더 옵션을 도구가 받는 꼴(붙여 쓴 값, 줄인 긴 이름, 묶은 짧은 옵션, 여러 번 쓴 것)로 읽는다. `git apply`는 저장소의 맨 위와 지금 폴더를 모두 본다.
- **안과 밖**: 적힌 경로와 링크를 따라간 실제 경로가 **모두** 프로젝트 밖일 때만 밖이다. 풀 수 없는 경로는 적힌 그대로도 견주므로 막던 것이 풀리지 않는다. 프로젝트 안의 링크가 밖을 가리킬 때, 적힌 경로가 안이면, 읽을 수 없는 패치는 실제로 쓰는 곳이 밖이어도 막는다. 읽을 수 있는 패치는 파일마다 본다. `gitTop`이 표기를 맞추는 코드는 겹쳐 보여도 빼지 않는다. 빼면 지금 막는 것이 풀린다.
- **이름**: `diff --git`, `---`, `+++`, `***`, `Index:`, 이름 바꾸기 줄을 읽는다. 따옴표, 겹친 빗금, 뒤에 붙은 날짜, 들여 쓴 패치도 읽는다. 깊이(`-p`)를 모르면 가능한 깊이를 모두 본다.
- **읽을 수 없는 패치**: 파이프, 없는 파일, 보통 파일이 아닌 것, 쓰는 파일을 찾지 못한 것. 임시 폴더라도 프로젝트를 담고 있으면 막는다. 고칠 파일을 이름으로 적어도 같다: 패치가 다른 파일도 고칠 수 있다. 프로젝트를 담지 않은 다른 저장소와 임시 폴더에서는 통과한다. 거기에 `git diff`를 넘기는 평소 명령과 구별할 수 없다.
- `patch`의 결과 파일과 거절 파일 옵션(`-o`, `-r`)이 쓰는 파일도 본다. 확인만 하는 옵션(`git apply --check` 등)은 통과한다.

## 막히는 평소 명령

- 옵션의 값이 하위 명령과 이름이 같은 것(`kubectl -n delete get pods`)
- `npx vercel --version`(하위 명령이 없는 `vercel`)

## 읽지 못하는 것

- `DEPLOY`에 적히지 않은 하위 명령과 도구: 다른 게시 도구, 배포 도구의 데이터 명령
- 모르는 하위 명령과 구별되지 않게 적은 배포
- 프로젝트를 담지 않은 폴더에서 받은, 읽을 수 없는 패치

배포 권한 자체를 따로 두는 두 번째 막은 두지 않기로 했다(T-121, hyeonjun, 2026-12-31).

## 확인하지 않은 것

- 배포 도구는 실제로 돌려 견주지 않고 공식 문서로 읽었다. `ntl`은 공식 문서 두 쪽에 나오지 않는다(추정).
- `patch`는 macOS의 것으로 견주었고 GNU의 것은 문서로 읽었다.

원본: `product/features/guard-missed-commands/`, `product/features/patch-through-link/`의 기획서와 검토 기록(커밋 976190bd), 결정 기록 0062
코드와 견줌: 2026-12-30 (976190bd207f)
