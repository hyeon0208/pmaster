// wiki-finished-plans (T-143) and the tasks after it: the plans of finished features are in the service wiki and their
// originals are gone, with nothing left out and nothing that still points at them. Runs on this repository's own documents.
// Each task adds its features to PIECES; the steps are in docs/wiki/architecture/wiki-filing.md.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { collectDocs, INDEX, requiredDocs } from "../lib/docs-index.mjs";
import "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const read = (rel) => readFileSync(path.join(repo, rel), "utf8");
const isThere = (rel) => existsSync(path.join(repo, rel));
const filesIn = (dir) => readdirSync(path.join(repo, dir), { withFileTypes: true, recursive: true })
  .filter((e) => e.isFile()).map((e) => path.relative(repo, path.join(e.parentPath, e.name)));
const PLAN = /^(intent|questions.*|cross-review|plan|options)\.md$/;

// feature: the task's own folder, with its moved.md. from: the commit the originals are read at. plans: how many lines each
// original had there. empty: features whose plan held nothing to move. noCriteria: features that never had an
// acceptance.json. asks: code, and what the page it asks for must explain.
const PIECES = [
  {
    feature: "wiki-finished-plans",
    from: "976190bd",
    plans: {
      "guard-behind-tools": { "intent.md": 83, "questions.md": 17, "cross-review.md": 32 },
      "guard-comment-quotes": { "intent.md": 85, "questions.md": 17, "cross-review.md": 31 },
      "guard-grouped-commands": { "intent.md": 120, "cross-review.md": 120 },
      "guard-missed-commands": { "intent.md": 75, "questions.md": 39, "cross-review.md": 68 },
      "guard-package-runners": { "intent.md": 73, "questions.md": 23, "questions-review.md": 9, "cross-review.md": 34 },
      "entry-through-link": { "intent.md": 54, "questions.md": 13, "cross-review.md": 29 },
      "patch-through-link": { "intent.md": 69, "questions.md": 12, "cross-review.md": 58 },
      "protected-approve": { "intent.md": 113, "cross-review.md": 95 },
      "protected-table": { "intent.md": 56, "questions.md": 8, "cross-review.md": 65 },
      "three-security-findings": { "intent.md": 7 },
    },
    empty: ["three-security-findings"],
    asks: [
      { code: "scripts/lib/guard.mjs", source: "guard-comment-quotes", says: ["`RUNNERS`", "`PACKAGE_RUNNERS`"] },
      { code: "scripts/lib/guard.mjs", source: "guard-missed-commands", says: ["`DEPLOY`"] },
    ],
  },
  {
    feature: "wiki-plans-verify",
    from: "4c45bbb2",
    plans: {
      "count-in-strings": { "intent.md": 56, "cross-review.md": 31 },
      "tests-in-strings": { "intent.md": 58, "cross-review.md": 29 },
      "exact-base-ref": { "intent.md": 73, "cross-review.md": 27 },
      "exact-test-names": { "intent.md": 72, "cross-review.md": 64 },
      "failure-signature": { "intent.md": 58, "questions.md": 8, "cross-review.md": 29 },
      "no-output-failure": { "intent.md": 56, "cross-review.md": 28 },
      "one-base-rule": { "intent.md": 37, "questions.md": 46, "cross-review.md": 27 },
      "verify-needs-base": { "intent.md": 54, "questions.md": 33, "cross-review.md": 59 },
      "verify-origin-base": { "questions.md": 37 },
      "verify-hung-check": { "intent.md": 66, "questions.md": 11, "cross-review.md": 33 },
      "verify-parallel": { "intent.md": 39, "cross-review.md": 26 },
      "verify-temp-cleanup": { "intent.md": 35, "cross-review.md": 29 },
      "task-number-twice": { "intent.md": 56, "questions.md": 17, "cross-review.md": 31 },
      "stop-hook-slow-verify": { "intent.md": 48, "questions.md": 16, "cross-review.md": 41 },
      "gitleaks-error-reason": { "intent.md": 9, "cross-review.md": 39 },
      "prove-check-flaky": {},
      "long-prompt": { "intent.md": 43 },
    },
    empty: [],
    asks: [
      { code: "scripts/lib/verify/git.mjs", source: "one-base-rule", says: ["`resolveBase`", "`namedBase`", "`whyNoBase`"] },
      { code: "scripts/lib/verify/test-count.mjs", source: "tests-in-strings", says: ["`readSource`"] },
      { code: "scripts/lib/verify/run.mjs", source: "verify-hung-check", says: ["`PMX_VERIFY_LIMIT_SEC`"] },
      { code: "scripts/lib/stop-hook.mjs", source: "stop-hook-slow-verify", says: ["last-verified.json"] },
    ],
  },
  {
    feature: "wiki-plans-review",
    from: "62378134",
    plans: {
      "review-unify": { "intent.md": 138 },
      "review-unify-fixes": {},
      "review-unify-rest": { "intent.md": 46 },
      "subscription-reviewers": { "intent.md": 168, "cross-review.md": 123 },
      "codex-answer-form": { "intent.md": 59, "cross-review.md": 30 },
      "security-seat": { "intent.md": 70, "cross-review.md": 31 },
      "one-reviewer-default": { "intent.md": 67, "cross-review.md": 31 },
      "one-answer-rule": { "intent.md": 80, "cross-review.md": 31 },
      "review-answer-kept": { "intent.md": 55, "cross-review.md": 37 },
      "blocked-reviewer": { "intent.md": 48, "cross-review.md": 63 },
      "local-review-real": { "intent.md": 65, "questions.md": 23, "questions-2.md": 15, "cross-review.md": 56 },
      "one-line-dispute": { "intent.md": 30 },
      "closed-stays-closed": { "intent.md": 55, "cross-review.md": 27 },
      "keep-findings": { "intent.md": 103, "cross-review.md": 74 },
      "restored-finding-text": { "intent.md": 62, "questions.md": 21, "questions-review.md": 8, "cross-review.md": 29 },
      "stop-cuts-reviewers": { "intent.md": 43 },
    },
    empty: [],
    asks: [
      { code: "scripts/lib/review/main.mjs", source: "review-unify", says: ["`pickStage`"] },
      { code: "scripts/lib/review/lineup.mjs", source: "review-unify", says: ["`reviewerCount`"] },
      { code: "scripts/lib/review/subscription.mjs", source: "subscription-reviewers", says: ["`QUESTION_VERSION`", "`codexAnswer`"] },
      { code: "scripts/lib/auto/review.mjs", source: "one-answer-rule", says: ["`judgeAnswer`"] },
      { code: "scripts/lib/auto/gate.mjs", source: "closed-stays-closed", says: ["`openCriticals`"] },
      { code: "scripts/check-secrets", source: "local-review-real", says: ["`readable`"] },
    ],
  },
  {
    feature: "wiki-plans-auto-judge",
    from: "ee95272a",
    plans: {
      "auto-blocked-hold": { "intent.md": 69, "cross-review.md": 32 },
      "auto-criteria-first": { "intent.md": 53, "questions.md": 19, "cross-review.md": 28 },
      "auto-criteria-guard": { "intent.md": 61, "questions.md": 37, "questions-2.md": 15, "cross-review.md": 28 },
      "auto-guard": {},
      "auto-env-tests": { "questions.md": 20 },
      "auto-merged-early": { "intent.md": 50, "cross-review.md": 66 },
      "final-check-red-tests": { "intent.md": 52, "cross-review.md": 58 },
      "final-check-resumed": { "intent.md": 66, "questions.md": 29, "questions-review.md": 8, "cross-review.md": 30 },
      "fix-without-ci": { "intent.md": 57, "cross-review.md": 101 },
      "frozen-check-logs": { "intent.md": 62, "questions.md": 23, "cross-review.md": 33 },
      "frozen-package-json": { "intent.md": 60, "questions.md": 27, "cross-review.md": 57 },
      "frozen-settings-writable": { "intent.md": 58, "questions.md": 13, "cross-review.md": 28 },
      "resume-criteria": { "intent.md": 60, "questions.md": 17, "questions-2.md": 12, "cross-review.md": 31 },
      "resume-record": { "intent.md": 75, "questions.md": 22, "cross-review.md": 48 },
    },
    empty: [],
    asks: [
      { code: "scripts/lib/auto/gate.mjs", source: "auto-criteria-first", says: ["`criteriaReasons`"] },
      { code: "scripts/lib/auto/criteria.mjs", source: "auto-criteria-guard", says: ["`criteriaFacts`"] },
      { code: "scripts/lib/auto/criteria.mjs", source: "resume-criteria", says: ["`changedCriteria`"] },
      { code: "scripts/lib/auto/claude.mjs", source: "auto-blocked-hold", says: ["`blockedReason`"] },
      { code: "scripts/lib/auto/ci.mjs", source: "fix-without-ci", says: ["`ciOpen`"] },
      { code: "scripts/lib/auto/merge.mjs", source: "auto-merged-early", says: ["`settleEarly`"] },
      { code: "scripts/lib/auto/record.mjs", source: "resume-record", says: ["`keepHolds`"] },
      { code: "scripts/lib/auto/main.mjs", source: "final-check-resumed", says: ["`Runner.finalBefore`"] },
      { code: "scripts/lib/auto/frozen-checks.mjs", source: "frozen-package-json", says: ["`putCommands`"] },
      { code: "scripts/lib/auto/frozen-checks.mjs", source: "frozen-settings-writable", says: ["`workflow.config.json`"] },
      { code: "scripts/lib/auto/check-logs.mjs", source: "frozen-check-logs", says: ["`passedLater`"] },
    ],
  },
  {
    feature: "wiki-plans-check-speed",
    from: "f3fddf00",
    plans: {
      "cut-with-children": { "intent.md": 62, "questions.md": 11, "questions-2.md": 8, "cross-review.md": 29 },
      "deps-limit": { "intent.md": 73, "questions.md": 21, "cross-review.md": 43 },
      "prove-deps-limit": { "intent.md": 57, "questions.md": 8, "cross-review.md": 35 },
      "prove-install-failed": { "intent.md": 66, "questions.md": 11, "cross-review.md": 42 },
      "half-copied-deps": { "intent.md": 31 },
      "read-only-copy": { "intent.md": 31 },
      "red-copy-limit": { "intent.md": 62, "questions.md": 34, "cross-review.md": 66 },
      "red-nested-packages": { "intent.md": 74, "questions.md": 16, "cross-review.md": 32 },
      "codex-beside-gitleaks": { "intent.md": 25 },
      "suite-time-limit": { "intent.md": 36, "cross-review.md": 37 },
      "test-gaps": {},
      "test-temp-cleanup": { "intent.md": 28 },
      "long-test-files": { "intent.md": 41 },
      "ci-by-time": { "intent.md": 55, "cross-review.md": 86 },
      "ci-in-parts": { "intent.md": 69, "cross-review.md": 107 },
      "ci-judges": { "intent.md": 34 },
      "ci-speed": { "intent.md": 29 },
      "land-finished-message": { "intent.md": 29 },
      "land-in-progress-message": { "intent.md": 25 },
      "revert-in-ci": { "intent.md": 59, "questions.md": 24, "cross-review.md": 28 },
      "main-ci-busy": {},
      "running-ci-logs": { "cross-review.md": 46 },
    },
    empty: [],
    asks: [
      { code: "scripts/lib/verify/red.mjs", source: "red-nested-packages", says: ["`bringNodeModules`"] },
      { code: "scripts/lib/verify/red.mjs", source: "red-copy-limit", says: ["`bringBuildOutput`"] },
      { code: "scripts/lib/verify/copy-files.mjs", source: "red-copy-limit", says: ["`copy-files.mjs`"] },
      { code: "scripts/lib/verify/limited.mjs", source: "cut-with-children", says: ["`runLimited`"] },
      { code: "scripts/lib/verify/run.mjs", source: "suite-time-limit", says: ["`LIMIT_SEC`"] },
      { code: "scripts/lib/verify/suite-part.mjs", source: "ci-by-time", says: ["file-times.json"] },
      { code: "scripts/lib/verify/suite-parts.mjs", source: "ci-in-parts", says: ["`takeParts`"] },
      { code: "scripts/lib/verify/reuse.mjs", source: "ci-speed", says: ["`testsOf`"] },
      { code: "scripts/lib/verify/test-count.mjs", source: "revert-in-ci", says: ["`revertExceptionAllowed`"] },
      { code: "scripts/lib/prove-check.mjs", source: "prove-deps-limit", says: ["`proveLimitSec`"] },
      { code: "scripts/lib/prove-check.mjs", source: "prove-install-failed", says: ["`installFailed`"] },
      { code: "scripts/worktree-deps", source: "deps-limit", says: ["`PMX_DEPS_LIMIT_SEC`"] },
      { code: "scripts/worktree-deps", source: "half-copied-deps", says: ["`node_modules/node_modules`"] },
      { code: "scripts/lib/land.mjs", source: "land-finished-message", says: ["`commitMessage`"] },
      { code: "scripts/lib/land.mjs", source: "land-in-progress-message", says: ["`commitMessage`"] },
      { code: "scripts/lib/auto/ci.mjs", source: "running-ci-logs", says: ["`jobLog`"] },
      { code: "scripts/test/side-by-side.mjs", source: "long-test-files", says: ["`testInTwo`"] },
    ],
  },
  {
    feature: "wiki-plans-auto-start",
    from: "75fe38f0",
    plans: {
      "auto-handover": { "intent.md": 108, "cross-review.md": 130 },
      "auto-handover-work": { "intent.md": 27 },
      "handover-by-number": { "intent.md": 48, "cross-review.md": 55 },
      "leave-decisions": { "intent.md": 60, "cross-review.md": 58 },
      "leftover-tasks": { "intent.md": 52, "cross-review.md": 105 },
      "leftover-tasks-red-tests": { "intent.md": 27 },
      "auto-language": { "intent.md": 48, "questions.md": 9, "cross-review.md": 31 },
      "auto-author-marker": { "intent.md": 51, "questions.md": 8, "cross-review.md": 28 },
      "auto-finish-notice": { "intent.md": 26 },
      "auto-fast": { "intent.md": 29, "cross-review.md": 24 },
      "auto-without-protection": { "intent.md": 109, "cross-review.md": 86 },
      "public-report-words": { "intent.md": 64, "questions.md": 21, "cross-review.md": 58 },
      "report-gaps": { "intent.md": 69, "questions.md": 8, "cross-review.md": 80 },
      "failed-checks-report": { "intent.md": 61, "questions.md": 9, "cross-review.md": 41 },
      "start-binding": { "intent.md": 51, "questions.md": 11, "cross-review.md": 29 },
      "next-start-same-moment": {},
      "leader-gaps": { "intent.md": 55, "cross-review.md": 58 },
    },
    empty: [],
    asks: [
      { code: "scripts/lib/auto/hook.mjs", source: "start-binding", says: ["`onAnswer`"] },
      { code: "scripts/lib/auto/words.mjs", source: "auto-handover", says: ["`grantHandover`"] },
      { code: "scripts/lib/auto/words.mjs", source: "handover-by-number", says: ["`otherTask`"] },
      { code: "scripts/lib/auto/queue.mjs", source: "auto-handover-work", says: ["`pins`"] },
      { code: "scripts/lib/auto/person-decides.mjs", source: "leave-decisions", says: ["`UNCONFIRMED`"] },
      { code: "scripts/lib/auto/main.mjs", source: "leader-gaps", says: ["`notForLeader`"] },
      { code: "scripts/lib/auto/state.mjs", source: "next-start-same-moment", says: ["`pendingStart`"] },
      { code: "scripts/lib/auto/notify.mjs", source: "auto-finish-notice", says: ["`osascript`"] },
      { code: "scripts/lib/auto/watch.mjs", source: "auto-finish-notice", says: ["watch --wait`"] },
      { code: "scripts/lib/auto/text.mjs", source: "auto-language", says: ["`docsLanguage`"] },
      { code: "scripts/lib/auto/text.mjs", source: "auto-author-marker", says: ["`runner.author`"] },
      { code: "scripts/lib/auto/report.mjs", source: "public-report-words", says: ["`mayBeOpen`"] },
      { code: "scripts/lib/auto/report.mjs", source: "report-gaps", says: ["`fitted`"] },
      { code: "scripts/lib/auto/report.mjs", source: "failed-checks-report", says: ["`NAMES_SHOWN`"] },
      { code: "scripts/lib/auto/copy.mjs", source: "public-report-words", says: ["`withoutFolders`"] },
      { code: "scripts/lib/auto/ci.mjs", source: "auto-fast", says: ["`ciChecksAlone`"] },
      { code: "scripts/lib/auto/ci.mjs", source: "auto-without-protection", says: ["`branchRules`"] },
      { code: "scripts/lib/auto/ci.mjs", source: "report-gaps", says: ["`ciFailure`"] },
      { code: "scripts/lib/auto/prompts.mjs", source: "leftover-tasks", says: ["`LEFT_OVER`"] },
    ],
  },
  {
    feature: "wiki-plans-auto-git",
    from: "30693d4a",
    plans: {
      "git-change-noticed": { "intent.md": 88, "cross-review.md": 59 },
      "git-replace": { "intent.md": 66, "questions.md": 19, "questions-2.md": 10, "cross-review.md": 30 },
      "shared-git-restore": { "intent.md": 103, "cross-review.md": 125 },
      "shared-git-state": { "intent.md": 85, "cross-review.md": 75 },
      "leader-no-git-login": { "intent.md": 71, "cross-review.md": 30 },
      "split-work": { "intent.md": 69 },
      "split-work-run": { "intent.md": 85, "cross-review.md": 78 },
      "tasks-md-conflict": { "intent.md": 64, "cross-review.md": 66 },
      "session-leftovers": { "intent.md": 40, "cross-review.md": 41 },
      "cut-off-wait": {},
      "fetch-advice-in-session": { "intent.md": 46, "questions.md": 9, "cross-review.md": 27 },
    },
    empty: [],
    asks: [
      { code: "scripts/lib/session.mjs", source: "split-work", says: ["pmx-session prs"] },
      { code: "scripts/lib/auto/shared-git.mjs", source: "git-change-noticed", says: ["`HOOK_BYTES`"] },
      { code: "scripts/lib/auto/shared-git.mjs", source: "shared-git-restore", says: ["`config.lock`"] },
      { code: "scripts/lib/auto/shared-git.mjs", source: "git-replace", says: ["`MARK_FILES`"] },
      { code: "scripts/lib/auto/origin.mjs", source: "split-work-run", says: ["`originEnv`"] },
      { code: "scripts/lib/auto/origin.mjs", source: "git-change-noticed", says: ["`keepStart`"] },
      { code: "scripts/lib/auto/order.mjs", source: "split-work-run", says: ["`Turns`"] },
      { code: "scripts/lib/auto/copy.mjs", source: "shared-git-state", says: ["`folderOf`"] },
      { code: "scripts/lib/auto/record-conflict.mjs", source: "tasks-md-conflict", says: ["`taskProblem`"] },
      { code: "scripts/lib/auto/claude.mjs", source: "leader-no-git-login", says: ["`sessionEnv`"] },
      { code: "scripts/lib/auto/claude.mjs", source: "fetch-advice-in-session", says: ["`PMX_AUTO_RUN`"] },
      { code: "scripts/lib/auto/leftovers.mjs", source: "session-leftovers", says: ["`shell-snapshots`"] },
      { code: "scripts/lib/verify/git.mjs", source: "git-replace", says: ["`REAL_COMMITS`"] },
    ],
  },
  {
    feature: "wiki-plans-guides",
    from: "6eb4f2fb",
    plans: {
      "design-canvas": { "intent.md": 111, "questions.md": 32, "cross-review.md": 62 },
      "design-canvas-words": { "intent.md": 36 },
      "design-gate": { "intent.md": 104, "questions.md": 32, "cross-review.md": 62 },
      "no-design-question": { "intent.md": 52, "cross-review.md": 75 },
      "expert-guides": { "intent.md": 77, "cross-review.md": 134 },
      "fitted-guides": { "intent.md": 65, "cross-review.md": 94 },
      "ai-docs-english": { "intent.md": 59, "cross-review.md": 78 },
      "stack-neutral-guidance": { "intent.md": 71, "cross-review.md": 101 },
      "writing-templates": { "intent.md": 64, "cross-review.md": 91 },
      "weaker-notes": { "intent.md": 39 },
    },
    empty: [],
    asks: [
      { code: "scripts/lib/design-canvas.mjs", source: "design-canvas", says: ["`hasDesign`"] },
      { code: "scripts/lib/plan-gate.mjs", source: "design-gate", says: ["`designGap`"] },
      { code: "docs/experts/backend.md", source: "expert-guides", says: ["1KB"] },
      { code: ".claude/skills/pmx-fit/SKILL.md", source: "fitted-guides", says: ["`Not used"] },
      { code: ".claude/skills/be-feat/SKILL.md", source: "stack-neutral-guidance", says: ["`Commands`"] },
      { code: "backend/AGENTS.md", source: "stack-neutral-guidance", says: ["rule-map.md"] },
      { code: "scripts/check-docs.mjs", source: "ai-docs-english", says: ["`Languages:`"] },
      { code: "scripts/check-docs.mjs", source: "fitted-guides", says: ["600자"] },
      { code: "scripts/lib/pr-body.mjs", source: "writing-templates", says: ["`bodyProblem`"] },
      { code: "scripts/lib/install/github/ko/pull_request_template.md", source: "writing-templates", says: ["pmaster:template"] },
      { code: "scripts/lib/install/update.mjs", source: "weaker-notes", says: ["WEAKER"] },
    ],
  },
  {
    feature: "wiki-plans-projects",
    from: "914070dc",
    plans: {
      "adopt-followup": { "intent.md": 30, "cross-review.md": 53 },
      "adopt-root-package": { "intent.md": 69, "cross-review.md": 89 },
      "app-folders": { "intent.md": 142, "cross-review.md": 64 },
      "app-folders-connect": { "intent.md": 33, "questions.md": 31 },
      "app-folders-list": { "intent.md": 31 },
      "app-folders-new": { "intent.md": 33 },
      "connect-missed-apps": { "intent.md": 32, "cross-review.md": 43 },
      "nextjs-adopt": { "intent.md": 124, "cross-review.md": 59 },
      "nextjs-handoff": { "intent.md": 25 },
      "actions-through-service": { "intent.md": 59, "questions.md": 19, "cross-review.md": 60 },
      "stack-structure": { "intent.md": 179, "cross-review.md": 70 },
      "setup-wizard": { "intent.md": 74, "cross-review.md": 30 },
      "init-identity": { "intent.md": 30 },
      "github-setup": { "intent.md": 96, "cross-review.md": 64 },
      "ai-level": { "intent.md": 89, "cross-review.md": 70 },
      "release-v2-1-0": {},
    },
    empty: ["release-v2-1-0"],
    noCriteria: ["app-folders", "release-v2-1-0"],
    asks: [
      { code: "scripts/lib/install/wizard.mjs", source: "setup-wizard", says: ["`QUESTIONS`"] },
      { code: "scripts/lib/install/answers.mjs", source: "setup-wizard", says: ["`QUESTIONS`"] },
      { code: "scripts/lib/install/screen/frame.mjs", source: "setup-wizard", says: ["`NO_COLOR`"] },
      { code: "scripts/lib/install/install.mjs", source: "init-identity", says: ["`checkIdentity`"] },
      { code: "scripts/lib/install/install.mjs", source: "app-folders-new", says: ["`inFolders`"] },
      { code: "scripts/lib/install/adopt.mjs", source: "adopt-root-package", says: ["`agentsBlock`"] },
      { code: "scripts/lib/install/adopt.mjs", source: "app-folders-connect", says: ["`proposeChecks`"] },
      { code: "scripts/lib/json-schema.mjs", source: "adopt-root-package", says: ["`additionalProperties`"] },
      { code: "scripts/lib/install/find-apps.mjs", source: "nextjs-adopt", says: ["`hasServerCode`"] },
      { code: "scripts/lib/install/find-apps.mjs", source: "connect-missed-apps", says: ["`unknownFolders`"] },
      { code: "scripts/lib/apps.mjs", source: "app-folders", says: ["`ownerOf`"] },
      { code: "scripts/lib/apps.mjs", source: "app-folders-list", says: ["`STACKS`"] },
      { code: "scripts/lib/env-files.mjs", source: "adopt-followup", says: ["`committedEnvFiles`"] },
      { code: "scripts/check-secrets", source: "adopt-followup", says: ["`gitleaksConfig`"] },
      { code: ".githooks/pre-commit", source: "adopt-followup", says: ["`CLAUDECODE`"] },
      { code: "scripts/lib/git-config.mjs", source: "ai-level", says: ["`LEVELS`"] },
      { code: "scripts/lib/pmx-config.mjs", source: "ai-level", says: ["`offerCommit`"] },
      { code: "scripts/lib/github-setup.mjs", source: "github-setup", says: ["`tellUpload`", "`--atomic`"] },
      { code: "scripts/lib/session.mjs", source: "nextjs-handoff", says: ["`STACKS`"] },
      { code: "templates/frontend/nextjs/eslint.rules.js", source: "stack-structure", says: ["`boundariesConfig`"] },
      { code: "templates/frontend/nextjs/eslint.rules.js", source: "actions-through-service", says: ["`server/auth`"] },
      { code: "templates/frontend/nextjs/AGENTS.md", source: "stack-structure", says: ["`route.ts`"] },
    ],
  },
  {
    feature: "wiki-plans-update-status",
    from: "99839c5b",
    plans: {
      "pmx-update": { "intent.md": 84, "options.md": 39, "cross-review.md": 21 },
      "pmx-update-followups": { "intent.md": 59, "questions.md": 30, "questions-2.md": 10, "cross-review.md": 30 },
      "installed-json-alarm": { "intent.md": 95, "cross-review.md": 56 },
      "records-cleanup": { "intent.md": 92, "plan.md": 25, "questions.md": 42 },
      "records-cleanup-fixes": { "plan.md": 20, "questions.md": 39 },
      "resume-and-list": { "intent.md": 109 },
      "stage-records": { "intent.md": 58, "questions.md": 27 },
      "status-language": { "intent.md": 37 },
    },
    empty: [],
    asks: [
      { code: "scripts/pmx-update", source: "pmx-update", says: ["`--accept-weaker`"] },
      { code: "scripts/lib/update/run.mjs", source: "pmx-update", says: ["`--accept-weaker`"] },
      { code: "scripts/lib/install/update.mjs", source: "pmx-update", says: ["`plannedAt`"] },
      { code: "scripts/lib/install/install.mjs", source: "installed-json-alarm", says: ["`readRecord`"] },
      { code: "scripts/lib/update/signature.mjs", source: "pmx-update-followups", says: ["`checkTag`"] },
      { code: "scripts/lib/install/ci-changes.mjs", source: "pmx-update-followups", says: ["`ciChanges`"] },
      { code: "scripts/lib/install/old-plan.mjs", source: "pmx-update-followups", says: ["`PLAN_VERSION`"] },
      { code: "scripts/lib/guard.mjs", source: "pmx-update-followups", says: ["`stagingOpen`"] },
      { code: "scripts/lib/docs-guard.mjs", source: "records-cleanup", says: ["`transcript_path`"] },
      { code: "scripts/lib/docs-guard.mjs", source: "records-cleanup-fixes", says: ["`compact_boundary`"] },
      { code: "scripts/lib/verify/evidence.mjs", source: "records-cleanup", says: ["`KEEP`"] },
      { code: "scripts/lib/verify/evidence.mjs", source: "records-cleanup-fixes", says: ["`streakOf`"] },
      { code: "scripts/lib/mistakes.mjs", source: "records-cleanup", says: ["`resolvedAt`"] },
      { code: "scripts/lib/state-file.mjs", source: "records-cleanup", says: ["`withLock`", "`writeAtomic`"] },
      { code: "scripts/lib/status.mjs", source: "resume-and-list", says: ["`resumeContext`"] },
      { code: "scripts/lib/status.mjs", source: "status-language", says: ["`TEXT`"] },
      { code: "scripts/lib/skills-hook.mjs", source: "resume-and-list", says: ["`sessionSummary`"] },
      { code: "scripts/lib/active-record.mjs", source: "stage-records", says: ["`recordActive`"] },
    ],
  },
  {
    feature: "wiki-plans-wiki",
    from: "51a81996",
    plans: {
      "service-wiki": { "intent.md": 152, "cross-review.md": 46 },
      "wiki-frame": { "intent.md": 83, "questions.md": 27, "cross-review.md": 32 },
      "wiki-ingest": { "intent.md": 77, "questions.md": 28, "cross-review.md": 32 },
      "wiki-in-services": { "intent.md": 72, "questions.md": 34, "cross-review.md": 63 },
      "wiki-task-end": { "intent.md": 78, "questions.md": 33, "cross-review.md": 63 },
      "wiki-lint": { "intent.md": 66, "questions.md": 35, "cross-review.md": 63 },
      "wiki-autonomous-work": { "intent.md": 68, "questions.md": 21, "cross-review.md": 31 },
      "wiki-topics": { "intent.md": 66, "questions.md": 25, "cross-review.md": 30 },
      "wiki-update-checks": { "intent.md": 35 },
      "wiki-finished-plans": { "intent.md": 100, "questions.md": 21, "cross-review.md": 68 },
      "wiki-plans-verify": { "intent.md": 42 },
      "wiki-plans-review": { "intent.md": 39 },
      "wiki-plans-check-speed": { "intent.md": 43 },
      "wiki-plans-auto-start": { "intent.md": 40 },
      "wiki-plans-auto-judge": { "intent.md": 36 },
      "wiki-plans-auto-git": { "intent.md": 39 },
      "wiki-plans-guides": { "intent.md": 45, "cross-review.md": 34 },
      "wiki-plans-projects": { "intent.md": 47 },
      "wiki-plans-update-status": { "intent.md": 43 },
    },
    empty: [],
    asks: [
      { code: "scripts/lib/docs-index.mjs", source: "wiki-frame", says: ["`writeIndex`", "`docsOn`"] },
      { code: "scripts/lib/docs-index.mjs", source: "service-wiki", says: ["`placeFiles`"] },
      { code: "scripts/lib/docs-index.mjs", source: "wiki-update-checks", says: ["`lostPaths`"] },
      { code: "scripts/lib/docs-guard.mjs", source: "wiki-frame", says: ["`sessionStart`"] },
      { code: ".claude/skills/pmx-wiki/SKILL.md", source: "wiki-ingest", says: ["`git check-ignore`"] },
      { code: ".claude/skills/pmx-wiki/SKILL.md", source: "wiki-in-services", says: ["`/pmx-wiki start`"] },
      { code: ".claude/skills/pmx-ask/SKILL.md", source: "service-wiki", says: ["`context: fork`"] },
      { code: ".claude/agents/pmx-ask.md", source: "service-wiki", says: ["`context: fork`"] },
      { code: "scripts/test/wiki-finished-plans.test.mjs", source: "wiki-finished-plans", says: ["`PIECES`", "`moved.md`"] },
      { code: "scripts/lib/install/install.mjs", source: "wiki-ingest", says: ["`RAW_RULE`"] },
      { code: "scripts/lib/install/update.mjs", source: "wiki-in-services", says: ["`OLD_USAGE`"] },
      { code: "scripts/lib/install/update.mjs", source: "wiki-update-checks", says: ["`ownWiki`"] },
      { code: "scripts/lib/verify/wiki-record.mjs", source: "wiki-task-end", says: ["`wikiRecords`"] },
      { code: "scripts/lib/wiki-check.mjs", source: "wiki-lint", says: ["`brokenLinks`"] },
    ],
  },
];

