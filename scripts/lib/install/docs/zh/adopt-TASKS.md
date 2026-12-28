# Tasks

把已批准的 `product/PRODUCT.md` 与 `PLAN.md` 拆成任务。技能从 `SKILLS.md` 中选择。章节标题和 `-> verify:` 等字段名由 `scripts/verify` 读取，保留英文。In Progress 一次最多一项；有任务时，Stop hook 会在会话结束前运行 `scripts/verify`。

`TASKS.md` 只放剩余和进行中的任务。完成的任务由 `node scripts/lib/task-done.mjs <任务编号>` 移到 `TASKS-DONE.md`。新任务使用两个文件中都没有的编号。

## Planned

- [ ] T-001 [docs] 确定产品政策（根据现有 README 与规划文档起草） -> verify: 由人批准 `product/PRODUCT.md`，然后用 `pmx-fit` 让专家指南贴合本服务 -> commit: feat: 产品政策
- [ ] T-002 [docs] 确定指向现有代码的参考 -> verify: 由人批准 `docs/reference-code/`，`npm run check:docs` -> commit: feat: 参考代码
- [ ] T-003 [docs] 从 `PLAN.md` 的 "Differences from pmaster" 中选择要修改的项目 -> verify: 由人在 `PLAN.md` 中标记所选项目 -> commit: 每个所选项目单独提交

## In Progress
