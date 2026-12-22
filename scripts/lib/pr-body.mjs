// The text of a pull request (writing-templates): where the project's template is, and what stops a text from being
// posted. scripts/land and autonomous work open pull requests with a text written from the template, kept in .pmaster/pr/.
import { lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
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
      let text = "";
      try { text = readFileSync(path.join(root, file), "utf8"); } catch { /* a link to a folder: the project's own */ }
      return { file, ours: text.includes(TEMPLATE_MARK), text };
    }
  }
  return null;
}

const PR_TEXTS = ".pmaster/pr";
export const prTextFile = (task) => `${PR_TEXTS}/${task}.md`;

// Why this text may not be posted, or null. Guidance left over: a comment of the template that is still in the text as it
// was, so a comment the text shows itself (in a code example) is no problem.
export function bodyProblem(text, template) {
  if (!text.trim()) return "is empty";
  if (template?.ours) {
    const guidance = (template.text.match(/<!--[\s\S]*?-->/g) ?? []).filter((c) => c !== TEMPLATE_MARK);
    const left = guidance.find((c) => text.includes(c));
    if (left) return `still has a guidance comment (${left}): fill it in, or delete the section when it does not apply`;
    const label = /^> \*\*[^*]+\*\*/m.exec(template.text)?.[0];
    const line = label && text.split("\n").find((l) => l.startsWith(label));
    if (label && !line?.slice(label.length).trim()) return `has no summary line (${label} …)`;
  }
  return secretProblem(text, {});
}

// The text in file (relative to root) for this template: { text } or { problem }. Only a plain .md file in .pmaster/pr/:
// a link there could post any other file, and a simple password is not something gitleaks finds.
export function readBody(root, file, template) {
  let text;
  try {
    const abs = path.resolve(root, file);
    if (!/\.md$/i.test(abs) || !lstatSync(abs).isFile() || path.dirname(realpathSync(abs)) !== realpathSync(path.join(root, PR_TEXTS))) throw new Error();
    text = readFileSync(abs, "utf8").replace(TEMPLATE_MARK, "");
  } catch {
    return { problem: `cannot read ${file} (a plain .md file in ${PR_TEXTS}/)` };
  }
  const problem = bodyProblem(text, template);
  return problem ? { problem: `${file} ${problem}` } : { text: text.trim() };
}

const SUMMARY = { ko: "검사 결과", zh: "检查结果" };
export const withDetails = (text, details, lang) => `${text}\n\n<details><summary>${SUMMARY[lang] ?? "Checks"}</summary>\n\n${details}\n\n</details>`;