const folder = (name) => `product/features/${name}`;
const originals = (plans) => Object.entries(plans).flatMap(([name, files]) => Object.entries(files).map(([file, lines]) => ({ old: `${name}/${file}`, lines })));
// A page says at its end where it came from (원본:).
const cameFrom = (rel, name) => read(rel).split("\n").some((l) => l.startsWith("원본:") && l.includes(`\`${folder(name)}/`));

test("wiki-finished-plans: plans-in-wiki: every finished plan has a page in the index, and the originals are gone", () => {
  const index = read(INDEX);
  const pages = collectDocs(repo).filter((d) => d.kind === "wiki");
  for (const { plans, empty, noCriteria = [] } of PIECES) for (const name of Object.keys(plans)) {
    assert.deepEqual(readdirSync(path.join(repo, folder(name))).filter((f) => PLAN.test(f)), [], `${name}: plans are still there`);
    for (const kept of noCriteria.includes(name) ? ["progress.md"] : ["acceptance.json", "progress.md"]) assert.ok(isThere(`${folder(name)}/${kept}`), `${name}/${kept} is gone`);
    if (empty.includes(name)) continue;
    const from = pages.filter((d) => cameFrom(d.rel, name));
    assert.ok(from.length, `no page says it came from ${name}`);
    for (const d of from) assert.ok(index.includes(`](${d.name})`), `${d.rel} is not in the index`);
  }
});

