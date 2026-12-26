# 자율 작업 세션에 맞지 않는 fetch 안내 (fetch-advice-in-session, T-167) intent

- 종류: 버그
- 계기: T-093의 확인에서 찾음(TASKS.md T-167).

## 한 장 요약

- 무엇·누구: 자율 작업의 세션(리더, 검토자)이 origin의 추적 ref를 바꾸는 git 명령을 쓰면 guard가 막는다. 그 글이 그 세션에서 할 수 있는 말만 하게 한다.
- 성공 기준: `PMX_AUTO_RUN`이 있는 세션에서는 글이 "main은 실행기가 받아 오니 지금 있는 origin/main으로 계속하라"고 말하고, `git fetch origin`도 "나머지는 사람이 한다"도 말하지 않는다(그 세션에는 부탁할 사람이 없음). 그 밖의 세션에서는 글이 지금과 같다. 무엇을 막는지는 바뀌지 않는다.
- 결정표: 아래 "결정"
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

- `scripts/lib/guard.mjs`의 `movesTracking`이 만드는 글의 뒷부분만 세션에 따라 고른다. 이 글은 `git update-ref`, `symbolic-ref`, `fetch`·`pull`의 refspec, `push . …:origin/main`, `branch -r -d`, `remote set-url origin` 등 모든 갈래가 함께 쓴다.

## 왜

- 지금 글은 "`git fetch origin` updates them"이라고 알린다. T-093부터 자율 작업 세션의 git은 이 컴퓨터의 저장소에만 닿아(`docs/adr/0041`) 그 명령도 `transport 'https' not allowed`로 거절된다. 세션은 안내대로 했다가 한 번 더 막히고 다른 길을 찾느라 시간을 쓴다.

## 범위 밖

- 무엇을 막고 여는지. `git fetch`를 guard가 새로 막지도 않는다(origin이 이 컴퓨터의 폴더면 된다).
- 업데이트 준비 worktree의 글("a plain fetch are open"): 무엇이 열려 있는지 말할 뿐 하라고 권하지 않는다.
- 사람에게 보이는 `git fetch --unshallow` 안내(`auto/text.mjs`): 사람이 자기 터미널에서 한다.

## 용어

새 용어 없음.

## 결정

| 항목 | 선택지 | 고른 것 | 이유 |
|---|---|---|---|
| 세션의 글 | 실행기가 받아 온다 + 지금 있는 것으로 계속 / 앞의 것만 / BLOCKED 안내를 더함 | 앞부분(왜 막는지)은 두고 뒷부분만 "the runner brings main, and git in this session reaches only repositories on this computer: go on with origin/main as it is" | 다음에 할 일이 없으면 다른 길을 찾음. BLOCKED는 리더의 첫 글에 이미 있고 검토자에게는 맞지 않음 |
| 세션을 알아보는 법 | `PMX_AUTO_RUN` / `GIT_ALLOW_PROTOCOL=file` | `PMX_AUTO_RUN`이 있는지 | guard의 다른 곳과 같음. 뒤의 것은 사람이 스스로 정했을 수 있음. 글만 고르고 막는 판단에는 쓰지 않음 |
| 그냥 `git fetch origin` | 막지 않음 / 막음 | 막지 않음 | git이 이미 거절하고, origin이 이 컴퓨터의 폴더면 되는 명령임 |

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 글은 영어 (추정): guard의 다른 글과 같다

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 없음
