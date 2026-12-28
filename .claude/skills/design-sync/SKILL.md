---
name: design-sync
description: Design step for screen features, in the project's one design folder. Use before building or changing a screen (from pmx-run, or when asked for a screen design). With design "ai" (default) it draws the screens as new drafts on the design canvas, one page with every screen of the service in the order a user presses through them, and shows it in the browser; after implementation it leaves design and implementation screenshots side by side in the evidence.
disable-model-invocation: true
---

# design-sync

Before you start, read `docs/experts/designer.md` and, if it is there, `product/experts/designer.md` (the same expert for this service), and work from that viewpoint.

Owns the design folder, one for the whole project whatever number of apps it has: the `design:` line of `node scripts/lib/apps.mjs` names it (`<design folder>` below). Read `design` in `workflow.config.json`:

| value | what to do |
|---|---|
| `ai` (default) | the steps below |
| `none` | no design step: build from the reference code; note "design: none" in progress.md |
| anything else | `pen` is not supported yet. Tell the person and stop |

The project may have design skills of its own in the design folder. A session started at the root does not load them, so look for `<design folder>/.claude/skills/*/SKILL.md` before you draw: go by their `name` and `description`, read each one that fits this work whole and follow it. Where one goes against the steps here, `AGENTS.md`, the approval or the rule that nothing goes to or comes from the internet, the project's rules win.

Until the design is approved, the plan gate keeps the code of every app with screens closed (tests too). The design folder stays open.

## The canvas

`<design folder>/index.html` is the design canvas: one for the whole service, opened from the disk. It holds only a list (the JSON in it): the screens with what to say about them, and the flows with every step from screen to screen. Each screen is a page of its own in `<design folder>/screens/`. `canvas.js`, `canvas.css` and `screen.js` in `.claude/skills/design-sync/canvas/` do the rest; do not copy or change them for a project.

- No `<design folder>/index.html` yet: `node scripts/lib/design-canvas.mjs start`.
- Draw new and changed screens only on the canvas. Make no new `<design folder>/<feature>/` page. The pages that are already there stay as they are and are not moved.
- `<id>` is a file name: a-z, 0-9 and `-`. `screens/<id>.html` is the current screen: approved and merged with its code. `screens/<id>.draft.html` is the new draft of a task. One screen has one draft at a time.

The list has one screen and one step per line, and `<` in it is written `\u003c`:

```json
{
  "name": "Corner bakery",
  "apps": [
    {"id":"web","name":"Web","width":1280,"height":800}
  ],
  "screens": {
    "home": {"name":"Home","about":"Today's bread","does":"Picks a bread and puts it in the cart.","rules":["Sold-out bread is shown too."],"applied":{"date":"2026-12-01","task":"T-010"}},
    "cart": {"name":"Cart","about":"What is in the cart","does":"Checks it and goes to pay.","states":{"filled":"With bread","empty":"Empty"},"applied":{"date":"2026-12-01","task":"T-010"},"draft":{"task":"T-031","does":"Uses a coupon and goes to pay.","rules":["One coupon per order."]}},
    "coupon": {"draft":{"task":"T-031","name":"Choose a coupon","about":"The coupons at hand","does":"Picks one."}}
  },
  "flows": [
    {"id":"buy","name":"Buy bread","steps":[
      {"from":"home","to":"cart","did":"Pressed the cart"},
      {"from":"cart","to":"coupon","did":"Pressed add a coupon","draft":"T-031"},
      {"from":"coupon","to":"cart:filled","did":"Picked a coupon","draft":"T-031"}
    ]}
  ]
}
```

- `about` is one short line under the name; `does` what the user does there; `rules` what was decided. The first of the `states` is shown first; `"to": "cart:empty"` leads to one state (`from` is a screen without a state). All texts in `docsLanguage`, for a person who does not know the code.
- A draft of a screen that exists writes only what changes in its `draft`. A new screen has nothing but its `draft`. A step that is new has `"draft": "<task>"`.
- `did` says what the user did ("Pressed pay") or what happened ("Card refused"). Where a screen stands is worked out from the steps; a way back is written under its name.
- Add the app `{"id":"mobile","name":"Mobile","width":390,"height":844}` when a mobile app is made too or the screens are used on phones. A screen that only some apps have names them: `"apps":["mobile"]`. In a `draft` it says where the draft will be; the current screen stays where it is until then.

A screen's page is plain HTML with its style inside, at its real size, for example `screens/cart.draft.html`:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self' file: data: 'unsafe-inline'">
<title>Cart</title>
<style>/* the look of this screen */</style>
<script src="../../.claude/skills/design-sync/canvas/screen.js"></script>
</head>
<body>
  <p data-state="filled">2 salt breads <button data-go="pay">Pay</button></p>
  <p data-state="empty">Nothing in the cart.</p>