// The files of the repository that a row names: a decision record by its number, the others by their path.
function assertNamedFiles(row, where) {
  const records = readdirSync(path.join(repo, "docs/adr"));
  for (const [, named] of where.matchAll(/`((?:docs|scripts|product)\/[^`\s]+)`/g)) {
    const [, number] = /^docs\/adr\/(\d{4})$/.exec(named) ?? [];
    assert.ok(number ? records.some((f) => f.startsWith(`${number}-`)) : isThere(named), `${named} is not there: ${row}`);
  }
}

test("wiki-finished-plans: every-line-placed: every line of the originals has a place or a reason, and another reviewer compared them", () => {
  for (const { feature, from, plans } of PIECES) {
    const placed = new Map(originals(plans).map(({ old }) => [old, new Set()]));
    for (const [row, old, first, last, where] of read(`${folder(feature)}/moved.md`).matchAll(/^\| `([^`]+)` \| (\d+)(?:-(\d+))? \|[^|]*\| ([^|]+) \|$/gm)) {
      assert.ok(placed.has(old), `not an original: ${row}`);
      assert.match(where, /`docs\/(wiki|adr)\/|옮기지 않음: \S/, row);
      assert.doesNotMatch(where, /옮기지 않음: 낡음\.?$/, `"old" alone is no reason: ${row}`);
      assertNamedFiles(row, where);
      for (let n = Number(first); n <= Number(last ?? first); n++) placed.get(old).add(n);
    }
    for (const { old, lines } of originals(plans))
      assert.deepEqual(Array.from({ length: lines }, (_, i) => i + 1).filter((n) => !placed.get(old).has(n)), [], `${old}: lines with no place`);
    assert.match(read(`${folder(feature)}/progress.md`), new RegExp(`^- \\d{4}-\\d{2}-\\d{2} compare: ${from} .*\\bmissing 0\\b.*\\bopen gaps shown 0\\b`, "m"), `${feature}: no record of the comparison`);
  }
});

test("wiki-finished-plans: read-before-change: the code asks for the page that explains it", () => {
  for (const { asks } of PIECES) for (const { code, source, says } of asks) {
    const pages = requiredDocs(repo, code).map((d) => d.doc).filter((d) => d.startsWith("docs/wiki/") && cameFrom(d, source));
    assert.ok(pages.length, `${code}: no page to read first that came from ${source}`);
    for (const word of says) assert.ok(pages.some((p) => read(p).includes(word)), `${code}: no page explains ${word}`);
  }
});

test("wiki-finished-plans: links-follow: what is read now does not point at the removed plans", () => {
  const gone = PIECES.flatMap(({ plans }) => originals(plans).map(({ old }) => old));
  const root = readdirSync(repo).filter((f) => /^(README.*|CONTRIBUTING|AGENTS|SKILLS|PLAN)\.md$/.test(f));
  const code = filesIn("scripts").filter((f) => !f.startsWith("scripts/test/"));
  const isSource = (f, line) => f.startsWith("docs/wiki/") && line.startsWith("원본:");
  const names = (f) => read(f).split("\n").some((l) => gone.some((old) => l.includes(old)) && !isSource(f, l));
  const live = [...filesIn("docs"), ...filesIn(".claude/skills"), ...root].filter((f) => f.endsWith(".md"));
  assert.deepEqual([...live, ...code].filter(names), [], "these still name a removed plan");
  assert.deepEqual(read("TASKS.md").split("\n").filter((l) => l.startsWith("- [ ]") && gone.some((old) => l.includes(old))), [], "these tasks still name a removed plan");
  const record = read("docs/adr/0062-patches-and-deploys-read-as-the-tool-reads-them.md");
  assert.doesNotMatch(record, /기능의 `intent\.md`/);
  const [page] = /docs\/wiki\/architecture\/[a-z-]+\.md/.exec(record) ?? [];
  assert.ok(page && isThere(page) && cameFrom(page, "guard-missed-commands"), "0062 does not name the page on deploys and patches");
});
