// TASKS.md: every task line needs a verify field; the In Progress section names the active task and its feature.
import { existsSync } from "node:fs";
import path from "node:path";
import { readTaskLines } from "../task-records.mjs";

export function readTasks(root) {
  if (!existsSync(path.join(root, "TASKS.md"))) return null;
  return readTaskLines(root).filter((t) => t.id).map((t) => ({ ...t, open: !t.checked }));
}

export function inProgress(tasks) {
  // A ticked line still in In Progress counts: ticking it is not the same as passing verify.
  return (tasks ?? []).filter((t) => t.section === "In Progress");
}

export function checkVerifyFields(tasks) {
  if (tasks === null) return { status: "not-present", missingVerify: [] };
  const missing = tasks.filter((t) => !t.verify).map((t) => t.id);
  return {
    status: missing.length ? "fail" : "pass",
    missingVerify: missing,
    reason: missing.length ? `${missing.join(", ")} in TASKS.md has no verify field. Add "-> verify: <command or check>".` : undefined,
  };
}
