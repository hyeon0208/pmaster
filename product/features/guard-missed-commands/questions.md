# guard-missed-commands 결정할 질문 (T-196)

guard(`scripts/lib/guard.mjs`)는 AI가 실수로 배포하거나 보호 파일을 바꾸는 명령을 실행 전에 막는 첫 겹이다. 배포는 뒤의 겹(pre-push, CI)이 잡지 못한다. 지키는 조건: 지금 막는 것은 하나도 풀리지 않고, 평소 명령은 계속 통과한다. 앞선 결정은 `docs/adr/0043-one-table-of-tools-that-run-a-command.md`와 `docs/adr/0046-package-runners-read-by-their-subcommand.md`.

이 컴퓨터에 남은 이전 세션의 서로 다른 명령 13,260개에서: `npm` 1,161개, `npx` 93개, `git apply` 49개, `patch` 3개. `wrangler`, `netlify`, `pnpm`, `yarn`, `arch`, `watch`, `flock`, `script`, `doas`, `parallel`은 0개다. guard는 연결한 다른 프로젝트에서도 돈다.

## Q1. wrangler와 netlify의 미리보기 배포
공식 문서: `netlify deploy`는 기본이 초안(draft) 배포이고 `--prod`가 실서비스다. `wrangler deploy`는 바로 실서비스이고, `wrangler pages deploy`는 브랜치에 따라 미리보기가 되며, `wrangler versions upload`는 배포하지 않고 새 버전을 올린다. 지금 `vercel deploy`는 미리보기여도 막는다.
- a (추천): 미리보기도 막는다. `vercel`과 같고, 미리보기도 코드를 바깥 서버에 올려 주소로 열리게 한다.
- b: 실서비스에 닿는 것만 막는다(`netlify deploy --prod`, `wrangler deploy`).

## Q2. wrangler에서 이름이 deploy가 아닌 배포
공식 문서에 `wrangler secret put`은 "새 버전을 만들고 바로 배포한다"고 적혀 있다. `rollback`과 `delete`도 실서비스를 바로 바꾼다. `wrangler deploy --dry-run`은 묶기만 하고 올리지 않는다.
- a (추천): 실서비스를 바로 바꾸는 `rollback`, `delete`, `secret put/delete/bulk`, `triggers deploy`, `versions deploy`도 막고, `deploy --dry-run`은 통과한다.
- b: `deploy`와 옛 이름 `publish`만 막는다.

## Q3. 패키지 게시(publish)의 범위
- a (추천): 패키지 관리자 `npm`, `pnpm`, `yarn`, `bun`의 `publish`를 앞에 어떤 옵션이 와도 막는다(`npm --prefix x publish`, `pnpm --filter web publish`). `pnpm run publish`처럼 `package.json`의 스크립트를 부르는 것은 지금의 `npm run publish`처럼 통과한다.
- b: a에 더해 `lerna publish`, `changeset publish`, `cargo publish`, `twine upload` 같은 다른 게시 도구도 막는다.

## Q4. 배포 도구 앞에 온 옵션
지금 표는 첫 낱말만 봐서 `kubectl -n prod apply`나 `vercel --cwd web deploy`처럼 값이 있는 옵션이 앞에 오면 지나간다.
- a (추천): 표의 모든 도구에서, 옵션 바로 뒤의 낱말은 값일 수도 하위 명령일 수도 있다고 보고 둘 다 판정한다(ADR 0046과 같은 방법).
- b: 새로 더하는 `wrangler`와 `netlify`에만 쓴다.

## Q5. 파이프로 받은 패치
프로젝트 안에서는 지금 막는다. 프로젝트 밖의 폴더에서는 지금 모두 통과한다.
- a (추천): 밖의 폴더라도 그 폴더가 이 프로젝트를 담고 있으면(부모 폴더) 막고, 다른 저장소나 임시 폴더면 통과한다.
- b: 밖이면 파이프는 모두 통과한다(파일로 준 패치만 본다).
- c: 어디서든 막는다. 다른 저장소에 주는 평소 명령도 막힌다.

## Q6. 드문 실행 도구
- a (추천): 표 한 줄로 읽히는 `arch`, `doas`, `watch`, `flock`, `script`, `corepack`을 더한다. `parallel`(명령을 `:::` 뒤나 표준 입력에서도 받음)과 `sudo -e`(명령이 아니라 편집할 파일을 받음)는 한 줄로 되지 않고 쓴 적도 없어 한계로 적는다.
- b: `parallel`과 `sudo -e`를 읽는 코드도 따로 쓴다.

## Q7. 워크스페이스 옵션이 바꾸는 폴더
`npm exec -w web`, `pnpm --filter web exec`은 그 패키지의 폴더에서 명령을 돌린다. 지금은 원래 폴더로만 판정한다.
- a (추천): git이 아는 `package.json`에서 이름이나 폴더가 맞는 패키지를 찾아 그 폴더에서도 판정한다. 모든 패키지를 뜻하거나 한 이름으로 읽히지 않는 값(`-r`, `web...`, `*`)이면 모든 패키지 폴더에서 판정하되 수에 한도를 둔다. `yarn workspace <이름>`도 같은 방법으로 읽는다.
- b: 옵션의 값이 있는 폴더일 때만 읽고, 이름은 한계로 둔다.
