# {{name}}

由 pmaster(`pmx-init`)创建。规则见 `AGENTS.md`，技能见 `SKILLS.md`。

## 开始

```sh
scripts/doctor          # 检查所需工具
npm ci                  # 根目录脚本(配置与文档检查)
(cd frontend && npm ci) <!-- if:frontend -->
scripts/dev-up          # 在 Docker 中启动 Postgres 和后端 <!-- if:backend -->
scripts/verify          # VERIFIED 才算完成
```

规划、计划与任务:`product/PRODUCT.md`、`PLAN.md`、`TASKS.md`。
