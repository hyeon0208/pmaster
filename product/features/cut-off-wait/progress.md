# cut-off-wait 진행 기록

T-183: 시간제한에 걸린 Codex를 끊는지 보는 테스트가 바쁜 컴퓨터에서도 같은 결과를 냄.

- 2026-12-29 task: T-183
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 size: small — 테스트 파일만 바뀌고 Codex를 끊는 코드는 그대로임
- 2026-12-29 원인: 끊긴 프로세스는 부모(여기서는 시스템의 1번 프로세스)가 거둘 때까지 `kill(pid, 0)`에 살아 있는 것처럼 답함. 테스트는 리뷰가 끝나자마자 한 번만 봄. 거두지 않는 부모를 둔 프로세스를 `SIGKILL`로 끊어 보니 거둘 때까지 1초 동안 계속 답함(이 컴퓨터에서 잼). 실제로 실패한 그때의 상태는 남아 있지 않아 같은 까닭인지 바로 확인하지는 못함
- 2026-12-29 decision: 바로 다음 테스트처럼 사라질 때까지 최대 10초 기다림 — 가짜 Codex의 자식은 스스로 끝나지 않으므로 끊지 못하면 10초 뒤에도 남아 여전히 실패함 (by 자율 작업)
- 2026-12-29 approved: acceptance (bug, 1 items) by 자율 작업
- 2026-12-29 red: `cut-off-wait`가 고치기 전 테스트에서 실패. 끊긴 프로세스가 1초 더 보이면 실제로 봤던 것과 같은 `the child ended too`가 남
- 2026-12-29 구현: 두 테스트가 `until`과 `gone`을 함께 쓰고, 시간제한 테스트도 프로세스가 사라질 때까지 최대 10초 기다린 뒤 확인함. `gone`은 전의 시간제한 테스트처럼 `ESRCH`만 끝난 것으로 봄
- 2026-12-29 확인: 자식은 두고 `codex` 명령만 끊게 망가뜨린 사본에서 시간제한 테스트가 `the child ended too`로 실패함(정말 남은 프로세스를 여전히 잡음). 남은 프로세스는 직접 끝냄
- 2026-12-29 verify: 부하 35(코어보다 많음)에서 완료 기준 1개, `subscription-reviewers.test.mjs`의 테스트 33개, `ci-in-parts.test.mjs`, `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-29 self-correct: nothing due
