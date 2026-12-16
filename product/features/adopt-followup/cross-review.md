# adopt-followup cross-review

## code (2026-12-16, 1 reviewer: Claude 일반 에이전트)

| 지적 | 처리 |
|---|---|
| high: 프로젝트 .gitleaks.toml이 다른 파일을 extend하면, 한 단계 더 감싼 임시 설정에서 기본 규칙이 빠져 모든 파일 검사가 약해짐(재현됨) | 반영: 감싸지 않고 프로젝트 설정 뒤에 allowlist를 붙임. 회귀 테스트 추가(옛 코드에서 실패 확인) |
| low: Grep의 glob(.env*)이 막히지 않음 | 반영: Grep glob도 .env 파일이면 막음, 테스트 추가 |
| low: .env.sample·.env.template·.env.d.ts 등도 막힘 | 그대로: 지휘 세션 기본값(".env.example 제외 모든 .env*"). 남은 위험으로 PR에 적음 |

## PR #40 검토(t12p, 2026-12-16)

| 지적 | 처리 |
|---|---|
| guard .env 차단이 `ti.paths` 배열을 안 봄 | 반영: 보호 경로 검사처럼 `ti.paths` 포함. 재현 테스트(`paths: ["src/a.ts", ".env"]`) 먼저 실패 확인 |
| 프로젝트 .gitleaks.toml의 상대 `[extend] path`가 임시 설정 기준으로 풀림 | 반영: check-secrets가 저장소 루트에서 gitleaks를 돌림. 다른 폴더에서 부를 때 옛 코드는 gitleaks 오류(목록 파일도 실패), 고친 뒤 통과·다른 파일은 "Secret found"로 잡힘 확인 |
