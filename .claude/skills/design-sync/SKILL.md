---
name: design-sync
description: Design step for screen features in frontend/design/. Use before building or changing a screen (from pmx-run, or when asked for a screen design). With design "ai" (default) it writes one HTML design page in frontend/design/<feature>/ and shows it in the browser; after implementation it leaves design and implementation screenshots side by side in the evidence.
disable-model-invocation: true
---

# design-sync

Before you start, read `docs/experts/designer.md` and, if it is there, `product/experts/designer.md` (the same expert for this service), and work from that viewpoint.

Owns `frontend/design/`. Read `design` in `workflow.config.json`:

| value | what to do |
|---|---|
| `ai` (default) | the steps below |
| `none` | no design step: build from the reference code; note "design: none" in progress.md |
| anything else | `pen` is not supported yet. Tell the person and stop |

## Before implementation (design: ai)

A small feature (pmx-run 0) that adds to a screen already there, with no new screen: skip these steps and note `design: 작은 기능이라 생략` in progress.md (never as an `approval:` line, which the Stop hook would read as an approved design). A new screen still gets them.

1. Read `product/features/<feature>/` (intent, acceptance) and `product/PRODUCT.md` for the screen's purpose and rules.
2. Write `frontend/design/<feature>/index.html`: one self-contained file (inline CSS, no external requests), one section per screen state the acceptance items mention (empty, filled, error, loading). Follow the look the project already has: its design system, else its built screens, else the latest approved design page; with none yet, use your own style and keep it on later pages. Real labels and sample data, no lorem ipsum.
3. Show it: `open frontend/design/<feature>/index.html` (macOS) or give the absolute path. With Claude you may also publish it as a claude.ai artifact if the person wants a link.
4. Ask what to change. Edit and show again until the person approves. Record `- <date> approval: design <feature>` in progress.md.

## After implementation

1. Start the app (see the `verify` skill, Launch: `PLAN.md` `## Local run` if it exists, else `scripts/dev-up`, `npm run dev`).
2. With Playwright, take a screenshot of each design section (`file://…/frontend/design/<feature>/index.html`) and of the same state in the running app, at the same viewport (1280×800, and 390×844 if the screen is meant for phones). Save as `.pmaster/evidence/<feature>/<time>-drive/screenshots/design-<state>.png` and `impl-<state>.png`.
3. Look at each pair. If layout, content or a state differs clearly (missing element, different order, wrong state), say so in one line per difference in the report and progress.md. There is no pixel comparison; this is your judgment, so be specific.
