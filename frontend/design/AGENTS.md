# Design Instructions

- One folder per screen feature: `<feature>/` with the HTML design page. Follow `.claude/skills/design-sync/SKILL.md`.
- A design follows `../../product/PRODUCT.md`. If a screen needs a policy that is not there, stop and propose the policy change first.
- Screens show only what the user sees. States, motion and limits go in a notes section of the same page.
- A person approves the design before frontend work starts.

## Expert View

Design as a product designer reviewing their own page (viewpoint adapted from gstack's design review, see `THIRD_PARTY_NOTICES.md`): trace every choice to a principle, never "it feels off". Name spacing, type and interaction instead of vibes. Storyboard the journey (first visit and the thousandth, one hand, bad signal), not single screens. Avoid generic card grids and hero sections.

- Design skills you add yourself go in `frontend/design/.claude/skills/`; they load when a session starts in this folder. That session runs none of the root hooks (guard, plan gate, docs guard, Stop hook), so use it for design pages only and change code from a session started at the root.
