# ai-docs-english progress

- 2026-12-23 task: T-071
- 2026-12-23 reviewers: 1-5 (by hyeonjun)
- 2026-12-23 작은 기능: 검사 하나와 문서만 바뀜(AI가 정함)
- 2026-12-23 review: plan 1 reviewers, 8 findings (6 fixed)
- 2026-12-23 approved: intent and acceptance, 작업 지시에 적힌 범위만 by hyeonjun: 번역본 제거, AGENTS.md 규칙, check:docs가 막기, 설치와 업데이트 영향 확인, 검토자 1-5
- 2026-12-23 사람 확인 필요(승인 아님): 완료 기준 4개의 글과 verify 명령, intent의 "AI가 혼자 정한 것". 화면 없는 세션이라 묻지 못함
- 2026-12-23 approval: ADR 0012(서명 정책) 확정 by hyeonjun. 0013과 0014는 확인 전
- 2026-12-23 red: 새 테스트 4개와 pmx-init 테스트 1개 실패 확인. 번역본이 남아 있고 규칙과 차단이 아직 없음
- 2026-12-23 보호 파일: scripts/check-docs.mjs와 scripts/lib/install/install.mjs는 guard가 막음(bypassPermissions). 패치 .pmaster/corrections/T-071/check.patch(Git에 들어가지 않아 따로 옮겨야 함)를 사람이 `git apply`한 뒤 커밋해야 끝남. TASKS.md의 완료 처리도 패치에 있음. 적용 전에는 aden-blocked와 aden-connected가 실패함
- 2026-12-23 증명: 새 검사는 번역본이 있는 main에서는 실패하는 것이 맞아, 번역본을 지운 커밋을 기준으로 prove-check를 돌림
- 2026-12-23 review: code 5 reviewers, 12 findings (8 fixed)
- 2026-12-23 verify: 패치를 적용한 사본에서 scripts/verify NOT VERIFIED. 완료 기준 215개와 red 검사 4개는 통과, root-test-scripts에서 테스트 1개 실패(cross-review "criterion 3"). 이 컴퓨터에 codex가 설치돼 있어 "설치 안 됨"을 기대하는 단언이 깨짐. main에서도 같은 실패. VERIFIED는 CI에서 확인해야 함
- 2026-12-23 self-correct: nothing due
- 2026-12-23 re-review: CLEAR (content:a86c872cdc62)
- 2026-12-23 위 re-review는 패치를 적용한 내용의 key임. 적용 뒤 다른 파일이 바뀌면(main 합치기 포함) 다시 보기가 필요함
- 2026-12-23 approved: intent and acceptance (4 items) by hyeonjun ("승인": 연결된 프로젝트의 옛 번역본은 막지 않음, 자동 검사는 docs/reference-code/만)
- 2026-12-23 approval: 보호 파일 패치(scripts/check-docs.mjs, scripts/lib/install/install.mjs) by hyeonjun, 적용함
