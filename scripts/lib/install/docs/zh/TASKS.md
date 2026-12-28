# Tasks

把已批准的 `product/PRODUCT.md` 和 `PLAN.md` 拆成任务。技能从 `SKILLS.md` 选择。章节标题和 `-> verify:` 等字段名由 `scripts/verify` 读取,保持英文。In Progress 一次只放一项;有任务时,Stop hook 会在会话结束前运行 `scripts/verify`。`files:` 写任务要改的文件夹和文件(用逗号分隔),`scripts/pmx-session plan` 结合 `depends:` 找出可以并行的任务。

`TASKS.md` 只放剩余和进行中的任务。完成的任务由 `node scripts/lib/task-done.mjs <任务编号>` 移到 `TASKS-DONE.md`。新任务使用两个文件中都没有的编号。

```md
- [ ] T-010 [backend] 添加订单 API -> depends: T-002 -> files: backend/orders/ -> verify: `scripts/verify` -> feature: orders -> skill: pmx-run -> commit: feat(be): 订单 API
```

## Planned

- [ ] T-001 [docs] 确定产品策略与用户流程 -> verify: 由人批准 `product/PRODUCT.md`，然后用 `pmx-fit` 让专家指南贴合本服务 -> commit: feat: 产品策略
- [ ] T-002 [docs] 用 `pmx-plan` 规划第一个功能 -> depends: T-001 -> verify: 由人批准其 `acceptance.json` -> skill: pmx-plan -> commit: test: 第一个功能的验收标准
- [ ] T-003 [infra] 选择基础设施提供商与部署方式 -> depends: T-001 -> verify: 由人批准 `PLAN.md` -> commit: feat: 基础设施计划 <!-- if:infra -->

## In Progress
