// pmx-update (T-035): what a new CI workflow no longer does as the current one did. There is no YAML parser here, so the
// file is read line by line and compared whole: the top (on, permissions, env), each job's head and each step's body must
// still be there, steps in the same order. Left out of the comparison: comment lines, blank lines, step names and the
// version of an action. So a changed check line, a dropped `set -o pipefail`, an added `if:` or a wider permission all
// count, and a shape this cannot read counts as a dropped job. The cost: any edit of an existing step counts as well.
const indentOf = (l) => l.length - l.trimStart().length;
const unversioned = (l) => l.replace(/^(uses:\s*[^\s@]+)@\S+(\s+#.*)?$/, "$1");

function readWorkflow(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trimEnd()).filter((l) => l && !/^\s*#/.test(l));
  const top = [], jobs = new Map();
  let inJobs = false, job = null, step = null;
  for (const l of lines) {
    if (indentOf(l) === 0) {
      inJobs = l === "jobs:";
      job = step = null;
      if (!inJobs && !l.startsWith("name:")) top.push(l);
      continue;
    }
    if (!inJobs) { top.push(l); continue; }
    const id = /^ {2}([\w-]+):$/.exec(l);
    if (id) { job = { head: [], steps: [], at: null }; step = null; jobs.set(id[1], job); continue; }
    if (!job) { top.push(l); continue; }
    if (l === "    steps:") { job.at = 0; continue; }
    const item = l.trimStart().startsWith("- ");
    if (job.at === 0 && item) job.at = indentOf(l);
    if (job.at && item && indentOf(l) === job.at) job.steps.push((step = { name: null, body: [] }));
    else if (!job.at || indentOf(l) <= job.at) { step = null; job.head.push(l); if (indentOf(l) <= 4) job.at = null; continue; }
    if (!step) { job.head.push(l); continue; }
    // Keys of the step start two columns after its dash.
    const own = l.slice(job.at).replace(/^- /, "  ").slice(2);
    const name = /^name:\s*(.+)$/.exec(own);
    if (name) step.name = name[1];
    else step.body.push(unversioned(own));
  }
  for (const j of jobs.values()) for (const s of j.steps) s.name ??= s.body[0] ?? "(empty)";
  return { top, jobs };
}

const same = (a, b) => a.length === b.length && a.every((l, i) => l === b[i]);
// The lines that went and came, so the person sees what changed.
const lineDiff = (a, b) => {
  const pick = (from, not, sign) => from.filter((l) => !not.includes(l)).map((l) => `${sign} ${l.trim()}`);
  const all = [...pick(a, b, "-"), ...pick(b, a, "+")];
  return all.length ? ` (${all.slice(0, 6).join("; ")}${all.length > 6 ? "; …" : ""})` : " (same lines, another order or depth)";
};

// { weaker, notes }: texts for the preview. weaker needs the person's --accept-weaker; notes are only shown.
export function ciChanges(curText, nextText) {
  const cur = readWorkflow(curText), next = readWorkflow(nextText);
  const weaker = [], notes = [];
  if (!cur.jobs.size) return { weaker: curText === nextText ? [] : ["changes a workflow whose jobs cannot be read here; compare it yourself"], notes };
  if (!same(cur.top, next.top)) weaker.push(`changes the top of the workflow (on, permissions, env)${lineDiff(cur.top, next.top)}`);
  for (const [id, job] of cur.jobs) {
    const now = next.jobs.get(id);
    if (!now) { weaker.push(`drops the job ${id}`); continue; }
    if (!same(job.head, now.head)) weaker.push(`changes the head of job ${id}${lineDiff(job.head, now.head)}`);
    let from = 0;
    const kept = new Set();
    for (const s of job.steps) {
      const i = now.steps.findIndex((n, k) => k >= from && same(n.body, s.body));
      if (i >= 0) { from = i + 1; kept.add(now.steps[i]); continue; }
      const moved = now.steps.find((n) => !kept.has(n) && same(n.body, s.body));
      const edited = now.steps.find((n) => !kept.has(n) && n.name === s.name);
      if (moved ?? edited) kept.add(moved ?? edited);
      weaker.push(moved ? `moves the step "${s.name}" of job ${id} before others it came after`
        : edited ? `changes the step "${s.name}" of job ${id}${lineDiff(s.body, edited.body)}` : `drops the step "${s.name}" of job ${id}`);
    }
    for (const n of now.steps) if (!kept.has(n)) notes.push(`new step "${n.name}" in job ${id}`);
  }
  for (const [id, job] of next.jobs) {
    if (cur.jobs.has(id)) continue;
    if (job.head.some((l) => /^ {4}permissions:/.test(l))) weaker.push(`adds the job ${id} with its own permissions`);
    else notes.push(`new job ${id}`);
  }
  return { weaker, notes };
}
