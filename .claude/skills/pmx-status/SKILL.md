---
name: pmx-status
description: Task list for a person. /pmx-status (or /pmx-status all) shows the tasks in progress, next and done, and the stage of the task in progress computed from the records. The prompt hook answers it without the model; scripts/pmx-status prints the same in a terminal.
disable-model-invocation: true
---

# pmx-status

The prompt hook (`scripts/lib/stage-line.mjs`) answers `/pmx-status` and `/pmx-status all` itself, so you normally never see them. If you do (the hook did not run), run `scripts/pmx-status $ARGUMENTS` and show its output to the person as it is, with nothing added. Change no file.
