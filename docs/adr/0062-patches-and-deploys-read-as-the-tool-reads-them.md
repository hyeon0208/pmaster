---
description: Read when you wonder which deploy and publish commands the guard stops, how it reads a patch given from another folder or from a pipe, why an option before a subcommand is read two ways, or want to add a deploy tool.
---
# 0062 배포와 패치는 그 도구가 읽는 대로 읽고, 애매하면 두 가지로 읽는다

- 날짜: 2026-12-29
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/guard-missed-commands/` (TASKS.md T-196)

## 맥락

guard는 AI가 실수로 배포하거나 보호 파일을 바꾸는 명령을 실행 전에 막는 첫 겹이다. 같은 일을 하는 명령인데 적는 꼴이 다르면 지나가는 것이 남아 있었다. 배포는 뒤의 겹(pre-push, CI)이 잡지 못한다. ADR 0043과 0046이 남긴 한계 가운데 배포, 패치, 드문 도구를 여기서 다룬다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 배포 도구의 옵션 뒤 낱말을 값으로도, 하위 명령으로도 읽음 | 모르는 옵션이 하위 명령을 숨기지 않음. 도구를 더할 때 한 줄 | 옵션의 값이 하위 명령과 이름이 같으면 잘못 막음 |
| 값을 받는 옵션을 도구마다 목록으로 적음 | 잘못 막는 것이 적음 | 하나만 빠져도 뒤의 명령이 숨음(ADR 0046에서 겪음) |
| 프로젝트 밖에서 준 패치도 읽어 파일마다 판정함 | 실제로 쓰는 파일로 정함. 다른 저장소의 평소 명령은 통과함 | 읽을 수 없는 패치를 따로 정해야 함 |
| 파이프로 받은 패치를 어디서나 막음 | 규칙이 짧음 | 다른 저장소에 `git diff`를 넘기는 평소 명령이 막힘 |

## 결정

- 배포 규칙(`DEPLOY`): `npm`, `pnpm`, `yarn`, `bun`의 `publish`와 `wrangler`, `netlify`를 더한다. 미리보기 배포도 막는다: 코드가 바깥 주소로 열리고, `vercel deploy`와 같다. 실서비스를 바로 바꾸는 `wrangler`의 다른 명령도 막고, 만들기만 하는 `wrangler deploy --dry-run`은 통과한다. `vercel <폴더>`와 `docker image push`는 이미 막는 배포와 같은 일이라 막는다.
- `run` 뒤의 낱말은 스크립트의 이름이므로 게시로 보지 않는다(`pnpm run publish`는 통과).
- 옵션 뒤의 낱말은 배포 규칙의 모든 도구에서 두 가지로 읽는다. 하위 명령이 없는 `vercel`만 값을 받는 것이 분명한 옵션을 값으로 본다: `vercel --debug ls`가 통과해야 한다.
- 패치는 도구가 실제로 쓸 폴더를 기준으로 읽는다. `patch`와 `git apply`의 폴더 옵션은 도구가 받는 모든 꼴로 읽고, 어느 폴더인지 정해지지 않으면 가능한 폴더를 모두 본다.
- 읽을 수 없는 패치(파이프, 없는 파일, 쓰는 파일을 찾지 못한 것)는 폴더가 프로젝트 안이거나 프로젝트를 담고 있으면 막는다. 다른 저장소와 임시 폴더에서는 통과한다.
- 드문 실행 도구 `arch`, `doas`, `watch`, `flock`, `script`를 `RUNNERS`에, `corepack`을 `PACKAGE_RUNNERS`에 더한다.
- 워크스페이스 옵션은 값이 실제로 있는 폴더일 때 그 폴더에서도 판정한다. 이름으로 폴더를 찾지는 않는다: hook의 시간이 늘고, 바뀐 보호 파일은 CODEOWNERS와 CI가 다시 본다.

## 결과

- 완료 기준에 적은 배포와 게시 38개 꼴, 드문 도구 뒤의 40개 꼴은 고치기 전에 모두 지나갔고 이제 모두 막힌다.
- 이전 세션의 서로 다른 실제 명령 13,260개에서 풀린 것 0개, 새로 막힌 것 0개. 판정 시간(CPU)은 30.5초에서 29.6초로 거의 같다. 이 명령들에는 `pnpm`, `yarn`, `wrangler`, `netlify`가 없었다.
- 무작위로 섞은 글에서는 전에 막던 것의 일부가 풀렸다. 모두 `patch`와 `git apply`이고, 전의 guard가 옵션의 값이나 폴더를 잘못 읽고 막던 것이다. 패치 글 20,000개에서 풀린 1,221개를 임시 프로젝트에서 모두 실제로 돌렸고 보호 파일을 쓴 것은 0개다.
- 무작위로 만든 패치 명령 3,000개를 실제로 돌렸을 때 보호 파일을 쓴 것은 91개다. 전의 guard는 그 가운데 42개를 놓쳤고 새 guard는 0개를 놓쳤다. 보호 파일을 쓰지 않았는데 막은 것은 800개이고 하나씩 살펴보지는 않았다. 시험이 일부러 보호 폴더와 파일을 많이 골랐다.
- 옵션의 값이 하위 명령과 이름이 같은 명령(`kubectl -n delete get pods`)은 막힐 수 있다.
- 배포 도구와 `yarn`, `corepack`, `watch`, `flock`, `doas`, GNU `patch`는 실제로 돌려 견주지 않고 문서로 읽었다. `patch`는 macOS의 것으로 견주었다.
- guard는 여전히 명령 글만 읽는 첫 겹이다. 다루지 않은 범위는 기능의 `intent.md`에 있다. 배포 권한은 그 도구의 계정에서도 지켜야 한다.
