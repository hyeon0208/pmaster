---
name: pmx-architecture
description: Reference for shaping modules and interfaces (deep modules, seams, adapters). Read by path from pmx-run before designing new modules or a refactor, and from pmx-tdd to decide where tests go. A person may run /pmx-architecture.
disable-model-invocation: true
---

# pmx-architecture

Source: https://github.com/mattpocock/skills/tree/1fffdf0c54d934d4cde43044cdf7477ec5284dfd/skills/engineering/codebase-design · License: MIT (Copyright (c) 2026 Matt Pocock, see `THIRD_PARTY_NOTICES.md`) · Modified for pmaster: `docs/reference-code` comes first and wins on conflicts; the rule to use these terms exactly is removed; comparing several designs is only for hard-to-reverse decisions; companion files shortened.

Design **deep modules**: much behavior behind a small interface, placed at a clean seam, tested through that interface. The project's reference code (`docs/reference-code/<area>/<stack>/`) and the architecture rules (backend architecture tests, frontend lint boundaries) come first; use the ideas below only where the reference says nothing.

## Ideas

- **Module:** anything with an interface and an implementation (function, class, package, slice).
- **Interface:** everything a caller must know: types, but also invariants, ordering, error modes, configuration, performance.
- **Depth:** behavior a caller can use per unit of interface they must learn. Deep = small interface, much behavior; shallow = interface nearly as complex as the code.
- **Seam:** where the interface lives, the place behavior can change without editing there. Where to put it is its own decision.
- **Adapter:** a concrete thing that fills an interface at a seam.
- **Leverage** (for callers) and **locality** (for maintainers: change and bugs stay in one place) are what depth buys.

## Principles

- Depth is a property of the interface. A deep module may be built from small parts; they are just not in its interface.
- **Deletion test:** imagine deleting the module. If complexity vanishes, it was a pass-through. If it reappears in every caller, it earns its place.
- **The interface is the test surface.** If you want to test past the interface, the module is the wrong shape.
- **One adapter is a hypothetical seam; two adapters make a real one.** Do not add a port unless something varies across it (usually production and test).
- Testable shapes: accept dependencies instead of creating them; return results instead of causing side effects; keep the surface small.

## Going deeper

- Deepening a cluster given its dependencies: [DEEPENING.md](DEEPENING.md).
- Comparing several interface designs: [DESIGN-IT-TWICE.md](DESIGN-IT-TWICE.md). Use it only for a hard-to-reverse decision (a public API, a data model, a module many features will call), and show the comparison to the person as part of that decision's approval.
