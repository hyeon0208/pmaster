// A task's approved acceptance criteria, as the runner's merge gate judges them (criteriaFacts) and as the guard asks
// before an autonomous session writes an acceptance.json (auto-criteria-guard, T-046). One function for both, so the
// guard blocks exactly the writes the runner would send back.
import { spawnSync } from "node:child_process";
import { gitEnv, ORIGIN_MAIN } from "../verify/git.mjs";
import { itemsOf, same } from "./gate.mjs";

// As the runner runs git: no hooks, no fsmonitor (runner-git.mjs).
const git = (cwd, ...args) => {
  const r = spawnSync("git", ["-c", "core.hooksPath=/dev/null", "-c", "core.fsmonitor=false", ...args], { cwd, env: gitEnv(cwd), encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  return { ok: r.status === 0, out: (r.stdout ?? "").trim() };
};

// next: one more commit on head that sets next.file to next.value (parsed JSON, null when unreadable), never written to
// git. The guard asks with it what the runner would say once the leader commits the write.
const NEXT = Symbol("next commit");
const reader = (cwd, head, next) => (ref, f) => {
  if (ref === NEXT) {
    if (f === next.file) return next.value;
    ref = head;
  }
  try { return JSON.parse(git(cwd, "show", `${ref}:${f}`).out); } catch { return null; }
};

// Criteria as approved for this task: acceptance.json files the branch added or changed, as of the first branch commit
// that touched them with at least one readable item (the criteria-and-failing-test commit). Later edits show up as a
// difference. from: that commit of each file.
export const approvedCriteria = (acc) => acc?.approved ?? {};

export function acceptanceFacts(cwd, base, head, next) {
  const at = reader(cwd, head, next);
  const touched = git(cwd, "diff", "--name-only", `${base}...${head}`, "--", "product/features").out.split("\n").filter((f) => f.endsWith("/acceptance.json"));
  if (next && !touched.includes(next.file)) touched.push(next.file);
  if (!touched.length) return { approved: null, now: null, from: {} };
  const approved = {};
  const from = {};
  for (const f of touched) {
    const commits = git(cwd, "log", "--reverse", "--format=%H", `${base}..${head}`, "--", f).out.split("\n").filter(Boolean);
    if (next?.file === f) commits.push(NEXT);
    approved[f] = null;
    for (const c of commits) {
      const v = at(c, f);
      if (!itemsOf(v).length) continue;
      approved[f] = v;
      if (c !== NEXT) from[f] = c;
      break;
    }
  }
  return { approved, now: Object.fromEntries(touched.map((f) => [f, at(next ? NEXT : head, f)])), from };
}

// The criteria that a branch a person worked on brings (T-214): each file it changed, as it is at the commit that was handed over. The
// person may have approved a later version than the first one.
export function carriedCriteria(cwd, main, sha) {
  const { now } = acceptanceFacts(cwd, git(cwd, "merge-base", main, sha).out, sha);
  return Object.fromEntries(Object.entries(now ?? {}).filter(([, v]) => itemsOf(v).length));
}

// Items an acceptance file already had on main, as they are at ref (looked up by id). Compared at base and at head, a
// branch cannot loosen or drop an item approved for an earlier task.
export function mainItems(cwd, base, files, ref, next) {
  const at = reader(cwd, ref, next);
  const out = {};
  for (const f of files) {
    const before = at(base, f);
    if (!before) continue;
    const now = itemsOf(at(next ? NEXT : ref, f));
    out[`${f}#main`] = itemsOf(before).map((b) => now.find((c) => c.id === b.id) ?? null);
  }
  return out;
}

// The criteria's two sides for the merge gate, the same when asked early and before the merge. approved: each file as
// first committed, kept in the runner (task.acceptanceApproved) from the first time it is seen, so rewriting history
// cannot move it; items already on main count as they are on main. After the first merge gate (task.criteriaClosed) no
// file is added. files: those that differ. next: see reader (the guard's question; the runner never passes it).
export function criteriaFacts(cwd, base, head, task, next) {
  const at = reader(cwd, head, next);
  const tip = next ? NEXT : head;
  const acc = acceptanceFacts(cwd, base, head, next);
  const fresh = task.criteriaClosed ? {} : approvedCriteria(acc);
  const kept = task.acceptanceApproved ?? {};
  const approved = {};
  const now = {};
  for (const f of [...new Set([...Object.keys(acc.now ?? {}), ...Object.keys(kept)])].sort()) {
    const main = at(base, f);
    const want = withMain(kept[f] ?? fresh[f] ?? null, main);
    const cur = at(tip, f);
    // As on main: not this task's criteria, unless they came there with its own pull request, merged early (main.mjs).
    if (main && same(want, main) && same(cur, main) && !(task.mergedEarly && kept[f])) continue;
    approved[f] = want;
    now[f] = cur;
  }
  for (const [f, v] of Object.entries(approved)) if (itemsOf(v).length && !kept[f]) task.acceptanceApproved = { ...task.acceptanceApproved, [f]: v };
  const files = Object.keys(approved);
  return {
    approved: { ...approved, ...mainItems(cwd, base, files, base) },
    now: { ...now, ...mainItems(cwd, base, files, head, next) },
    files: files.filter((f) => !same(approved[f], now[f])),
  };
}

// A criteria file with every item main already has as main has it (dropped ones put back).
function withMain(v, main) {
  if (!main) return v;
  if (!v) return main;
  const theirs = itemsOf(main);
  const items = itemsOf(v).map((i) => theirs.find((m) => m.id === i?.id) ?? i);
  items.push(...theirs.filter((m) => !items.includes(m)));
  return Array.isArray(v) ? items : { ...v, items };
}

// On resume (resume-criteria): are the criteria in the run's record (task.acceptanceApproved, read again from run.json)
// still the approved ones? main and pushed are commits as origin itself names them, since the leader can move the local
// refs/remotes; pushed: the task's branch there, null when nothing was pushed. Returns the files that differ:
// - pushed: from the last pushed commit. The runner pushes only a commit that passed criteriaFacts with the copy it held
//   in memory, so the record has to pass the same question on that commit; a file the record lost differs too.
//   since: where that commit's branch begins, when main has the commit already (merged early).
// - local: files that commit does not have (nothing pushed yet, or criteria added since), from the branch's own criteria
//   commit. A rebase may order the items differently, so only their content counts here.
export function changedCriteria(cwd, { main, branch, pushed, since, task }) {
  const baseOf = (ref) => git(cwd, "merge-base", main, ref).out;
  const kept = task.acceptanceApproved ?? {};
  const base = pushed ? since || baseOf(pushed) : null;
  const sent = pushed ? Object.keys(acceptanceFacts(cwd, base, pushed).now ?? {}) : [];
  const recorded = Object.fromEntries(sent.filter((f) => kept[f]).map((f) => [f, kept[f]]));
  const first = { ...acceptanceFacts(cwd, baseOf(branch), branch).approved, ...(task.from ? carriedCriteria(cwd, main, task.from.sha) : {}) };
  const at = reader(cwd, main);
  const byId = (v) => v && { ...(Array.isArray(v) ? {} : v), items: [...itemsOf(v)].sort((a, b) => (String(a?.id) < String(b?.id) ? -1 : 1)) };
  const differs = (f) => !same(byId(withMain(kept[f], at(main, f))), byId(withMain(first[f] ?? null, at(main, f))));
  return {
    pushed: sent.length ? criteriaFacts(cwd, base, pushed, { acceptanceApproved: recorded, criteriaClosed: true }).files : [],
    local: Object.keys(kept).filter((f) => !sent.includes(f) && differs(f)),
  };
}

// The guard's question (T-046): may an autonomous session write `rel` (an acceptance.json, path from the worktree root)?
// value: the file as the write leaves it (parsed, null when unreadable); undefined when the tool's result is unknown
// (NotebookEdit, MCP tools, an Edit whose text is not found once). task: this task in the run's run.json ({} if none).
// Returns the reason to block, or null. No base ref or a git error: null, since the runner judges the branch anyway.
export function criteriaWrite(root, rel, value, task = {}) {
  try {
    const head = git(root, "rev-parse", "--verify", "-q", "HEAD^{commit}");
    const base = head.ok ? git(root, "merge-base", ORIGIN_MAIN, head.out) : head;
    if (!head.ok || !base.ok || !base.out) return null;
    const at = reader(root, head.out);
    const acc = acceptanceFacts(root, base.out, head.out);
    const first = acc.approved?.[rel] ?? null;
    const kept = task.acceptanceApproved?.[rel] ?? null;
    const approved = withMain(kept ?? (task.criteriaClosed ? null : first), at(base.out, rel));
    if (value === undefined) {
      if (!approved) return null;
    } else if (!criteriaFacts(root, base.out, head.out, structuredClone(task), { file: rel, value }).files.includes(rel)) return null;
    const sha = acc.from[rel]?.slice(0, 7);
    const source = kept ? "the runner's record of this task" : first ? `commit ${sha}` : approved ? "main" : "nothing: after its first merge gate the runner takes no new criteria file";
    const ids = (x) => itemsOf(x).map((i) => i?.id);
    const differ = value === undefined ? [] : [...new Set([...ids(approved), ...ids(value)])]
      .filter((id) => !same(itemsOf(approved).find((i) => i?.id === id) ?? null, itemsOf(value).find((i) => i?.id === id) ?? null));
    const what = value === undefined ? "This tool's result cannot be checked against them." : `Items that differ: ${differ.length ? differ.join(", ") : "none (another field of the file)"}.`;
    const undo = first && same(approved, first) ? `, or run \`git checkout ${sha} -- ${rel}\`` : "";
    return `${rel} holds acceptance criteria approved in ${source}; autonomous work does not change approved criteria. ${what} The runner compares the file with the approved criteria and sends the branch back, also when a Bash command changed it. Fit the tests to the criteria. To undo a change, write the approved content back${undo}. If an item is wrong or cannot be met, stop with BLOCKED: <the item and why>`;
  } catch {
    return null;
  }
}
