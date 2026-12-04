# Plan

{{name}}의 기술·플랫폼 결정을 적는다. 제품 정책은 `product/PRODUCT.md`에 있다. 이미 있던 프로젝트에 pmaster를 연결했다(`scripts/pmx-init --adopt`). 기존 코드가 컨벤션의 기준이고, `docs/reference-code/`는 그 코드를 가리킨다.

## Stack

- 백엔드: {{backend}}
- 프론트엔드: {{frontend}}
- 디자인: {{design}}
- 인프라: {{infra}}

## Checks

`scripts/verify`는 기본 백엔드·프론트 검사 대신 `workflow.config.json`의 `checks`를 돌린다(바뀐 경로가 `paths`에 걸릴 때, `--all`이면 전부).

{{checks}}

## Local run

앱을 띄우는 명령. `verify`·`design-sync` 스킬은 이 절이 있으면 `scripts/dev-up` 대신 이 명령을 쓴다. 절 제목은 스킬이 찾으므로 영어로 둔다.

{{localRun}}

## Differences from pmaster

pmaster 기준과 다른 점. 고칠 항목은 사람이 고르고, 고친 것은 연결과 별도 커밋으로 낸다. 고르지 않은 항목은 그대로 둔다.

{{differences}}

## Workflow

- 브랜치 전략: `{{branchStrategy}}`(`workflow.config.json`, `docs/configuration.md` 참고).
- 문서 언어: `{{docsLanguage}}`.
