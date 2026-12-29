# guard가 놓치는 배포와 패치 명령 (guard-missed-commands) intent

- 종류: 버그 (TASKS.md T-196)
- 인터뷰 생략: 무엇이 잘못됐는지, 무엇이 성공인지가 작업 줄에 있음

## 한 장 요약

- 무엇·누구: guard는 AI가 실수로 배포하거나 보호 파일을 바꾸는 명령을 실행 전에 막는 첫 겹이다. 같은 일을 하는데 적는 꼴이 달라 지나가는 명령이 남아 있다. 배포는 뒤의 겹(pre-push, CI)이 잡지 못한다. 그 꼴들도 알아보게 한다.
- 성공 기준: 아래 고침의 꼴을 막는다. 지금 막는 것은 하나도 풀리지 않는다. 평소 명령은 계속 통과한다.
- 결정표:

| 항목 | 결정 | 근거 |
|---|---|---|
| 미리보기 배포 | `wrangler`와 `netlify`의 미리보기도 막음 | 독립 의견 셋 모두. 지금 `vercel deploy`와 같고, 코드가 바깥 주소로 열림 |
| 이름이 deploy가 아닌 배포 | `wrangler`의 `rollback`, `delete`, `secret put/delete/bulk`, `versions upload/deploy`, `triggers deploy`, `preview`도 막음. `--dry-run`은 `deploy`에 값 없이 한 번 쓴 것만 통과(`rollback --dry-run`과, `false`·`--no-dry-run`·`--`가 섞여 뜻이 애매한 것은 막음) | 독립 의견 셋 모두. 공식 문서에 실서비스를 바로 바꾸거나 미리보기를 만든다고 적힘 |
| 게시 | `npm`, `pnpm`, `yarn`, `bun`의 `publish`. 스크립트를 부르는 `run publish`는 통과 | 독립 의견 셋 모두 |
| 같은 배포의 다른 꼴 | `vercel <폴더>`, `docker image push`도 막음 | 기획 검토. 공식 문서에 `vercel [path-to-project]`가 배포라고 적힘 |
| 앞에 온 옵션 | 배포 규칙의 모든 도구에서 옵션 뒤의 낱말을 값으로도, 하위 명령으로도 읽음. 하위 명령 없는 `vercel`은 값을 받는 것이 분명한 옵션만 값으로 봄 | 독립 의견 셋 모두. `vercel --debug ls`와 `pnpm -r run publish`가 통과해야 함 |
| 읽을 수 없는 패치 | 프로젝트 밖의 폴더라도 이 프로젝트를 담은 폴더면 막고, 다른 저장소와 임시 폴더는 통과 | 독립 의견 셋 모두 |
| 드문 실행 도구 | `arch`, `doas`, `watch`, `flock`, `script`, `corepack`을 더함. `parallel`과 `sudo -e`는 한계 | 독립 의견 셋 모두. 표 한 줄로 되지 않고 쓴 적이 없음 |
| 워크스페이스 옵션 | 값이 있는 폴더면 그 폴더에서도 판정함. 이름으로 폴더를 찾지는 않음. `yarn workspace <이름> …`과 `yarn workspaces foreach …`의 명령은 읽음 | 독립 의견 셋 가운데 둘. 배포 판정은 폴더와 무관하고, 이름 찾기는 hook의 시간을 늘림 |
| 바꾸는 보호 파일 | `scripts/lib/guard.mjs` 하나 | |

- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇이 잘못됐나

1. 배포 규칙(`DEPLOY`)은 `npm`의 `publish`만 알고, `wrangler`와 `netlify`는 없다. `vercel <폴더>`와 `docker image push`도 모른다. 하위 명령을 첫 낱말에서만 찾아, 값이 있는 옵션이 앞에 오면(`kubectl -n prod apply`) 지나간다.
2. 패치를 줄 폴더가 프로젝트 밖이면 패치를 보지 않는다. 프로젝트를 담은 바깥 폴더에서 준 패치의 대상은 프로젝트 안의 파일일 수 있다.
3. 패치를 줄 폴더를 한 가지 꼴로만 읽는다. 임시 폴더에서 실제로 돌려 견준 결과: `patch`의 `-d<폴더>`, `--directory=<폴더>`, 줄여 쓴 `--dir`, `-Nd <폴더>`, 여러 번 쓴 `-d`, 폴더 안에서 찾는 `-i <파일>`, 링크 뒤의 `..`를 실제와 다르게 읽는다. `git apply`는 `diff --git` 줄이 없는 패치를 지금 폴더에 주는데 guard는 저장소 맨 위로 본다.
4. `arch`, `doas`, `watch`, `flock`, `script`, `corepack` 뒤의 명령과 `yarn workspace <이름>` 뒤의 명령을 읽지 않는다.

