# T-234 뒤로 실패하는 테스트 고치기 (leftover-tasks-red-tests) intent

- 상태: 자율 작업이 정함 (2026-12-29, 사람 검토 없음)
- 종류: 버그 (TASKS.md T-235, 자율 작업 20261228-120537의 FINAL-FIX)

## 한 장 요약

- 무엇·누구: pmaster를 고치는 사람과 자율 작업이 전체 테스트를 다시 통과시킬 수 있다.
- 성공 기준: 실패하던 테스트 셋이 검사를 느슨하게 하지 않고 통과한다.
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇이 잘못됐나

T-234(#224) 뒤로 `npm run test:scripts`가 실패한다. T-234는 관련 테스트만 돌렸고, 아래 테스트는 다른 파일에 있다.

| 테스트 | 까닭 |
|---|---|
| `auto-resume-record.test.mjs`의 `restored-security-stays-local` | 리더에게 주는 문장에 `progress.md`가 더해졌는데 테스트는 옛 문장을 찾음 |
| `verify-temp-cleanup.test.mjs`의 `every-test-loads-temp-dir`, `direct-temp-refused` | 새 `leftover-tasks.test.mjs`가 임시 폴더를 `tempDir`로 만들지 않음 |

같은 점검에서 `deps-limit-callers.test.mjs`의 `deps-update`도 실패했다. 업데이트가 17.6초 걸렸고 제한은 16초였다. 한가한 컴퓨터에서 따로 돌리면 통과하므로 컴퓨터가 바빠서 난 실패로 본다(추정).

## 고침

1. `auto-resume-record.test.mjs`가 찾는 문장에 `progress.md`를 더한다. 리더에게 주는 문장은 더 엄격해진 것이므로 그대로 둔다.
2. `leftover-tasks.test.mjs`가 `tempDir`을 쓴다. 두 규칙에 예외를 두지 않는다.
3. `deps-limit-helpers.mjs`의 멈춘 설치가 스스로 끝나는 시간(`LIFE_MS`)을 20초에서 40초로 늘린다. 제한은 그보다 4초 짧으므로 36초가 된다. 끊지 못한 설치는 여전히 제한을 넘겨 실패한다.
