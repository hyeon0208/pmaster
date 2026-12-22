# 자율 작업의 기록 표시를 프로젝트 언어로 (auto-author-marker) intent

- 상태: 자율 작업이 정함 (2026-12-22, 사람 검토 없음)
- 계기: TASKS.md T-038 (T-028 auto-language의 범위 밖으로 남긴 것)

## 한 장 요약

- 무엇·누구: `docsLanguage`가 en·zh인 프로젝트에서 자율 작업을 쓰는 사람이 progress.md와 결정 기록에서 누가 정했는지를 그 언어로 읽는다.
- 성공 기준: ① 리더가 받는 글의 네 표시(결정, 승인, 결정 기록 Status, 검토자)가 실행의 언어로 된 이름을 쓴다 ② 보고서의 "AI가 정한 것"은 세 언어의 표시를 모두 읽는다 ③ 확인 못 한 줄에서는 세 언어의 표시를 모두 뗀다. ko 프로젝트의 글과 이미 적힌 한국어 기록은 지금과 같다.

| 항목 | 결정 | 근거 |
|---|---|---|
| 말 | ko `자율 작업`, en `autonomous work`, zh `自主工作` | 보고서 제목·PR 본문이 이미 쓰는 말 |
| 바꾸는 범위 | 이름만. `by`, 반각 괄호, `approved:`, `Status: accepted by … (not reviewed by a person)`은 그대로 | `scripts/review`와 상태 계산이 이 꼴을 읽고 사람 승인 줄도 같은 꼴 |
| 읽는 법 | 세 이름 모두. 영어 대소문자, 전각 괄호 `（by …）`, 전각 쌍점 `decision：`, 긴 줄표 `——`도 받음. 쓸 때는 늘 반각 | 못 읽으면 보고서에서 결정이 소리 없이 빠짐. 의견 셋과 검토자 일치 |
| 읽는 자리 | `- <날짜> decision:`으로 시작하고 표시로 끝나는 줄만(끝의 공백·마침표 허용, 날짜는 없어도 됨) | `by autonomous work`는 평범한 영어라, 표시를 인용한 사람의 결정이 AI 결정으로 잡히지 않게. main의 결정 줄 183개는 모두 이 꼴 |
| 언어 | 실행의 언어(`run.lang`), 없거나 모르는 값이면 en | auto-language와 같음 |
| 이미 적힌 기록 | 고치지 않고 계속 읽음 | 기록은 그때의 사실 |

- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

글 표 `scripts/lib/auto/text.mjs`에 이름 한 칸을 세 언어로 더하고, `scripts/lib/auto/main.mjs`의 `leaderPrompt`가 그 이름을 쓰고 `taskFacts`가 같은 표에서 세 이름을 모두 읽는다. 결정 줄과 확인 못 한 줄의 표시 떼기는 같은 정규식을 쓴다. `auto-language.test.mjs`의 no-stray-korean에서 `by 자율 작업` 예외를 빼 코드에 다시 박히면 잡히게 한다(기준은 그대로, 더 엄격해짐). 문서: `docs/topics/autonomous-work.md`(“번역하지 않는 것”에서 뺌), `CHANGELOG.md`.

## 왜

한국어를 모르는 사람은 자기 프로젝트의 기록에서 그 결정을 사람이 했는지 AI가 했는지 읽을 수 없다.

## 범위 밖

- 이미 있는 progress.md·결정 기록 고쳐 쓰기
- `scripts/review`가 전각 괄호가 든 `reviewers:` 줄을 받게 하기: 지금처럼 오류로 알림(소리 없이 빠지지 않음)
- 이름이 아닌 부분(`by`, `decision:`, `approved:`, `Status:`)의 번역

## 용어

없음

## 결정

위 표와 같다. 질문은 `questions.md`, 의견은 `scripts/pmx-auto decide`로 물었다(셋 다 추천에 찬성, 읽는 법을 위처럼 넓히고 조임). 기획 리뷰의 지적과 판단은 `cross-review.md`.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 이 저장소는 ko라 이 작업의 기록은 지금처럼 `(by 자율 작업)`으로 적는다 (추정): 이 실행의 고정 실행기는 한국어 표시만 읽음

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 없음
