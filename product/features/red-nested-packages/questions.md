# red-nested-packages 결정 질문 (scripts/pmx-auto decide, 2026-12-26)

고른 것과 이유는 progress.md의 decision 줄에 있다. 계획 전체는 `product/features/red-nested-packages/intent.md`.

배경: `scripts/verify`는 새 완료 기준이 구현 전에 실패했는지 보려고, 기준이 처음 커밋된 때의 코드를 임시 worktree에 꺼내 다시 돌린다(`scripts/lib/verify/red.mjs`). `node_modules`는 git에 없으므로 `linkNodeModules`가 지금 것을 심볼릭 링크로 이어 주는데, 저장소와 바로 아래 폴더만 이어 준다. 작업의 까닭: "패키지가 없어 난 실패를 잘못 봅니다".

잰 것(2026-12-26, macOS, Next.js 16.4.6, 깨끗한 폴더마다 하나씩):
- `templates/frontend/nextjs`에 `node_modules`가 없으면 `npm run test`는 `command not found`로 이미 INCONCLUSIVE. 그러나 `npx --no-install next build`의 `npx canceled due to missing packages`와 `npx --no-install tsc`의 `This is not the tsc command you are looking for`는 알아보지 못해 "맞게 실패함"이 됨. `npx --no-install`은 `product/README.md`가 권하는 꼴.
- 링크로 이어 주면 vitest와 eslint는 되지만 `next build`는 링크를 거절하고 1로 끝남. 바로 아래 폴더의 Next.js 앱도 같음(지금도 거짓 실패). 진짜 복사본이면 됨.
- 복사: 542MB에 약 4초(APFS clone). clone이 없는 Linux에서는 재지 못함.

1. **어느 폴더를 이어 주나**: (a) 꺼낸 코드에 있는 모든 폴더를 끝까지 따라가 지금 `node_modules`가 있는 곳마다(추천. git에 있는 폴더만 보므로 작음) (b) `templates/*/*`, `examples/*/frontend`처럼 정한 자리만.
2. **링크를 거절하는 Next.js**: (a) `node_modules/next`가 있는 폴더는 어느 깊이든 늘 복사, 나머지는 링크(추천. 꺼낼 때마다 복사 시간이 듦) (b) 완료 기준의 명령에 그 폴더 이름이 있을 때만 복사(빠르지만 스크립트를 거쳐 부르면 놓침) (c) 모두 복사 (d) 링크하고 Next.js의 거절 문구를 INCONCLUSIVE로 봄(그 기준은 VERIFIED가 될 수 없음).
3. **그래도 패키지가 없어서 난 실패**(지금 폴더에 설치하지 않음): (a) 위의 두 문구를 `run.mjs`의 도구 문제 목록에 더해 INCONCLUSIVE(추천. 두 줄. 구현 전 확인뿐 아니라 완료 기준과 검사 실행에도 쓰여 NOT VERIFIED가 INCONCLUSIVE로 바뀜. VERIFIED가 되는 일은 없음) (b) 같은 문구를 구현 전 확인에서만 봄 (c) 명령의 `cd` 폴더에 선언한 패키지가 하나도 설치되지 않았으면 INCONCLUSIVE(문구에 기대지 않지만 명령을 해석해야 하고, npm workspaces나 Yarn PnP를 잘못 막을 수 있음).
4. **복사가 실패하면**: (a) 그 커밋의 기준을 돌리지 않고 INCONCLUSIVE(추천) (b) 링크로 대신함.
5. **기준을 커밋한 때와 지금의 lockfile이 다르면**: (a) 지금처럼 지금 것을 씀(추천. 구현이 새 패키지를 더하는 일이 흔해 막으면 끝낼 수 없음) (b) INCONCLUSIVE.
