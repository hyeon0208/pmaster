# How to use pmaster
<!-- updated: 2026-12-30 -->

Languages: English | [한국어](README.ko.md) | [中文](README.zh.md)

What to say or type for what you want. Say it in Claude Code, opened in the project's folder; the commands that start with `scripts/` are for a terminal.

## Build and change

| What you want | What to say or type |
|---|---|
| Make or change something, fix a bug | Say it in your own words ("add a refund button"). The AI plans first and asks for your approval |
| Only a plan, no code yet | "Only plan the refund feature" |
| Go on with work that stopped | "resume" |
| See what is being done, what is next and what is done | `/pmx-status` |
| Let the AI work through tasks while you are away | `/pmx-auto <tasks>`. A person turns it on first with `scripts/pmx-config auto` |
| Check whether the work is done | `scripts/verify`. Only VERIFIED counts as done |
| Start the app on your computer | `scripts/dev-up` in a project with a server, and `scripts/dev-up --down` to stop it. In a project that had its own way before pmaster: "Local run" in `PLAN.md` |

## Ask and write down

There are two kinds of docs. What your service does is in its own docs: the service wiki (`docs/wiki/`), or the project's own docs where it keeps those. How to use pmaster is in this folder (`docs/pmaster/`), which each pmaster update brings up to date.

| What you want | What to say or type |
|---|---|
| Ask about the service or about pmaster | Just ask, or `/pmx-ask <question>`. The answer names the doc and line, and which of the two it comes from |
| Put a document (a plan, a policy, notes) in the service wiki | "File this in the wiki" with the document, or `/pmx-wiki <file or text>`. You see the plan first |
| Make the first wiki pages of a service that is already there | `/pmx-wiki start`. You see the list of pages and pick the ones to write |
| Check the service wiki: what contradicts, what is older than the code, what has no page | "Check the wiki", or `/pmx-wiki check`. You see what it found and pick what to fix |

The last three need the service wiki. A project that keeps its docs its own way has none.

## Set up and update

| What you want | What to say or type |
|---|---|
| Decide how far the AI may go (show commands, commit, open pull requests, merge) | `scripts/pmx-config ai` in a terminal of your own |
| Put the project on GitHub and protect `main` | `scripts/pmx-config github` in a terminal of your own |
| Let other models review too | `scripts/pmx-config cross-review` in a terminal of your own |
| Bring a new pmaster version | `/pmx-update` shows what changes. You apply it in a terminal of your own with the command it prints |
| Find out what is missing on your computer | `scripts/doctor` |

## Read more

- [How it works](how-it-works.md): the flow, planning, hooks, checks, reviews and git modes
- [Settings](configuration.md): every key of `workflow.config.json`
- [Documents and files](documents.md): every file pmaster makes, who writes it and when it goes
