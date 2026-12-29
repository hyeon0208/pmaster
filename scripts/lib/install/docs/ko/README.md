# {{name}}

pmaster(`pmx-init`)로 만든 프로젝트다. 규칙은 `AGENTS.md`, 스킬은 `SKILLS.md`에 있다.

## 시작

```sh
scripts/doctor          # 필요한 도구 확인
npm ci                  # 루트 스크립트(설정·문서 검사)
(cd web && npm ci) <!-- if:frontend -->
scripts/dev-up          # docker compose up: DB·백엔드·프론트 실행(개발 설정) <!-- if:backend -->
scripts/verify          # VERIFIED여야 완료
```

기획·계획·작업: `product/PRODUCT.md`, `PLAN.md`, `TASKS.md`.
서비스 위키(지금 어떻게 동작하나. 정책·용어집·화면·기획·결정 기록이 있는 곳도): [docs/wiki/index.md](docs/wiki/index.md). Claude Code에서 `/pmx-ask <질문>`을 치면 이 문서들에서 찾아 답한다.
pmaster 사용법(뭐라고 말하거나 치나, 동작 방식, 설정): [docs/pmaster/README.md](docs/pmaster/README.md).
