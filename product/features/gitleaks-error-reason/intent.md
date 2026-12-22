# gitleaks 오류의 실제 이유 알리기 (T-073)

- 상태: 승인됨(2026-12-22, hyeonjun)
- 종류: 버그

PR #87의 CI(`Verify (base checks)`)에서 `tpl-land`가 "gitleaks not found"로 판정 불가가 됐다. gitleaks는 있었다. 테스트의 가짜 gitleaks가 입력을 읽지 않고 끝나면 쓰기 오류(EPIPE)가 날 수 있는데, `secretProblem`이 모든 실행 오류를 "없음"으로 알렸다.

- 재현: 200KB 입력에서 150번 중 150번 EPIPE. 짧은 입력으로는 재현하지 못했다(CI의 타이밍 문제라는 것은 로그에 근거한 판단).
- 고침: 가짜 도구가 입력을 끝까지 읽는다. "없음"은 정말 없을 때(ENOENT)만 알리고 다른 오류는 이유를 알린다. 어느 경우든 글은 올리지 않는다.
