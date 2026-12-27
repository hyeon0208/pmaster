# 최종 점검에서 실패한 테스트 셋 고치기 (final-check-red-tests) intent

- 상태: 자율 작업이 정함 (2026-12-28, 사람 검토 없음)
- 종류: 버그 (TASKS.md T-215, 자율 작업 20261227-112738의 FINAL-FIX)

## 한 장 요약

- 무엇·누구: pmaster를 고치는 사람과 자율 작업이 전체 테스트를 다시 통과시킬 수 있다. 새로 만든 프로젝트의 `AGENTS.md`와, 연결한 프로젝트의 `AGENTS.md`에 더하는 pmaster 규칙은 영어로만 되어 있다(사람이 전에 쓴 글은 그대로).
- 성공 기준: 실패하던 테스트 셋이 검사를 느슨하게 하지 않고 통과한다. 사람이 어떤 언어로 자율 작업을 맡겨도 AI가 맡기기 절을 읽는 안내는 남는다.
- AI가 혼자 정한 것: 예문은 영어로, 대화 기록을 읽는 파일은 위험한 작업으로(아래).
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇이 잘못됐나

T-213(#196) 뒤로 `npm run test:scripts`가 실패한다. T-213은 자기 테스트만 돌렸고, 아래 테스트는 다른 파일에 있다.

| 테스트 | 까닭 |
|---|---|
| `pmx-init.test.mjs`의 `criterion 3: only the chosen stack …` | `AGENTS.md`의 새 규칙에 한국어 예문이 있고, 이 글이 새 프로젝트에 그대로 들어감 |
| `pmx-adopt.test.mjs`의 `--yes: only AGENTS.md …` | 위와 같은 글이 연결한 프로젝트에도 들어감 |
| `one-reviewer-default.test.mjs`의 `risky-paths: …` | 새 검사 파일 `scripts/lib/transcript-lines.mjs`가 위험한지 보통인지 정해지지 않음 |

T-213의 테스트 `handover-steps`는 `AGENTS.md`에서 "자율작업"이라는 한국어로 그 규칙을 찾는다. 그래서 두 규칙이 서로 부딪친다.

## 고침

1. `AGENTS.md`의 예문을 `pmx-auto` 스킬에 이미 있는 "please finish the rest as autonomous work"로 바꾼다("in any language and any window"는 그대로). `handover-steps`는 한국어 낱말 대신 `pmx-auto` 스킬의 맡기기 절을 가리키는 줄을 찾고, 그 줄이 영어이며 어느 언어든 된다고 적었는지 본다.
2. `transcript-lines`를 `scripts/lib/review/lineup.mjs`의 `DECIDES`에 더하고, 테스트의 위험한 파일 목록에 적는다. 위험한 작업을 설명하는 주석과 위키 두 쪽에도 "사람이 자율 작업을 맡겼는지 판정하는 코드"를 더한다.

커밋 순서: 완료 기준과 바뀐 테스트(지금 `AGENTS.md`와 `lineup.mjs`에서 실패함)가 먼저, 고침이 다음이다. 위험한 파일 목록에 적으므로 보통 목록에 넣어서는 통과하지 못한다.

## 범위 밖

- 맡기는 말을 알아보는 규칙(`scripts/lib/auto/words.mjs`, `text.mjs`)
- `docs-guard.mjs`의 분류(보통 그대로)
- 스킬에 한국어 예문 더하기: 그 말을 알아들은 뒤에 읽는 글이고, `auto-language.test.mjs`가 그 파일의 한글을 막음

## 결정

| 항목 | 선택지 | 고른 것 |
|---|---|---|
| 예문 | a. `AGENTS.md`를 영어로 / b. 두 설치 테스트가 그 문장만 허용 | a |
| `transcript-lines.mjs` | a. 위험(`DECIDES`) / b. 보통(`ORDINARY_CHECKS`) | a |

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 예문은 영어 (추정): 있던 검사를 느슨하게 하지 않음. `AGENTS.md`는 부르는 말을 원래 언어로 두어도 된다고 하지만, 모든 프로젝트에 들어가는 글은 설치 테스트가 더 엄격함. 사람이 보는 한국어 예문은 위키에 이미 있음
- 위험한 작업으로 봄 (추정): 이 파일이 주는 줄로 사람이 자율 작업을 맡겼는지 판정함. 검토자가 1명에서 2명이 될 뿐이고 되돌리기 쉬움

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음
