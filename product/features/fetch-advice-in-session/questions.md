# fetch-advice-in-session 결정 질문 (scripts/pmx-auto decide, 2026-12-27)

고른 것과 이유는 progress.md의 decision 줄에 있다. 계획 전체는 `product/features/fetch-advice-in-session/intent.md`.

배경: `scripts/lib/guard.mjs`의 `movesTracking`은 origin의 추적 ref를 바꾸는 git 명령을 막고 이렇게 알린다: "… can move or drop origin's remote-tracking refs, which verify compares with; `git fetch origin` updates them (a person runs anything else)". 자율 작업의 세션에서는 git이 이 컴퓨터의 저장소에만 닿아 그 명령도 거절된다(docs/adr/0041). main은 실행기가 받아 온다. 막는 것은 그대로 두고 글만 고친다.

1. **자율 작업 세션의 글**: (a) "the runner brings main into this session, where git reaches no server: go on with origin/main as it is"(추천. 까닭과 다음에 할 일을 함께 말함) (b) "the runner brings main"만 (c) (a)에 "꼭 필요하면 BLOCKED로 끝내라"를 더함(리더의 첫 글에 이미 있고, 검토자에게는 맞지 않음).
2. **세션을 알아보는 법**: (a) guard의 다른 곳처럼 `PMX_AUTO_RUN`이 있는지(추천. 리더, 검토자, decide가 모두 같은 제한을 받음) (b) `GIT_ALLOW_PROTOCOL=file`인지(제한 자체를 보지만 사람이 스스로 정했을 수도 있음).
3. **그냥 `git fetch origin`을 guard가 막고 까닭을 말할까**: (a) 막지 않음(추천. git이 이미 거절하고 까닭을 말하며, origin이 이 컴퓨터의 폴더면 되는 명령임) (b) 막음.