## 고침

1. `DEPLOY`에 `pnpm`, `pn`, `yarn`, `bun`의 `publish`, `wrangler`, `netlify`를 더하고, 표의 모든 줄이 옵션을 건너뛴 읽기를 함께 받는다. 첫 낱말로 보는 지금 읽기는 그대로 둔다. 옵션 뒤의 낱말이 `run`이면 그 뒤는 스크립트의 이름이므로 게시로 보지 않는다.
2. `patchWrites`는 폴더가 밖이어도 패치를 읽어 파일마다 `isProtected`로 본다. 읽을 수 없는 패치는 폴더가 프로젝트 안이거나 프로젝트를 담고 있을 때만 막는다. 임시 폴더라도 프로젝트를 담고 있으면 담은 폴더로 본다. 읽었는데 쓰는 파일을 하나도 찾지 못한 패치도 읽을 수 없는 것으로 본다. `Index:` 줄의 이름도 읽는다.
3. `patch`의 옵션을 도구가 읽는 대로 읽는다(붙여 쓴 값, 줄인 긴 이름, 묶은 짧은 옵션). `git apply`는 저장소 맨 위와 지금 폴더 둘 다로 본다. `-p`가 없으면 가능한 깊이를 모두 본다. `patch -o`와 `-r`이 쓰는 파일도 본다.
4. `RUNNERS`와 `PACKAGE_RUNNERS`에 도구를 더한다. 명령을 글로 받는 꼴(`watch '…'`, `flock <파일> -c '…'`, `script -c '…'`)도 읽는다. `script`가 덮어쓰는 파일은 쓰는 파일로 본다. `arch`의 `-c`와 `-d`는 `env`의 `-i`와 `-u`처럼 본다.
5. `npm exec -w <폴더>`와 `pnpm --filter <폴더> exec`은 원래 폴더에 더해 그 폴더에서도 판정한다.

## 버린 방법

| 방법 | 버린 이유 |
|---|---|
| 옵션마다 값을 받는지 도구별 목록으로 적기 | 하나만 빠져도 뒤의 명령이 숨는다(ADR 0046에서 겪음) |
| 프로젝트 밖에서 파이프로 받은 패치를 모두 막기 | 다른 저장소에 `git diff`를 넘겨 주는 평소 명령이 막힌다 |
| 워크스페이스 이름을 `package.json`에서 찾기 | 쓴 적이 없고 hook의 시간이 는다. 보호 파일은 CODEOWNERS와 CI가 다시 본다 |

## 잘못 막을 위험

- 완료 조건: 이전 세션의 실제 명령을 고치기 전과 후의 guard로 견주어(판정 함수 `checkBash`에 글을 하나씩 넣음, 명령은 실행하지 않음) 풀린 것이 0개이고, 전체 판정 시간이 전보다 10% 넘게 늘지 않으며, 옵션을 무작위로 섞은 글에서도 풀린 것이 0개이고(이전 명령에는 `pnpm`, `wrangler` 등이 없어 그것만으로는 모자람), 새로 막힌 것은 이유별로 세어 맞는지 본다. 개수만 새 결정 기록에 적는다. 고치기 전에도 통과하는 확인이라 `acceptance.json`의 항목은 될 수 없다.
- 옵션의 값이 하위 명령과 이름이 같으면(`kubectl -n delete get pods`) 막힐 수 있다.

## 범위 밖

- `parallel`, `sudo -e`, `lerna publish`, `changeset publish`, `cargo publish` 같은 다른 게시 도구, `wrangler`의 데이터 명령(D1, R2, KV).
- 워크스페이스의 이름, 글롭, `-r`이 뜻하는 폴더.
- `package.json`의 스크립트 안에 있는 명령.
- `vercel web`처럼 폴더 이름만 쓴 배포(모르는 하위 명령과 구별되지 않음).
- 이 프로젝트를 담지 않은 폴더에서 읽을 수 없는 패치(파이프, 아직 없는 파일). 다른 저장소에 주는 평소 명령과 구별할 수 없어 통과한다. 바뀐 보호 파일은 CODEOWNERS와 CI가 다시 본다.
- 배포 권한 자체를 따로 두는 방법(T-121에서 정함).

## 결정

- 바꾼 읽기와 남는 한계는 `docs/adr/`의 새 기록에 남긴다. ADR 0043과 0046은 고치지 않는다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- `ntl`과 `netlify-cli`도 `netlify`로 봄 (추정): `npx netlify-cli deploy`가 흔한 꼴임. 공식 문서 두 쪽에는 `ntl`이 나오지 않음
- `npm publish --dry-run`은 지금처럼 막음 (추정): 지금 막는 것은 풀지 않는 것이 조건이고, 다른 패키지 관리자도 같게 함

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 없음
