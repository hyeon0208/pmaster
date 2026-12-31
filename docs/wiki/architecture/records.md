---
description: .pmaster/에 쌓이는 기록을 남기고 지우는 규칙: 검사 증거와 보관 개수, 같은 실패 횟수의 근거, 실수 기록, 함께 쓰는 상태 파일의 잠금, 문서 목록 검사
paths:
  - scripts/lib/state-file.mjs
  - scripts/lib/mistakes.mjs
  - scripts/lib/verify/evidence.mjs
---
# 쌓이는 기록과 상태 파일

왜 했는지를 남기는 기록(기획, 결정 기록, 위키, 진행 기록)은 git에 있고 저절로 지워지지 않는다. 끝난 기획서만 위키로 옮긴 뒤 지우고, 지운 것은 git 기록에 있다. 여기서 다루는 것은 `.pmaster/` 아래에 저절로 생기는 기록이다. 파일마다 무엇이고 언제 지워지는지의 목록은 `docs/pmaster/documents.md`에 있다.

| 기록 | 남기는 것 | 지우는 때 |
|---|---|---|
| 검사 증거 `.pmaster/evidence/<기능>/<실행>/` | 최근 실행과 마지막 VERIFIED | verify가 끝날 때마다 |
| 실수 기록 `.pmaster/mistakes.jsonl` | 해결되지 않은 줄 모두 | 해결된 지 90일이 지난 줄을, 파일을 쓸 때마다 |
| 상태 `.pmaster/state/` | 파일마다 다름 | 파일마다 다름(`docs/pmaster/documents.md`) |

## 검사 증거 (`verify/evidence.mjs`)

- 실행마다 폴더 하나다: `YYYYMMDD-HHMMSS-mmm-<16진수 네 자>`(UTC). 이름의 차례가 시간의 차례다. 겹치면 새 이름으로 다시 만든다. 함께 도는 verify가 서로의 것을 덮지 않는다.
- 기능마다 최근 `KEEP`(5)개, `maxSameFailure`가 더 크면 그만큼 남긴다. **마지막 VERIFIED는 언제나 남긴다.** 그 밖에는 최근 것이어도 30일이 지나면 지운다.
- 실행이 아닌 폴더(화면 사진을 두는 `*-drive`, 결과가 없는 폴더)는 따로 같은 수만큼 센다. 함께 세면 사진이 실행 기록을 밀어내 횟수가 사라진다.
- 지우지 않는 것: 지금 실행, 아직 도는 verify의 폴더(`verify.pid`의 프로세스가 살아 있음), 10분 안에 바뀐 **결과 없는** 폴더. 끝난 실행은 10분 안이어도 개수 규칙을 따른다.
- 실행으로 치는 것(`genuine`)은 verify가 지은 이름의 진짜 폴더와 진짜 파일이고, 이름의 시각이 미래가 아니며 안에 적힌 시작 시각과 1분 안에서 맞는 것뿐이다.

guard는 AI가 증거 폴더, 기능 폴더, 실행 폴더에 무엇을 넣거나 지우는 것을 막는다(`EVIDENCE_PROTECTED`). 같은 실패 횟수의 근거이기 때문이다. `*-drive` 폴더는 열어 둔다.

### 같은 실패 횟수의 근거

세는 규칙과 멈추는 때는 [완료 판정](verify.md)에 있다. 여기서는 무엇으로 세는지만 적는다([0004](../../adr/0004-same-failure-count-from-evidence.md)).

- 실행마다 `result.json`에 `streak`(실패 서명마다의 횟수와, 통과한 기준의 가장 큰 수)을 적는다.
- `streakOf`는 둘 가운데 큰 쪽을 쓴다: 남아 있는 실행을 거슬러 센 값, 바로 앞 실행의 `streak`에 1을 더한 값. 앞의 폴더가 지워져도 줄지 않고, 적힌 값이 낮아도 거슬러 센 값 아래로 내려가지 않는다.
- 횟수는 기능마다 따로다. 기능이 정해지지 않은 실행은 `_run` 하나로 센다.
- 바로 앞 실행까지 지워지면 남은 실행에서 다시 센다.

## 실수 기록 (`mistakes.mjs`)

- 같은 clone의 모든 worktree가 원래 폴더(worktree가 아닌 checkout)의 파일 하나를 함께 쓴다(`logFile`). 무엇을 적는지는 [완료 판정](verify.md)의 "실수 기록에 넣는 것"에 있다.
- 지우는 것은 상태가 `resolved`나 `already-enforced`이고 `resolvedAt`이 90일을 넘은 줄뿐이다. `resolvedAt`이 없거나 날짜로 읽히지 않으면 남긴다.
- `task-only`, `proposed`, `open`은 지우지 않는다. 되풀이를 저절로 찾는 `scripts/mistakes due`는 `open`만 세므로, `task-only`는 `scripts/mistakes list`로 사람과 AI가 볼 때만 쓰인다.
- 손으로 고치다 깨진 줄은 건너뛴다. 다음에 파일을 쓸 때 사라진다.

## 함께 쓰는 파일 (`state-file.mjs`)

여러 verify, worktree, hook이 같은 파일을 동시에 쓴다.

- `writeAtomic`: 임시 파일에 쓰고 이름을 바꾼다. 읽는 쪽이 반쯤 쓴 파일을 보지 않는다.
- `withLock`: `<파일>.lock` 폴더를 만들어 잠근다. 10초가 넘은 잠금은 죽은 프로세스의 것으로 보고 치운다. 15초쯤 기다려도 못 잠그면 오류다.
- `updateJson`: 잠근 채로 읽고, 고치고, 쓴다. 읽은 뒤 고쳐 쓰는 파일은 반드시 이것이나 `withLock`을 쓴다. 잠금 밖에서 읽은 값으로 쓰면 다른 프로세스의 변경이 사라진다.

쓰는 곳: `mistakes.mjs`, `stop-hook.mjs`, `verify/main.mjs`, `verify/red.mjs`, `verify/last-verified.mjs`.

## 문서 목록 검사 (`check-docs.mjs`)

`npm run check:docs`는 `scripts/`의 코드가 이름을 댄 `.pmaster/…` 경로가 모두 `docs/pmaster/documents.md`에 있는지 본다. 상태 파일을 새로 만들면 그 목록에도 한 줄을 더해야 통과한다.

- 경로 전체로 견준다. 짧은 이름이 다른 자리에 있어도 통과하지 않는다. 실행할 때 만들어지는 이름은 보지 못한다.
- `<!-- pmaster:documents -->` 표시가 있는 파일만 본다. 프로젝트가 같은 이름으로 쓴 자기 문서는 검사하지 않는다. 연결한 프로젝트에서는 pmaster의 스크립트만 본다.

## 한계

- 증거 보호는 첫 번째 겹이다. 스스로 파일을 쓰는 스크립트는 보지 못한다.
- 승인된 완료 기준의 글 두 곳이 동작과 다르다(`product/features/records-cleanup/acceptance.json`). "10분 안에 바뀐 폴더"를 남긴다는 것은 결과 없는 폴더에만 맞다. `*-drive` 폴더는 `rm -r`로 지울 수 있지만 `rm -rf`는 큰 삭제를 막는 다른 규칙에 걸린다.

원본: `product/features/records-cleanup/`, `product/features/records-cleanup-fixes/`의 기획서(커밋 99839c5b)
