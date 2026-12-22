# Design Instructions

Before you start, read `docs/experts/designer.md` and, if it is there, `product/experts/designer.md` (paths from the project root), and work from that viewpoint.

- One folder per screen feature: `<feature>/` with the HTML design page. Follow `.claude/skills/design-sync/SKILL.md`.
- A design follows `../../product/PRODUCT.md`. If a screen needs a policy that is not there, stop and propose the policy change first.
- Screens show only what the user sees. States, motion and limits go in a notes section of the same page.
- A person approves the design before frontend work starts.
- Design skills you add yourself go in `frontend/design/.claude/skills/`; they load when a session starts in this folder. That session runs none of the root hooks (guard, plan gate, docs guard, Stop hook), so use it for design pages only and change code from a session started at the root.
