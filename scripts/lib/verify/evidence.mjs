// Evidence of verify runs: .pmaster/evidence/<feature>/<run>/ (result.json and logs). Each run writes only its own
// folder, so parallel runs never overwrite each other. The same-failure count is read back from these results, and old
// runs are pruned here.
import { randomBytes } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const DAY = 24 * 3600 * 1000;
export const KEEP = 5; // newest runs kept per feature (at least maxSameFailure, so the count can be read back)
export const MAX_AGE_DAYS = 30;
const FRESH_MS = 10 * 60 * 1000; // a folder changed this recently may belong to a run still going

// The guard's protected evidence (scripts/lib/guard.mjs): the same-failure count is read back from the run folders, so
// the agent may not write, copy, link or unpack anything into .pmaster/evidence, its feature folders or a run folder.
// Only the <time>-drive folders the verify and design-sync skills fill with screenshots and API calls stay writable.
export const EVIDENCE_PROTECTED = /(^|\/)\.pmaster\/evidence(\/[^/]+)?\/?$|(^|\/)\.pmaster\/evidence\/[^/]+\/(?![^/]*-drive(\/|$))[^/]+(\/|$)/;
export const RUN_NAME = /^\d{8}-\d{6}-\d{3}-[0-9a-f]{4}$/;
const SKEW_MS = 60 * 1000;
// The time in a run folder's name (UTC, as newRunDir writes it), or NaN.
const nameTime = (n) => {
  const m = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})-(\d{3})-/.exec(n);
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6], +m[7]) : NaN;
};
// A run verify itself wrote: its name is not in the future and matches the startedAt inside (a folder dated ahead would
// otherwise sort after every real run and end every same-failure streak for good).
export const genuine = (n, r, now = Date.now()) => {
  const t = nameTime(n);
  return RUN_NAME.test(n) && t <= now + SKEW_MS && Math.abs(Date.parse(r?.startedAt) - t) <= SKEW_MS;
};
export const evidenceDir = (root, feature) => path.join(root, ".pmaster", "evidence", feature);

// A new run folder: YYYYMMDD-HHMMSS-mmm-<4 hex>. Name order is time order; made without recursive, so a clash retries.
export function newRunDir(root, feature, now = new Date()) {
  const base = evidenceDir(root, feature);
  mkdirSync(base, { recursive: true });
  const stamp = now.toISOString().replace(/[-:]/g, "").replace("T", "-").replace(".", "-").slice(0, 19);
  for (let i = 0; ; i++) {
    const dir = path.join(base, `${stamp}-${randomBytes(2).toString("hex")}`);
    try {
      mkdirSync(dir);
      writeFileSync(path.join(dir, "verify.pid"), String(process.pid));
      return dir;
    } catch (e) {
      if (e.code !== "EEXIST" || i > 20) throw e;
    }
  }
}

// Earlier runs of the feature with a readable result.json, oldest first. A missing or broken result.json is skipped.
export function priorRuns(root, feature, current) {
  const base = evidenceDir(root, feature);
  let names = [];
  try {
    names = readdirSync(base).sort();
  } catch {
    return [];
  }
  // Only folders verify itself names (newRunDir), as real folders and files: a copied, linked or renamed folder is not a run.
  return names.filter((n) => RUN_NAME.test(n) && path.join(base, n) !== current).flatMap((n) => {
    try {
      if (!lstatSync(path.join(base, n)).isDirectory() || !lstatSync(path.join(base, n, "result.json")).isFile()) return [];
      const r = JSON.parse(readFileSync(path.join(base, n, "result.json"), "utf8"));
      return r && typeof r === "object" && typeof r.verdict === "string" && genuine(n, r) ? [r] : [];
    } catch {
      return [];
    }
  });
}

const passedOf = (r) => (typeof r.passed === "number" ? r.passed : (r.acceptance ?? []).filter((a) => a.status === "pass").length);

// Same-failure count (agent-flow AF8) for each signature of the last run: how many runs in a row, ending with it,
// failed with that signature. A VERIFIED run ends the row. A run where more acceptance items pass than in any run since
// the last VERIFIED on the same branch and merge-base starts it again (items are implemented one by one).
export function sameFailureCounts(runs) {
  return walk(runs).counts;
}

