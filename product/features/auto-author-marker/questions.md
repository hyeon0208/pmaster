# T-038 결정 질문: 자율 작업의 기록 표시를 프로젝트 언어로

배경: 자율 작업 리더는 progress.md와 결정 기록(docs/adr)에 누가 정했는지를 `자율 작업`이라는 한국어로 적는다(`(by 자율 작업)`, `approved: … by 자율 작업`, `Status: accepted by 자율 작업 (not reviewed by a person)`, `reviewers: 1 (by 자율 작업, …)`). `docsLanguage`가 en·zh인 프로젝트에도 한국어가 남는다. 실행기(`scripts/lib/auto/main.mjs`의 `taskFacts`)는 머지된 커밋에서 `decision: … (by 자율 작업)` 줄을 읽어 아침 보고서의 "AI가 정한 것"을 만들고, 확인 못 한 줄에서는 이 표시를 뗀다. 작업 줄의 요구: 언어별로 적고 읽을 때는 세 언어를 모두 알아듣게.

1. **말**: ko `자율 작업`(그대로), en `autonomous work`, zh `自主工作`(보고서 제목·PR 본문과 docs의 중국어 대부분이 쓰는 말). 추천대로 할지.
2. **바꾸는 범위**: (a) 이름만 바꾸고 `by`, 반각 괄호, `approved:`, `Status: accepted by … (not reviewed by a person)`은 영어 그대로 (b) 표시 전체를 번역. 추천: a. `scripts/review`와 상태 계산이 `(by …)`·`approved:`를 읽고, 사람 승인 줄도 같은 꼴이다.
3. **읽는 법**: 정한 것 줄은 세 언어의 이름을 모두 받는다. 거기에 (a) 정확히 같은 글자만 (b) 영어 대소문자와 중국어 글에서 흔한 전각 괄호 `（by 自主工作）`도 받음. 추천: b. 못 읽으면 보고서에서 그 결정이 소리 없이 빠진다.
4. **이미 적힌 기록**: 예전 en·zh 프로젝트의 한국어 표시는 고치지 않고 계속 읽는다. 추천대로 할지.