</body>
</html>
```

- The path of `screen.js` goes up to the project root: one more `../` when the design folder lies inside another folder.
- The Content-Security-Policy line stands in `<head>` with nothing but other `<meta>` and the `<title>` before it.
- `data-state="empty error"` shows a part only in these `states` of the screen, `data-app="mobile"` only in this app of `apps`; a part with both needs both. `data-go="<id>"` or `"<id>:<state>"` on the button that leads on, for every step of the list that starts here.
- The page has only what the user sees. What to know about it goes in `does` and `rules`.
- Nothing from the internet, and no other page inside (`<iframe>`, `<object>`, `<embed>`): put styles and pictures in the page (`data:`) or beside it. The files beside it load nothing from there either. Sample data only, never a real person's: the pages are in git.

`npm run check:docs` says what is wrong: a step or button to a screen that is not there or that no app has together with this one, a part for an unknown state or app, a missing page, something loaded from outside or a page that goes there by itself.

## Before implementation (design: ai)

A small feature (pmx-run 0) that adds to a screen already there, with no new screen, and a bug: skip these steps; for the small feature note `- <date> design: 작은 기능이라 생략` in progress.md, after this task's `- <date> task: <id>` line (never as an `approval:` line, which would read as an approved design). A feature that changes nothing a user sees but has to change files of an app with screens (server code of a Next.js app) gets such a line too, with its own reason. The line opens the screen code, so write it for nothing else, and say it in the pull request. It does not count while the task has drafts that wait for their approval, nor when its approved drafts were removed without `apply`: bring those back, or draw them again and get them approved. If that screen is on the canvas, change its current page and its texts to match the code in the same change, write `"applied":{"date":"<date>","task":"<task>","withoutApproval":true}`, and say so in the pull request; if it is not, leave the canvas alone. A new screen always gets the steps below.

1. Read `product/features/<feature>/` (intent, acceptance) and `product/PRODUCT.md` for the screen's purpose and rules.
2. Draw the screens on the canvas as drafts of the task in progress: a new screen, or a copy of the current page as `<id>.draft.html` with the change, with one state for each one the acceptance items mention (empty, filled, error, loading). Add the steps that lead there and on. A screen the flow passes that is not on the canvas yet is added too: as it is in the app now, as a current screen, when it is built. Follow the look the project already has: its design system, else its built screens, else the latest approved design; with none yet, use your own style and keep it on later screens. Real labels and sample data, no lorem ipsum. Run `npm run check:docs`.
3. Show it: `open <design folder>/index.html` (macOS) and give the link of each draft, `file://<absolute path>/<design folder>/index.html#<id>/draft`. When the canvas does not have every screen of the service yet, say so. Run `node scripts/lib/design-canvas.mjs key <task>` now: it prints the approval line for exactly these drafts, `- <date> approval: design <feature> (design:<key>)`.
4. Ask what to change. Edit, show and run `key` again until the person approves. Then write the line you had when you showed the drafts in progress.md, after this task's `- <date> task: <id>` line and before the line of any other task (an approval anywhere else, or without the key, does not count), and write `"approved":"<date>"` in each of its `draft`s.
5. The key is worked out from the drafts (with the texts they take from the current screen), their steps and the files of the design folder they load. When one of them changes after the approval, the screen code closes again. Take `"approved"` out of the drafts you changed, and write a new line only after the person has seen the changed drafts again and approved them; never write a new key by yourself. A `<design folder>/<feature>/` page from before the canvas has no key: its line is `- <date> approval: design <feature>`.

In autonomous work nobody is there to approve: open the drafts yourself (a screenshot of each state), correct what is wrong, and write the line with `by 자율 작업` at its end, never a person's name. Leave `"approved"` out, and say in the pull request, under what to know before the merge, that no person has seen the design.

## After implementation

1. Start the app (see the `verify` skill, Launch: `PLAN.md` `## Local run` if it exists, else `scripts/dev-up`, `npm run dev`).
2. With Playwright, take a screenshot of each state of the design (`file://…/<design folder>/screens/<id>.draft.html#app=<app>&state=<state>`, without `.draft` once it is applied; for a feature designed before the canvas, the sections of `<design folder>/<feature>/index.html`) and of the same state in the running app, at the size of that app in `apps` (1280×800, and 390×844 if the screen is meant for phones). Save as `.pmaster/evidence/<feature>/<time>-drive/screenshots/design-<state>.png` and `impl-<state>.png`.
3. Look at each pair. If layout, content or a state differs clearly (missing element, different order, wrong state), say so in one line per difference in the report and progress.md. There is no pixel comparison; this is your judgment, so be specific.

## When the task is done

When pmx-run moves the task to `TASKS-DONE.md` (section 4), `node scripts/lib/design-canvas.mjs apply <task>` makes its drafts the current screens, in the same commit as the code. It stops without the approval line for these drafts. If the task takes a screen or a step away, remove it from the list, with its page, in the same change. If the design changed while it was built, change the draft first and get it approved again (step 5).
