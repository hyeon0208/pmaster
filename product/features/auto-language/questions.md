# T-028 결정 질문: /pmx-auto 안내·시작 화면·보고서 글을 docsLanguage로

배경: `/pmx-auto`의 사람에게 보이는 글이 `docsLanguage`가 en·zh인 프로젝트에서도 한국어로만 나온다. T-015(status-language)는 `/pmx-status`의 글을 ko·en·zh 표로 고르고, 설정이 없거나 모르는 값이면 en, 모델에게 주는 문장은 영어로 두었다. 작업 줄의 파일은 `scripts/lib/auto/hook.mjs`, `scripts/lib/auto/report.mjs`이고, 시작 화면은 `scripts/lib/auto/main.mjs`의 `check`·`prepare` 출력과 `.claude/skills/pmx-auto/SKILL.md`가 만든다.

1. **범위**: (a) hook·report만 (b) 거기에 시작 화면(`check`, `prepare`, SKILL.md), 진행 보기(`watch.mjs`), 실행기가 run.json·PR·보고서에 남기는 글(보류 이유, 최종 점검, PR 본문)까지 (c) b에 더해 `scripts/pmx-config auto`의 소개 글까지(hook이 사람에게 이 명령을 치라고 안내함). 추천: c. 하나라도 빠지면 영어 프로젝트의 보고서나 안내에 한국어가 섞인다.
2. **시작 질문**: hook은 질문 글이 `자율 작업을 시작할까요?`로 시작하고 답이 `시작`일 때만 승인으로 적는다. 언어별 질문·선택지를 코드의 표에 두고 `prepare`가 그대로 출력하며, hook은 (a) 설정된 언어의 짝만 (b) 세 언어의 짝이면 모두 받는다. 추천: a. 사람이 본 화면과 승인의 짝이 하나로 정해진다.
3. **기록 표시**: 리더가 progress.md에 적는 `(by 자율 작업)`, `확인 못 함`을 실행기(`taskFacts`)가 읽어 보고서를 만든다. (a) 그대로 둔다(영어 보고서에 `확인 못 함` 줄이 그대로 보임) (b) `확인 못 함`만 언어별 말로 적게 하고 읽을 때는 세 언어를 모두 알아듣는다 (c) 둘 다 언어별로. 추천: b. `(by 자율 작업)`은 보고서에 보이지 않는다.
4. **언어를 고르는 때**: 실행기는 시작할 때 `run.json`에 언어를 적고 그 실행이 끝날 때까지 쓴다. hook과 터미널 명령은 지금 설정을 읽는다. 추천대로 할지.
5. **설정이 없거나 모르는 값**: en(T-015와 같음). 추천대로 할지.
