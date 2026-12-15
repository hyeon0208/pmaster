# records-cleanup progress

- 2026-12-15 인터뷰 생략: intent가 사람 승인(2026-12-14)을 받았고 목표·성공 기준이 정해져 있음 (by 자율 작업)
- 2026-12-15 reviewers: 1-5 (by 자율 작업, 사람이 정한 값이 없어 설정 기본값)
- 2026-12-15 decision: 같은 실패 연속 횟수는 실수 기록이 아니라 verify가 실행마다 남기는 증거 `result.json`에서 거슬러 센다(intent 되돌리기 어려운 결정 2와 다름) — 실수 기록은 red 단계·작업 없음·판정자·CI에서 줄을 쓰지 않아 성공 기준 2(기존 테스트: red 단계 0줄, 작업 없이도 STOP)와 3(동시 실행)을 지킬 수 없음. 의견자 3명 모두 찬성 (by 자율 작업)
- 2026-12-15 decision: 횟수 근거가 보호된 `.pmaster/state/`에서 나오므로 guard가 증거의 `result.json` 쓰기와 그것을 담은 폴더 삭제를 막는다. 화면 사진 등 drive 폴더 쓰기는 그대로 둔다 — 위험 관점 의견(`rm -rf .pmaster/evidence`로 STOP을 피하지 못하게) (by 자율 작업)
- 2026-12-15 decision: 대화 기록을 찾지 못하면 막지 않고 경고, 일부만 읽은 문서를 Edit하면 읽지 않은 것으로 돌린다 — 막으면 하위 에이전트가 영영 진행하지 못하고, 엄격한 쪽이 단순함 (by 자율 작업)
- 2026-12-15 decision: 실수 기록은 `resolved`·`already-enforced`이고 `resolvedAt`이 90일 지난 줄만 쓸 때마다 같은 잠금 안에서 정리, 날짜가 없으면 남긴다 — intent의 "해결된 줄"과 같은 범위, `task-only`는 반복 실수를 찾는 근거 (by 자율 작업)
- 2026-12-15 decision: `check:docs`가 scripts 코드에 글자 그대로 적힌 `.pmaster/…` 파일 이름이 가이드에 있는지 본다, 가이드는 새 프로젝트에 how-it-works처럼 복사 — 가이드가 낡지 않게, how-it-works 연결이 깨지지 않게 (by 자율 작업)
- 2026-12-15 decision: 증거 실행 폴더 이름을 `YYYYMMDD-HHMMSS-mmm-<임의 4자>`로, 겹치면 다시 만든다 — 같은 초에 두 verify가 같은 폴더에 섞이지 않게(성공 기준 3) (by 자율 작업)
- 2026-12-15 approved: intent and acceptance (8 items) by 자율 작업
