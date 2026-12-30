// The changes of a run's state that belong together (T-131), one function each: while one task waits another may save the run, and
// what is saved is what a resume goes on from (record.mjs). They only set values, so none of them waits or fails halfway:
// whatever has to be asked or worked out is done before.

// Makes a change and saves it at once. Returns what saving says (Runner.save). A step that waits is refused before it begins.
export function change(runner, step) {
  if (step.constructor !== Function) throw new Error("a change of the run's state may not wait: do that before it");
  step();
  return runner.save();
}

export function started(task) {
  Object.assign(task, { status: "working", startedAt: task.startedAt ?? new Date().toISOString() });
}

// Another value that a hold sets belongs in HOLD (record.mjs) too, with its shape, or a resume may lose it.
export function held(task, reason, noRetry) {
  Object.assign(task, { status: "held", heldReason: reason, noRetry, unkept: false });
}

export function skipped(task, reason) {
  Object.assign(task, { status: "skipped", heldReason: reason });
}

// One more try in a new session for a task that was held.
export function retried(task) {
  Object.assign(task, { status: "todo", retried: true, sessionId: null, round: 0, startedAt: null, activeMs: 0, previousReason: task.heldReason });
}

// It waits until main is fixed. waiting: what its leader has to hear then, or null.
export function putBack(task, waiting) {
  Object.assign(task, { status: "todo", waiting });
}

// All of the task is on main. own: the runner merged it, not a person before it. A fix of main that is merged is not tried again:
// a main that still fails after it stops the run.
export function merged(run, task, { pr, url, mergeCommit, sha, own = true }) {
  Object.assign(task, { status: "merged", pr, prUrl: url, mergeCommit });
  if (own) run.merged.push({ pr, sha, mergeCommit, task: task.id });
  if (task.fixesMain) run.mainFixed = true;
}

// The commit whose CI says how main is from now on.
export function mainMoved(run, sha) {
  Object.assign(run, { mainSha: sha, mainAt: Date.now(), mainCi: "pending" });
}
