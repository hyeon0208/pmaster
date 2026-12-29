# {{name}}

由 pmaster(`pmx-init`)创建。规则见 `AGENTS.md`，技能见 `SKILLS.md`。

## 开始

```sh
scripts/doctor          # 检查所需工具
npm ci                  # 根目录脚本(配置与文档检查)
(cd web && npm ci) <!-- if:frontend -->
scripts/dev-up          # docker compose up：启动数据库、后端和前端（开发配置） <!-- if:backend -->
scripts/verify          # VERIFIED 才算完成
```

规划与计划:`product/PRODUCT.md`、`PLAN.md`。任务列表在本机，不在仓库中:用 `/pmx-status` 查看。
服务 Wiki(现在如何工作,以及政策、术语表、界面、规划与决策记录的位置):[docs/wiki/index.md](docs/wiki/index.md)。在 Claude Code 中输入 `/pmx-ask <问题>`，即可从这些文档中查找答案。
