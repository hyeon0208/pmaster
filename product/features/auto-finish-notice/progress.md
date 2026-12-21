# auto-finish-notice 진행 기록

- 2026-12-21 task: T-049
- 2026-12-21 reviewers: 1 (by hyeonjun, 앞선 요청과 같게)
- 2026-12-21 작은 기능: 스크립트 한 곳(scripts/lib/auto), 새 라이브러리·설정 없음
- 2026-12-21 approved: intent and acceptance (6 items) by hyeonjun — "기본 알림 + 해당 세션 터미널에도 작업 완료 안내 응답하도록해."
- 2026-12-21 review plan(bugs-1): 반영 — ① Monitor가 30분에 끊겨 끝을 놓침 → `watch --wait`를 백그라운드로, SKILL 확인을 기준에 ② 시작 실패가 옛 실행 결과로 보임 → 띄운 실행기 pid 기록(start.json)으로 판단, 시작 못 함과 이유 ③ 재부팅 뒤 pid 재사용 → 부팅 시각보다 오래된 run.json은 죽은 것으로 ④ 알림 시간 제한, 보고서 실패와 무관하게 알림 ⑤ 압축(compact) 뒤에는 창 안내를 넣지 않음. 반영 안 함 — `--wait`가 shown.json을 남기기: 끝 요약이 두 번 나오는 편이 놓치는 것보다 나음
- 2026-12-21 확인 못 함(예정): 실제 알림 표시(macOS는 사람이 확인, Windows는 이 컴퓨터에서 볼 수 없음)
