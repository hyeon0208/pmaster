# /pmx-status 글을 문서 언어로 (status-language) intent

- 상태: 승인 (2026-12-17, 자율 작업이 정함 — 사람 검토 없음)
- 날짜: 2026-12-17
- 계기: TASKS.md T-015. `/pmx-status`, 세션 시작 요약, 이어 하기 안내의 사람에게 보이는 글이 `docsLanguage`가 en·zh인 프로젝트에서도 한국어로만 나옴.

## 한 장 요약

| 항목 | 내용 |
|---|---|
| 무엇 | `scripts/lib/status.mjs`가 만드는 사람에게 보이는 글(목록의 칸 이름, 단계 이름, 자세히, 다음 할 일, 커밋 안 한 파일 줄, 자율 작업 줄, 세션 시작 요약, 이어 하기 안내 말)을 `workflow.config.json`의 `docsLanguage`(en·ko·zh)로 고른다 |
| 누가 | `docsLanguage`가 en이나 zh인 프로젝트에서 pmaster를 쓰는 사람 |
| 그대로 | ko 프로젝트의 글(지금과 같음), 모델에게 주는 영어 문장(이어 하기 안내 본문, 매 입력 단계 줄), 단계 키(`build` 등), 계산 규칙 |
| 성공 기준 | en·zh 설정에서 `/pmx-status`·세션 요약에 pmaster가 만든 한글이 없고, 요약이 보여 주는 이어 하기 말을 hook이 알아듣는다. 설정이 없으면 영어 |

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->

| 결정 | 고른 것 | 다른 선택지 | 근거 |
|---|---|---|---|
| 설정이 없거나 모르는 값일 때 | 영어(en) | 한국어(지금 동작) | 스키마·docs/configuration.md의 기본값이 en, protected-ask·docs-index도 en으로 떨어짐. pmx-init·adopt는 늘 값을 씀. 기존 테스트 fixture에 `docsLanguage: "ko"` 한 줄 추가(단언은 그대로) |
| 무엇을 옮기나 | 사람에게 보이는 글만. 모델용 영어 문장은 그대로, 그 안에 인용되는 단계 이름만 문서 언어(옆의 영어 키는 그대로) | 모델용 안내까지 번역 | 모델 동작이 번역에 기대지 않게, 문장 세 벌을 맞출 일이 없게 |
| zh의 이어 하기 말 | 중국어 말 몇 개를 입력 전체 일치로 더함(`接着做`, `接着干`, `继续之前的工作`, `继续刚才的工作`, `继续上次的工作`, `恢复工作` 등), 요약은 `"接着做"`를 보여 줌. 맨 `继续`·`继续说`·`继续解释`는 안 받음 | 중국어 글 안에 영어 `"resume"`을 보여 줌 | 보여 준 말을 hook이 못 알아들으면 아무 일도 안 일어남. 맨 `继续`는 영어 `continue`처럼 답을 이어 달라는 말 |
| 끝 문장부호 | 중국어 `。！？`도 떼고 본다 | 그대로 | `接着做。`처럼 치는 경우 |
| 글 표 자리 | status.mjs 안 `TEXT = { ko, en, zh }` 표(protected-ask와 같은 꼴), 설정은 status.mjs의 config()로 읽음 | docs-index.mjs의 docsLanguage() 가져오기 | 이미 config()가 있고 새 import가 없음 |
| 목록 칸 너비 | 언어마다 가장 긴 칸 이름 + 1 (ko는 지금처럼 10) | 고정 10 | 영어 `In progress`(11자)가 10을 넘음 |
| `/pmx-auto` hook(auto/hook.mjs)의 한국어 글 | 이 작업에서 빼고 TASKS.md에 따로 적음 | 함께 고침 | 작업 줄의 파일이 status.mjs, 다른 주제 문서(autonomous-work)와 테스트, 작게 되돌리기 쉽게 |

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 없음. 글만 바뀌고 기록·데이터 형식은 그대로다.

## 하지 않는 것

- `/pmx-auto` hook·보고서의 한국어 글(TASKS.md 새 항목).
- 모델에게 주는 영어 안내의 번역.
- 이어 하기 말 고르기를 hook에서 빼는 설계(T-025 ⑥).
