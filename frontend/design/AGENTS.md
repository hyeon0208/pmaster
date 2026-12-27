# Design Instructions

Before you start, read `docs/experts/designer.md` and, if it is there, `product/experts/designer.md` (paths from the project root), and work from that viewpoint.

- One design canvas for the whole service: `index.html` lists the screens and the flows between them, `screens/` has a page per screen (`<id>.html` as it is now, `<id>.draft.html` a new draft). Follow `.claude/skills/design-sync/SKILL.md`. A folder `<feature>/` is a design page from before the canvas: leave it as it is.
- A design follows `../../product/PRODUCT.md`. If a screen needs a policy that is not there, stop and propose the policy change first.
- Screens show only what the user sees. What to know about a screen goes in its texts in `index.html`.
- A person approves the design before frontend work starts; the plan gate keeps the screen code closed until then, and again when the approved drafts change. In autonomous work the leader approves it and says so in the pull request.
- Skills you add yourself go where they are used: only for design pages in `frontend/design/.claude/skills/`, only for screen code in `frontend/.claude/skills/`, for both once in the top `.claude/skills/`. The ones here load when a session starts in this folder; in a session started at the root `design-sync` reads them. A session started here runs none of the root hooks (guard, plan gate, docs guard, Stop hook), so use it for design pages only and change code from a session started at the root.