function walk(runs) {
  let best = null;
  let prev = null;
  const progress = runs.map((r) => {
    if (prev && (prev.branch !== r.branch || prev.mergeBase !== r.mergeBase)) best = null;
    const passed = passedOf(r);
    const p = best !== null && passed > best;
    best = r.verdict === "VERIFIED" ? passed : Math.max(best ?? 0, passed);
    prev = r;
    return p;
  });
  const last = runs.at(-1);
  const counts = {};
  if (!last || last.verdict === "VERIFIED") return { counts, best };
  for (const sig of new Set(last.signatures ?? [])) {
    let n = 0;
    for (let i = runs.length - 1; i >= 0; i--) {
      if (runs[i].verdict === "VERIFIED" || !(runs[i].signatures ?? []).includes(sig)) break;
      n++;
      if (progress[i]) break;
    }
    counts[sig] = n;
  }
  return { counts, best };
}

// The streak a run writes into its result.json: { counts: { <signature>: n }, best } (best: the most acceptance items
// passed since the last VERIFIED). Each count is the larger of the walk back over the runs still on disk and the newest
// earlier run's own streak plus one, so removed run folders do not lower it, and neither does a lowered streak (nor a
// result.json of an earlier version without one) below what the runs on disk show. Two runs that ran at the same time
// did not see each other's streak; the walk back counts both.
export function streakOf(prior, current) {
  const w = walk([...prior, current]);
  if (current.verdict === "VERIFIED") return { counts: {}, best: w.best };
  const p = prior.at(-1);
  const s = p && p.verdict !== "VERIFIED" && p.streak && typeof p.streak === "object" ? p.streak : null;
  const storedBest = s && p.branch === current.branch && p.mergeBase === current.mergeBase && typeof s.best === "number" ? s.best : null;
  const restart = storedBest !== null && passedOf(current) > storedBest;
  const counts = {};
  for (const [sig, n] of Object.entries(w.counts)) {
    const before = s?.counts?.[sig];
    counts[sig] = Math.max(n, !restart && Number.isInteger(before) && before > 0 ? before + 1 : 1);
  }
  return { counts, best: Math.max(w.best ?? 0, storedBest ?? 0) };
}

// Keep per feature the newest `keep` runs, the newest `keep` other folders and the last VERIFIED run; drop the rest,
// and anything older than 30 days except that last VERIFIED run. Runs are the folders verify names (RUN_NAME) with a
// readable result.json; other folders (screenshots, anything else) are counted apart, so they never push runs out (the
// same-failure count reads the runs back). Never dropped: the current run, a run whose verify process is still alive
// (its verify.pid), and other folders changed in the last 10 minutes (screenshots being taken).
export function prune(root, { keep = KEEP, current, now = Date.now() } = {}) {
  const top = path.join(root, ".pmaster", "evidence");
  let features = [];
  try {
    features = readdirSync(top, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    return;
  }
  for (const f of features) {
    const base = path.join(top, f);
    const names = readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
    const verdict = (n) => {
      if (!RUN_NAME.test(n)) return null;
      try {
        const r = JSON.parse(readFileSync(path.join(base, n, "result.json"), "utf8"));
        return genuine(n, r, now) ? (r.verdict ?? null) : null;
      } catch {
        return null;
      }
    };
    const verdicts = new Map(names.map((n) => [n, verdict(n)]));
    const lastPass = names.findLast((n) => verdicts.get(n) === "VERIFIED");
    const runs = names.filter((n) => verdicts.get(n) !== null);
    const others = names.filter((n) => verdicts.get(n) === null);
    const newest = new Set([...runs.slice(-keep), ...others.slice(-keep)]);
    for (const n of names) {
      const dir = path.join(base, n);
      if (n === lastPass || dir === current || (verdicts.get(n) === null && RUN_NAME.test(n) && running(dir))) continue;
      let mtime;
      try {
        mtime = statSync(dir).mtimeMs;
      } catch {
        continue;
      }
      if (now - mtime < FRESH_MS && verdicts.get(n) === null) continue;
      if (!newest.has(n) || now - mtime > MAX_AGE_DAYS * DAY) rmSync(dir, { recursive: true, force: true });
    }
    try {
      if (!readdirSync(base).length) rmSync(base, { recursive: true, force: true });
    } catch {}
  }
}

// A run whose verify is still going: its verify.pid names a live process.
function running(dir) {
  try {
    const pid = Number(readFileSync(path.join(dir, "verify.pid"), "utf8"));
    if (!Number.isInteger(pid) || pid <= 0) return false;
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e?.code === "EPERM";
  }
}

// Files of earlier versions, no longer used: removed so they cannot be mistaken for live state.
export function removeOldState(root) {
  const f = path.join(root, ".pmaster", "state", "attempts.json");
  if (existsSync(f)) rmSync(f, { force: true });
}
