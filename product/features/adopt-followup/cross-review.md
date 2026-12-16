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

## PR #40 지휘 세션 독립 검토(2026-12-16)

| 지적 | 처리 |
|---|---|
| Grep `path: "."`로 커밋된 .env.prod 검색, glob `*.env*`·`{.env,a}`로 우회 | 반영: 폴더 검색은 그 폴더에서 보이는(무시되지 않은) .env 파일을 git으로 찾아, glob이 없거나 그 파일에 맞으면 막음. glob은 ripgrep 방식(* 가 점으로 시작하는 이름에도 맞음)으로 판정 |
| 심링크 실제 경로 미확인, `ln -s .env x` 허용, MCP의 filePath·paths_include_glob | 반영: 경로는 실제 위치로 판정, ln으로 .env 링크 막음, MCP는 이름에 path·file·glob·include·dir·target이 든 인자를 모두 봄 |
| 문서는 쓰기까지 막는다고 적지만 Bash 쓰기·git add -A 허용 | 문서를 사실대로: 파일 도구만 막고 Bash(cat, echo >>, cp)와 git add -A는 막지 않음. `cp .env.example .env` 같은 정상 작업 때문. 에이전트 커밋은 pre-commit이 막음 |
| `env -u CLAUDECODE`·`CLAUDECODE=`로 pre-commit 사람 판정 우회 | 반영: CLAUDECODE 지우기·비우기(VAR=, env -u/--unset, unset, export, env -i, env -, exec -c) 막음. 스크립트 파일 안에서 지우는 것까지는 못 막음(실수 막기) |
| 옛 [allowlist] 문법이면 check-secrets가 늘 실패 | 반영: 임시 설정에서 [allowlist]를 같은 뜻의 [[allowlists]]로 바꿈(gitleaks 8.30.1로 확인) |
| [extend] path 대상 파일도 보호 | 반영: .gitleaks.toml에서 이어지는 extend 대상(5단계까지, 루트 기준·파일 폴더 기준 둘 다)을 guard가 보호. CODEOWNERS에는 프로젝트마다 달라 넣지 못함 |
| committedEnvFiles의 `./.env.prod` | 반영: 스키마가 `.`·`..` 조각을 거부, 코드도 정규화된 경로만 받음 |

## 독립 재검토(1명, 2026-12-16) — 위 반영 뒤

| 지적 | 처리 |
|---|---|
| ripgrep -g는 무시된 파일도 읽음(`*nv`), `!*.ts`, 한 칸에 여러 glob(`*.ts .env`, `*.ts,.env.prod`) | 반영: glob을 공백·쉼표(중괄호 밖)로 나눠 하나라도 .env에 맞을 수 있으면 거부, 부정 glob만 있으면 거부 |
| MCP 검색 도구의 폴더 검색, 중첩 인자 | 반영: 이름에 search·grep·find·pattern이 든 MCP 도구는 Grep처럼 폴더 검사, 인자는 중첩까지 봄. exclude·ignore 인자는 읽기가 아니라 건너뜀 |
| CLAUDECODE: `env -vu`, `env -S`, `export -n`, `declare +x`, `unset CLAUDE""CODE`, 중첩 셸 | 반영: 따옴표를 지우고 env·unset·export·declare·typeset·readonly·local 명령이 CLAUDECODE를 말하면 거부, 모든 중첩 단계에서 검사. python 등으로 자기 환경을 바꾸는 것은 못 막음(실수 막기, 문서에 적음) |
| extend 대상: 링크·대소문자·프로젝트 밖 | 반영: 실제 경로와 접힌 철자로 비교, 밖이면 절대 경로로 보호 |
| `a[1]` 같은 링크 이름, `/bin/ln`, `ln -s .en? x` | 반영 |
| 잘못 막음: `type: "ts"` Grep, `kubectl exec -c`, `grep -rn CLAUDECODE=`, exclude glob | 반영: 모두 통과 |
| 저장소 밖 폴더 Grep이 find로 전체를 훑음(느림) | 반영: 저장소 밖은 그 폴더 한 단계만 봄 |
| 중첩 저장소·무시된 폴더를 path로 줄 때 그 안의 .env | 그대로: 남은 위험으로 적음 |

## 지휘 세션 재검토(b95314c, 2026-12-16)

| 지적 | 처리 |
|---|---|
| glob을 예시 이름에만 대조, glob이 있으면 폴더 검사 건너뜀(`*.staging`, `*ing`) | 반영: glob을 그 폴더의 실제 .env 파일 전체(무시된 것 포함)에도 대조. type이 있어도 glob은 검사 |
| `unset CLAUDE\CODE`, `v=CLAUDECODE; unset $v` | 반영: 역슬래시도 지우고, unset 인자에 변수가 있으면 거부 |
| MCP `uri`(file://), `source` | 반영: 경로 인자로 봄(file:// 벗김) |
| 잘못 막음: `declare -p CLAUDECODE`, serena find_file(`*.ts`), 본문의 `* item` | 반영: declare·export는 +x·-n일 때만, file_mask는 glob으로, 본문·텍스트 인자는 경로로 보지 않음, 폴더 내용 검색은 이름에 search·grep이 든 MCP 도구만 |
| `[allowlist] # 주석` | 반영 |

재현: 지휘 세션 probe40.mjs를 이 작업 폴더 guard로 돌려 모두 ok.
