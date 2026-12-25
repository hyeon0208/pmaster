# 자율 작업 문서를 위키로(wiki-autonomous-work) intent

- 상태: 자율 작업이 정함 (2026-12-26, 사람 검토 없음)
- 계기: TASKS.md T-137. 큰 그림은 `product/features/service-wiki/intent.md`(hyeonjun 승인, 2026-12-25)

## 한 장 요약
- 무엇·누구: pmaster를 쓰는 사람과 AI가 자율 작업(`/pmx-auto`)에 관한 것을 위키에서 종류별로 찾는다. 지금은 304줄짜리 주제 문서 하나에 사용법, 정책, 구조, 한계가 섞여 있다.
- 성공 기준: `acceptance.json` 5개. 원본의 결정·규칙·남은 문제가 하나도 빠지지 않았음을 만든 쪽이 아닌 검토자가 대조한 뒤에만 원본과 견본을 지운다.
- 결정표:

  | 항목 | 결정 | 근거 |
  |---|---|---|
  | 페이지 | 견본의 5쪽에, 구조 쪽을 주제별로 나눠 모두 12쪽 | 견본은 사용자 승인. 페이지는 100줄 안팎 |
  | 읽기 연결 | 실행기 전체 쪽이 원본의 `paths`를 모두 갖고, 나머지는 자기 파일만. `main.mjs`는 모든 구조 쪽에 | 고치는 파일의 규칙은 지금처럼 반드시 읽게 하고, 상관없는 것은 읽지 않게 |
  | 글 | 구조 쪽은 원본 문장을 거의 그대로, 기능·정책 쪽은 짧게 | 빠지거나 뜻이 바뀌지 않게 |
  | 한계 | 주제의 쪽마다 "한계"와 "확인하지 않은 것" | 고칠 때 바로 보임 |
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

| 페이지 (`docs/wiki/`) | 담는 것 | `paths` |
|---|---|---|
| `features/autonomous-work.md` | 켜기, 시작, 지켜보기, 멈추기, 이어 가기, 알림, 쓸 수 없는 때, 예정 | 없음 |
| `policy/autonomous-merge.md` | 사람이 승인하는 것, 머지 조건, 검토자 수, 예외, 바뀐 기록 | gate, review/lineup, main |
| `architecture/autonomous-runner.md` | 흐름, 역할, 판정 장치 고정, 상태 파일, 모든 파일에 걸리는 규칙, 어느 파일이 어느 쪽인지 | 원본의 네 개 |
| `architecture/autonomous-parallel.md` | 함께 만들기, 함께 쓰는 `.git`, 실행기가 origin에 닿는 길 | order, shared-git, origin, main |
| `architecture/autonomous-merge-gate.md` | 머지 판정, 빠른 절차, main CI, main 읽기, 완료 기준, 막힘, 되돌리기 | gate, ci, criteria, claude, main |
| `architecture/autonomous-judging.md` | 따로 만든 저장소에서 판정, 진짜 커밋 읽기 | copy, shared-git, auto/review, review/change, main |
| `architecture/autonomous-review.md` | 검토자 배정과 수, Codex, 답을 세는 조건, 최종 점검 | review/, auto/review, claude, main |
| `architecture/autonomous-start.md` | 시작 승인, main 보호 규칙 확인, 끝 알리기, 글의 언어 | hook, notify, text, watch, report, state, ci, main, pmx-auto |
| `architecture/autonomous-resume.md` | 재개, 봉인, 재개 때의 완료 기준 확인 | record, criteria, state, freeze, main |
| `architecture/autonomous-sessions.md` | 세션의 권한과 끊기, 의존성 설치, 고정 검사의 로그 | claude, freeze, check-logs, report, main |
| `decisions/autonomous-work.md` | 무엇을 왜 골랐나, 결정 기록 링크 | 없음 |
| `lessons/autonomous-work.md` | 겪은 일과 바꾼 것 | 없음 |

- 원본의 줄마다 옮긴 곳이나 옮기지 않은 이유를 `moved.md`의 표에 적는다. 테스트가 읽으므로 끝난 기획서를 정리하는 T-143에서도 남긴다.
- 어느 파일이 어느 쪽인지는 실행기 전체 쪽의 표에 적는다. 넓은 `paths`가 있어 작은 쪽에서 파일이 빠져도 검사는 실패하지 않으므로 검토자가 이 표를 본다.
- 원본을 가리키던 곳을 새 페이지로 고친다: `docs/configuration.md`, `docs/documents.md`(세 언어), 결정 기록 0002·0022·0023(경로만), `docs/topics/pmx-update.md`, `scripts/test/one-reviewer-default.test.mjs`, `TASKS.md`의 열린 작업.
- 견본이 원본보다 오래돼 다른 곳은 원본을 따른다.

## 왜
- 사용법 하나를 알려고 304줄을 읽어야 하고, 규칙과 한계가 섞여 지금 무엇이 참인지 찾기 어렵다.
- 파일 하나를 고쳐도 원본 전체를 읽어야 한다. 다만 `main.mjs`는 모든 것이 모인 파일이라 이 작업 뒤에도 거의 다 읽는다. T-131이 파일을 나눌 때 `paths`를 좁힌다.

## 범위 밖
- 다른 주제 문서 3개와 `docs/project/`(T-142), 끝난 기능의 기획서(T-143)
- 끝난 작업의 줄과 기획서·진행 기록에 적힌 옛 경로: 그때의 기록이라 그대로 둔다.
- `product/features/one-reviewer-default/acceptance.json`의 옛 경로: 승인된 기준이라 고치지 않는다.
- `scripts/lib/install/install.mjs`의 `PMASTER_ONLY`에 남는 옛 경로: 해가 없고, 주제 문서를 모두 옮기는 T-142에서 함께 뺀다.
- 원본에 적힌 동작이 코드와 맞는지 다시 확인하기

## 용어
없음

## 결정
- 구조 쪽에서 원본의 문장을 옮기며 고치는 것은 자리를 가리키는 말("위", "아래")과 나눈 문장의 처음과 끝뿐이다.
- 머지 조건과 검토자 수는 정책 쪽에만 적고, 판정하는 순서와 구현 규칙은 구조 쪽에 적어 서로 링크한다.
- 고치지 않은 안전장치의 틈은 무엇을 막지 못하는지와 작업 번호만 옮기고, 넘어가는 방법은 뺀다(위키 규칙). 뺀 줄은 `moved.md`에 적는다. git 기록에는 이미 있어 숨기려는 것은 아니다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 열린 작업의 `files:`에는 그 작업이 바꿀 페이지만 적음 (추정): 모두 적으면 겹치지 않는 작업도 함께 만들지 못함. 모르면 넉넉히 적음
- 위키 페이지의 상대 링크가 끊기면 실패하게 함 (추정): 이번에 페이지끼리 링크가 많이 생김. 더 넓은 점검은 T-136

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음 (지운 문서는 git 기록에서 되살릴 수 있음)
