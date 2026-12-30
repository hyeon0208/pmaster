---
description: 멈추기 전 확인(Stop hook)이 하는 일: 막지 않는 때, 제한 시간 안에 끝나지 않는 verify, 이미 확인한 내용을 다시 돌리지 않기
paths:
  - scripts/lib/stop-hook.mjs
  - scripts/lib/verify/last-verified.mjs
---
# 멈추기 전 확인(Stop hook)

작업이 In Progress이면 AI가 멈추려 할 때마다 hook이 `scripts/verify`를 돌리고, VERIFIED가 아니면 멈춤을 막는다. 판정은 verify가 하고 hook은 막을지만 정한다.

## 흐름

```mermaid
flowchart TD
  A[멈추려 함] --> B{"돌리지 않는 때인가"}
  B -->|예| Z[허락]
  B -->|아니오| C{"가장 최근 verify가 바로 이 내용을 VERIFIED로 판정했나"}
  C -->|예| Z
  C -->|아니오| D["verify를 돌림 (hook의 제한 1분 전까지)"]
  D -->|VERIFIED| Z
  D -->|"같은 실패 STOP"| Z
  D -->|"그 밖, 끝나지 않음"| E{"maxIterations번 막았나"}
  E -->|아니오| F[막고 할 일을 알림]
  E -->|예| G["허락하고 progress.md에 남김"]
```

돌리지 않는 때:

- 진행 중인 작업이 없음, 기획이 승인을 기다림
- CI가 PR을 판정하는 프로젝트(pmaster 자신도). 머지 전에 CI가 전부 돌린다. 하위 프로젝트(`examples/<이름>`)의 작업은 그래도 여기서 본다.
- 자율 작업의 리더가 `BLOCKED`로 끝냄, 또는 실행기가 CI에 맡김(`PMX_AUTO_CI`)

기본 설정(`git.autoCommit`, `git.autoPush`가 false)에서는 CI가 판정하지 않으므로 이 hook이 돈다.

## verify가 오래 걸리면

Claude Code는 이 hook을 `.claude/settings.json`의 `timeout`만큼만 기다린다(지금 20분, 없으면 10분으로 본다). 끊긴 hook은 "판단 없음"이라 멈춤을 막지 못한다. 검사 하나가 40분까지 걸릴 수 있으므로 hook이 먼저 끊는다.

- hook이 시작한 때부터 재서 제한보다 1분 앞(짧은 제한이면 절반)에 verify와 자손을 모두 끝내고 멈춤을 막는다. 제한은 설정을 읽어 정하므로 사람이 바꾸면 따라간다.
- 막는 글에 적는 것: 돌릴 명령 그대로(자율 작업이면 고정 복사본의 경로), 배경에서 긴 제한 시간으로 돌리라는 것(배경 명령도 보통 10분에 끊긴다), 그동안 턴을 끝내지 말라는 것(끝내면 이 hook이 또 돈다).
- 시간 때문에 막은 것도 `maxIterations`에 센다. 다 쓰고 허락할 때는 `progress.md`에 "시간 안에 끝나지 않음"과 돌던 검사를 남겨 진짜 실패와 구별한다.
- hook 자신이 신호를 받으면 verify에 SIGTERM을 넘겨 스스로 치우게 한다.

## 이미 확인한 내용은 다시 돌리지 않는다

verify가 VERIFIED를 내면 `.pmaster/state/last-verified.json`에 적고, hook은 지금 것이 모두 같으면 verify 없이 허락한다. 이것이 없으면 느린 프로젝트에서는 멈출 때마다 끊기고 다시 막힌다.

| 견주는 것 | 까닭 |
|---|---|
| 내용의 해시(`contentNow`): git이 아는 모든 파일(커밋하지 않은 것도)의 내용, 실행 권한, 링크가 가리키는 곳, 하위 저장소 | 바뀐 것이 있으면 다시 봐야 한다. 기능의 `progress.md`는 뺀다: verify와 hook이 거기에 쓴다 |
| HEAD | verify는 커밋도 검사한다. VERIFIED 뒤에 커밋하면 다시 돌린다 |
| merge-base | 다른 기준과 견준 결과는 인정하지 않는다 |
| 판정한 verify의 폴더 | 자율 작업에서는 고정 복사본의 결과만 센다 |

- 가장 최근 판정만 센다. 뒤의 verify가 VERIFIED가 아니면 기록을 지운다.
- 시작과 끝에 재서 같을 때만 적는다. 도는 중에 바뀐 내용은 검사한 것이 아니다.
- 파일을 읽지 못했거나, 기록이 없거나 깨졌거나, 기준 브랜치를 찾지 못하면 verify를 돌린다.
- 테스트를 다른 컴퓨터가 돌린 결과(CI의 네 부분)로 난 VERIFIED는 적지 않는다.
- hook이 도는 동안 배경의 verify가 끝났을 수 있으므로, 시간이 다 되어 끊은 뒤 기록을 한 번 더 본다.
- 이 기록은 멈춤에만 쓴다. 머지는 CI, judge, `scripts/land`, 실행기의 고정 검사가 저마다 다시 판정한다.

## 알고 받아들이는 것

- 무시되는 파일(`.env`, `node_modules`)이나 환경(도구 버전, 바깥 서비스)만 바뀐 것은 해시로 알 수 없다.
- verify를 직접 돌리지 않고 계속 멈추려 하면 지금 설정에서 최대 76분(19분 네 번) 뒤에 허락되고 기록이 남는다.
- 배경의 verify를 기다리지 않고 멈추면 두 verify가 함께 돌아 느려진다.
- 직접 돌린 verify의 환경 변수는 hook이 고르지 않는다.
- 끝난 verify가 한 번도 없으면 허락한 멈춤이 `/pmx-status`에 "멈춤"으로 나오지 않는다. `progress.md`에는 있다.
- 끊긴 hook 뒤에 Claude Code가 멈춤을 허락하는 것은 문서로만 보았다. hook이 먼저 답하므로 그 동작에 기대지 않는다. 정말로 느린 프로젝트에서 돌려 보지는 않았다.

왜 이렇게 했나: [결정](../decisions/verify.md).

원본: `product/features/stop-hook-slow-verify/`의 기획서와 검토 기록(커밋 4c45bbb2)

코드와 견줌: 2026-12-30 (4c45bbb2d477)
