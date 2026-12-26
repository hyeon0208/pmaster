# guard-package-runners 기획 검토가 남긴 질문 (T-172)

기획은 `product/features/guard-package-runners/intent.md`. 이 작업은 패키지 실행 도구 뒤의 명령에 이미 있는 규칙을 쓰게 할 뿐, 규칙을 더하지 않는다.

## Q1. 배포 규칙(`DEPLOY`)에 없는 배포 도구
`wrangler deploy`, `netlify deploy --prod`, `pnpm publish`, `yarn publish`, `bun publish`는 그냥 써도 지나가고 이 작업 뒤에도 지나간다.
- a: 이번에 규칙을 함께 더한다.
- b (추천): 새 작업 하나로 남긴다. 어떤 배포 도구까지 막을지는 따로 정할 일이고, 실제 명령에서 새로 막히는 것도 따로 재야 한다.
- c: 두지 않는다.
