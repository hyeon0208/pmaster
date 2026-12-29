---
description: Read when you wonder why a broken wiki link fails check:docs while a stale page is only listed, why a page carries a "compared with the code" line with a commit of the base branch, or want to run the wiki check by itself.
---
# 0066 위키 점검은 명령이 세고 AI가 견주며, 끊어진 링크만 막는다

- 날짜: 2026-12-30
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/wiki-lint/` (TASKS.md T-136). 큰 기획은 `product/features/service-wiki/intent.md`(사람 승인)

## 맥락

작업 끝의 기록(0065)은 그 작업이 고친 페이지만 본다. 이미 어긋난 페이지, 서로 다른 내용, 아무도 쓰지 않은 주제는 찾지 못한다. 승인된 기획은 네 가지를 "찾아 보여 준다"와 "낡은 페이지는 알리기만 함"까지 정했다.

## 선택지

| 정할 것 | 고른 것 | 고르지 않은 것과 까닭 |
|---|---|---|
| 나누는 법 | 셀 수 있는 것은 명령, 읽어야 아는 것은 `/pmx-wiki check`의 AI | 지침만: AI가 매번 다르게 셈. 명령만: 서로 다른 내용을 찾지 못함 |
| 끊어진 링크 | `check:docs`가 실패 | 알리기만: 점검하지 않으면 남음. 이미 끊어진 링크가 있는 프로젝트는 업데이트 뒤 한 번 고쳐야 함 |
| 링크가 맞는지 보는 곳 | git이 무시하지 않는 파일의 이름, 대소문자까지 | 디스크: `docs/raw/`나 대소문자만 다른 링크가 맥에서 통과하고 CI에서 실패함 |
| 낡았을 수 있는 페이지 | `paths`의 코드와 페이지가 이름을 댄 파일이 나중에 바뀜 | `paths`만: 일부러 적게 쓰는 칸이라 나머지 페이지가 늘 새것으로 보임 |
| 여전히 맞는 페이지 | 페이지 끝에 날짜와 견준 커밋 한 줄 | 프론트매터의 칸: 형식과 검사를 함께 바꿔야 함. 표시 없음: 같은 페이지가 늘 다시 나옴 |
| 적는 커밋 | 기준 브랜치와 갈라진 커밋 | 지금 커밋: squash 머지를 하면 main에 남지 않음 |
| 돌리는 때 | 사람이 부를 때 | 세션 시작마다: 매번 git을 읽고 곧 안 보게 됨 |

## 결정

- 명령(`scripts/lib/wiki-check.mjs`)은 아무것도 막거나 고치지 않는다. 볼 수 없었던 것이 있으면 2로 끝난다.
- 끊어진 링크만 `check:docs`가 막는다. 맞고 틀림이 분명한 것은 이것뿐이다.
- AI가 찾은 것은 두 쪽의 자리와 함께 보여 주고, 사람이 고른 것만 쓴다.

자세한 규칙은 [위키 점검](../wiki/architecture/wiki-check.md)에 있다.

## 결과

- 파일을 옮기거나 지우는 PR은 그 파일을 가리키는 위키 링크도 고쳐야 한다.
- 오타만 고친 커밋도 페이지를 새것으로 만든다. 고친 뜻은 명령이 알 수 없다.
