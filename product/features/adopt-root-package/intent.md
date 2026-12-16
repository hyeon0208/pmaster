# 루트 package.json이 있는 앱 연결(adopt-root-package) intent

- 상태: 승인 (2026-12-16)
- 날짜: 2026-12-16
- 변경 이력:
  - 2026-12-16 구현 중 사용자 결정: 검사 직접 실행은 연결한 앱에서만(기존 테스트 약 15개가 package.json 스크립트로 실패를 흉내 냄).
  - 2026-12-16 기획 검토(3명) 반영과 사용자 결정: ajv를 없애 앱 package.json·lock을 건드리지 않는다(루트 합치기 결정을 바꿈). scripts/ 잠금 풀기는 adopt로 연결한 기존 앱만. 루트 앱이면 CI의 `frontend/` 설치 줄을 뺀다. 루트 앱 테스트 자동 제안은 다음 작업. saju-proof 연결은 이번 범위 밖(개선 뒤 사용자가 따로).
  - 2026-12-16 초안. 사용자 요청: `pmx-init --adopt`가 루트에 자기 package.json이 있는 기존 앱(Next.js 등)도 연결하고, 앱의 `scripts/` 파일은 보호 경로에서 뺀다. 계기: saju-proof 미리 보기에서 package.json·package-lock.json 거부, scripts/ 앱 파일 68개가 보호 경로가 됨.

## 한 장 요약

| 항목 | 내용 |
|---|---|
| 무엇 | pmaster 검사 도구에서 바깥 부품(ajv)을 없애, 루트 package.json이 있는 앱을 그 파일을 건드리지 않고 연결한다. 연결한 앱의 `scripts/`는 pmaster 파일만 잠근다 |
| 누가 | 기존 앱(특히 Next.js처럼 앱이 맨 위 폴더에 있는 것)에 pmaster를 붙이려는 사람 |
| 그대로 | pmaster 저장소와 pmx-init 새 프로젝트의 잠금 범위, 루트 package.json이 없는 프로젝트의 adopt 결과(pmaster package.json을 만드는 것 포함), 앱의 코드·폴더·의존성 |
| 성공 기준 | 루트 package.json·lock·`scripts/*.ts`가 있는 시험 프로젝트를 미리 보기에서 거부 없이, `--yes` 뒤 package.json·lock이 한 글자도 안 바뀌고, 앱 `scripts/` 파일은 에이전트가 고칠 수 있고 pmaster 스크립트는 막힌다 |

| 결정 | 고른 것 | 누가 |
|---|---|---|
| pmaster 부품 | ajv 제거, 설정 검사는 pmaster가 직접 쓴 작은 검사기 | 사용자 2026-12-16 |
| scripts/ 잠금 | 연결한 기존 앱만 pmaster 파일 이름으로 잠금 | 사용자 2026-12-16 |
| 루트 앱 테스트 자동 제안 | 다음 작업 | 사용자 2026-12-16 |

기획 검토 리더 결정은 `cross-review.md`에 있다.

## 무엇

### 1. ajv 없애기

- `scripts/check-config.mjs`가 ajv 대신 `scripts/lib/`의 작은 JSON 스키마 검사기를 쓴다. `workflow.schema.json`이 쓰는 키워드만 지원한다: `type`, `enum`, `required`, `additionalProperties`, `properties`, `items`, `minItems`, `minimum`, `maximum`, `pattern`, `oneOf`. 그 밖의 키워드가 스키마에 나오면 검사기가 실패한다(조용히 넘기지 않음). 편집기용 `markdownDescription` 등은 무시.
- 기존 check-config 테스트가 그대로 통과해야 한다(같은 설정은 같은 통과·실패).
- pmaster 루트 package.json에서 `devDependencies.ajv`를 빼고 lock을 갱신한다.

### 2. 루트 package.json이 있는 앱

- adopt는 대상에 루트 `package.json`이 있으면 pmaster의 `package.json`·`package-lock.json`을 만들지 않고 "건너뜀(프로젝트 파일 유지)"으로 보여 준다. 없으면 지금처럼 만든다.
- 연결한 앱(`adopted` 표시)에서 verify는 `check:config`·`check:docs`를 package.json 스크립트로 부르지 않고 보호된 `node scripts/check-config.mjs`, `node scripts/check-docs.mjs`로 직접 돌린다. 앱 package.json에 이 이름이 없거나 바뀌어도 검사가 빠지지 않는다. `test:scripts`(pmaster 전용)와 pmaster·새 프로젝트의 동작은 그대로(기존 테스트가 이 스크립트로 실패를 흉내 낸다).
- 앱이 맨 위 폴더에 있으면(`frontend/package.json`이 없음) adopt가 만드는 CI(`pmaster.yml`)와 다음 단계 안내에 `cd frontend && npm ci`를 넣지 않는다.
- 앱 테스트는 지금처럼 answers의 `checks`에 사람이 적는다. 루트 앱인데 checks가 없으면 미리 보기에 그렇게 안내한다.

### 3. scripts/ 잠금 범위

- adopt가 쓰는 `workflow.config.json`에 연결 표시(`"adopted": true`, 스키마에 추가)를 남긴다. 이 파일은 보호 경로라 에이전트가 표시를 넣거나 뺄 수 없다.
- 표시가 있으면 guard는 `scripts/` 맨 위에서 pmaster가 내보내는 파일 이름과 `scripts/lib/`만 잠근다. 표시가 없거나 설정을 읽지 못하면 지금처럼 `scripts/` 맨 위 전부를 잠근다.
- 이름 목록은 guard.mjs의 배열 하나에서 잠금 규칙과 CODEOWNERS 줄을 모두 만든다. pmaster에 추적되는 `scripts/` 맨 위 파일 중 내보내는 것은 모두 목록에 있고, 목록의 이름은 모두 실제 파일이다(테스트).
- 연결한 앱의 CODEOWNERS는 `/scripts/` 대신 `/scripts/lib/`와 파일별 줄을 갖는다. 미리 보기의 "보호 경로가 되는 기존 파일"도 새 규칙으로 센다.
- audit-run·자율 작업 gate의 보호 경로 판정도 같은 설정을 따른다.

## AI가 혼자 정한 것 (추정)
<!-- pmx:ai-assumptions -->

- 연결 표시 키 이름은 `adopted`(true만 허용).
- 검사기 오류 문구는 ajv와 같지 않아도 된다. 테스트는 통과·실패와 경로만 본다.
- acceptance의 verify 명령은 `node --test`가 맞는 테스트를 0개 찾고 통과하는 일을 막으려고 tap 출력에서 그 이름의 테스트가 `ok`로 끝났는지 확인한다(`# pass` 수는 파일 자체도 세어 0개를 못 잡음).
- 보호 파일(`scripts/`, `.github/`, `workflow.*.json`, `.githooks/`) 변경은 에이전트가 저장소 밖 임시 작업 폴더에서 만들고 시험한 패치를 사람이 `! git apply`로 적용한다.

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->

| # | 결정 | 추천 | 확인 |
|---|---|---|---|
| 1 | ajv를 없애고 자체 검사기를 둔다. 스키마에 새 키워드가 필요하면 검사기도 늘려야 한다 | 제거 | 사용자, 2026-12-16 |
| 2 | 연결한 앱만 `scripts/` 잠금을 pmaster 이름으로 줄인다(`adopted` 표시) | 연결한 앱만 | 사용자, 2026-12-16 |

## 하지 않는 것

- saju-proof 연결(개선 뒤 사용자가 따로).
- 루트 앱의 테스트 명령 자동 제안(다음 작업), pnpm·yarn 지원, pmx-update(재동기화).
