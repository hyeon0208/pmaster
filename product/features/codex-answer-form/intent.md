# Codex에게 답의 형식을 전용 옵션으로 정해 주기 (codex-answer-form) intent

- 상태: 승인 (2026-12-26, 자율 작업). TASKS.md T-170.

인터뷰 생략: 누가 왜 쓰는지와 정할 것이 T-170과 `product/features/one-answer-rule/`에 적혀 있음.

## 한 장 요약

- 무엇·누구: 구독 중인 Codex를 검토자로 쓰는 사람의 자율 작업에서, 실행기가 Codex에게 답의 형식을 글로만 부탁하지 않고 `codex exec --output-schema`로 정해 준다.
- 성공 기준: `acceptance.json`의 4개.

| 항목 | 결정 | 근거 |
|---|---|---|
| 보내는 형식 | Codex용 엄격한 형식을 `REVIEW_SCHEMA`에서 코드로 만들어 보냄 | `codex exec`는 형식을 늘 엄격 모드로 보냄. 엄격 모드는 모든 칸이 필수, 다른 칸 금지, 모르는 값은 `null`이라 `REVIEW_SCHEMA` 그대로는 거절됨. 손으로 하나 더 적으면 둘이 어긋남 |
| `null` | 이 형식으로 물은 답에서만, 선택 칸(`perspective`, `file`, `line`, `summary`)의 `null`을 없는 것으로 봄 | 우리가 `null`을 적으라고 한 답임. Claude와 다른 외부 모델의 `line: null`은 T-160의 완료 기준대로 계속 틀린 형식 |
| 답을 세는 규칙 | `judgeAnswer`와 `REVIEW_SCHEMA`의 조건은 그대로 | 머지를 여는 규칙을 느슨하게 하지 않음 |
| 옵션을 모르는 옛 Codex | 다시 부르지 않고 Claude가 자리를 맡음 | 이 옵션은 0.41.0부터 있고, 이미 늘 넘기는 `--strict-config`는 0.130과 0.135 사이에 생김. 옵션을 모르는 버전은 지금도 실패함 |
| 형식을 OpenAI가 거절할 때 | 다른 실패와 같음: 다시 부르지 않고 Claude가 맡으며, 까닭을 기록에 남김 | 다시 부르면 코드가 두 번 나감. 의견 셋이 모두 같음 |
| 어느 부름에 쓰나 | 실행기의 검토 자리만 | `scripts/review`, `scripts/cross-review`, decide는 사람이나 리더가 읽는 글을 받음 |

- AI가 혼자 정한 것: 4개 (아래 절)
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

1. `REVIEW_SCHEMA`에서 Codex용 형식을 만든다: 객체마다 모든 칸을 `required`에 넣고 `additionalProperties: false`, 선택 칸의 `type`에 `"null"`을 더하고, 모든 칸에 `type`을 둔다.
2. `callReviewer`가 형식을 받으면 Codex에게 준 임시 폴더에 파일로 쓰고 `--output-schema`로 넘긴다. 형식을 받지 않은 부름의 인자는 지금과 같다.
3. Codex에게 가는 지시문은 모르는 선택 칸을 빼라는 말 대신 `null`로 두라고 한다. 다른 외부 모델의 지시문은 그대로다.
4. Codex의 답은 선택 칸의 `null`을 뺀 뒤 지금의 `judgeAnswer`로 센다. 필수 칸의 `null`은 그대로 남아 틀린 형식이 된다.
5. Codex가 실패한 까닭은 stderr의 마지막 줄이 아니라 줄 맨 앞이 `error:`인 마지막 줄 하나로 적는다. 그 뒤가 여러 줄 JSON이면 `message`만 적는다. 그런 줄이 없으면 지금처럼 마지막 줄이다. Codex가 되풀이해 찍은 지시문의 줄은 보지 않는다(코드가 까닭에 섞이지 않게). 옵션을 모르거나 형식을 거절당하면 마지막 줄은 `--help` 안내나 `}`라서 까닭을 알 수 없다. 이 문구는 `callCodex`를 쓰는 모든 부름(`scripts/review`, `scripts/cross-review`, decide)에서 바뀐다.

## 왜

형식을 지시문으로만 알려서, 작은 칸 하나가 틀려도 그 검토가 세어지지 않고 Codex는 그 실행의 나머지 작업에서도 빠진다.

## 범위 밖

- 실제 Codex로 확인하는 것: T-111이 사람의 허락을 먼저 받으라고 함. `TASKS.md`의 T-111에 이 형식이 받아들여지는지, 형식 때문에 자리를 잃는지를 볼 것으로 더함.
- 다른 외부 모델(HTTP)의 형식 옵션(`response_format`): 모델마다 지원이 다름.
- 형식을 서버가 거절했을 때 형식 없이 다시 부르는 것: 코드가 두 번 나가고, 거절되는지 아직 모름.

## 용어

없음 (새 용어를 쓰지 않음)

## 결정

위 표와 같음. 끝나면 `docs/wiki/architecture/autonomous-review.md`를 고친다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 프로젝트 `crossReview`에 켜진 Codex 자리에도 같이 씀 (추정): 같은 명령이고 같은 규칙으로 셈
- 형식을 지시문에도 그대로 적음 (추정): 지금처럼 모델이 칸의 뜻을 지시문에서 읽고, 비용이 거의 없음
- 실제 Codex로 확인하기 전에 켬 (추정): 서버가 이 형식을 거절하면 Codex 검토가 실행마다 첫 부름에서 실패하고 그 실행 내내 빠짐. 그때도 Claude가 자리를 맡아 머지는 안전하고 까닭이 기록과 보고서에 남음. 형식은 OpenAI 문서의 규칙대로 만들고 테스트가 그 규칙을 봄
- "자리를 잃는 일이 줄었는지"는 완료 기준에 넣지 않음 (추정): 지금까지의 실행 12개에 Codex가 답한 검토가 하나도 없어 견줄 기록이 없음

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 없음
