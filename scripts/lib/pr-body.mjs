// The text of a pull request (writing-templates): where the project's template is, and what stops a text from being
// posted. scripts/land and autonomous work open pull requests with a text written from the template, kept in .pmaster/pr/.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { secretProblem } from "./cross-review.mjs";

export const TEMPLATE_MARK = "<!-- pmaster:template -->"; // first line of the pull request templates pmaster installs

const entries = (dir) => { try { return readdirSync(dir, { withFileTypes: true }); } catch { return []; } };

// The project's pull request template where GitHub looks for one (.github/, the root, docs/; any case; a folder of
// several counts), or null. ours: installed by pmaster, so its guidance comments and summary line are checked.
export function prTemplate(root) {
  for (const dir of [".github", ".", "docs"]) {
    for (const e of entries(path.join(root, dir))) {
      const file = path.posix.join(dir, e.name);
      if (e.isDirectory() && /^pull_request_template$/i.test(e.name)) return { file, ours: false, text: "" };
      if (e.isDirectory() || !/^pull_request_template(\.(md|txt))?$/i.test(e.name)) continue;
      const text = readFileSync(path.join(root, file), "utf8");
      return { file, ours: text.includes(TEMPLATE_MARK), text };
    }
  }
  return null;
}

export const prTextFile = (task) => `.pmaster/pr/${task}.md`;

// Why this text may not be posted, or null.
export function bodyProblem(text, template) {
  if (!text.trim()) return "is empty";
  if (template?.ours) {
    const plain = text.replace(/^(```|~~~)[\s\S]*?^\1/gm, "").replace(/`[^`\n]*`/g, "");
    if (plain.includes("<!--")) return "still has a guidance comment (<!-- … -->): fill it in, or delete the section when it does not apply";
    const label = /^> \*\*[^*]+\*\*/m.exec(template.text)?.[0];
    const line = label && plain.split("\n").find((l) => l.startsWith(label));
    if (label && !line?.slice(label.length).trim()) return `has no summary line (${label} …)`;
  }
  return secretProblem(text, {});
}

// The text in file (relative to root) for this template: { text } or { problem }.
export function readBody(root, file, template) {
  const abs = path.resolve(root, file);
  if (!/\.md$/i.test(abs) || !existsSync(abs)) return { problem: `cannot read ${file} (a .md file)` };
  const text = readFileSync(abs, "utf8");
  const problem = bodyProblem(text, template);
  return problem ? { problem: `${file} ${problem}` } : { text: text.trim() };
}

const SUMMARY = { ko: "검사 결과", zh: "检查结果" };
export const withDetails = (text, details, lang) => `${text}\n\n<details><summary>${SUMMARY[lang] ?? "Checks"}</summary>\n\n${details}\n\n</details>`;
