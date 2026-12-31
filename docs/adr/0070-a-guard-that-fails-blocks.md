---
description: Read when you wonder why a call is refused when the guard hook times out or fails, why the plan and docs hooks still let calls through then, or want to add a second layer behind the guard.
---
# 0070 guard가 시간을 넘기거나 실패하면 막는다

- 날짜: 2026-12-31
- Status: accepted by hyeonjun
- 작업: TASKS.md T-121

## 맥락

Claude Code는 PreToolUse hook이 제한 시간을 넘기거나 0과 2가 아닌 코드로 끝나면 그 호출을 그냥 실행한다. 그래서 guard가 멈춘 순간에는 막아야 할 명령도 지나갔다.

## 선택지

| 정할 것 | 고른 것 | 고르지 않은 것과 까닭 |
|---|---|---|
| guard가 끝나지 않을 때 | `onFailure: "block"`으로 막음 | 전처럼 지나가기: 위험한 명령도 지나감 |
| 두 번째 막 | 더 두지 않음 | `permissions.deny`에 고정된 꼴: 같은 목록을 두 곳에서 관리함. 배포 권한 나누기: 하지 않기로 함 |
| 기획·문서 hook | 그대로 둠(지나감) | 함께 막기: 문서 hook은 판단할 수 없으면 알리고 지나가기로 정했음(`docs/adr/0003`) |

## 결과

- 컴퓨터가 아주 바쁘면 괜찮은 명령도 막힐 수 있다. 다시 하면 된다.
- Claude Code 2.1.295 이상에서만 듣는다. 더 낮은 버전이 이 값을 어떻게 다루는지는 공식 문서에 없고 확인하지 않았다.
- 연결한 프로젝트는 pmaster 새 버전을 가져올 때 이 설정을 받는다.
- Codex는 0.163.0에서 이 값을 듣지 않는다. 거기서는 hook 명령이 실패를 종료 코드 2로 바꾸고, 시간 초과는 막지 못한다.
