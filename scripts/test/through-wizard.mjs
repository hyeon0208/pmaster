// Goes through the setup screen of a new project (runWizard): picks holds the keys for a question before Enter.
// Returns the questions in the order they came and what the wizard made, or, where it shows something else than a
// question, that screen (stuck) for the test to fail with.
import { tempDir } from "./temp-dir.mjs";
import { terminal } from "./terminal-screen.mjs";

export async function throughWizard(lang, picks = {}) {
  const { runWizard } = await import("../lib/install/wizard.mjs");
  const { TEXT } = await import("../lib/install/screen/text.mjs");
  const { q, ui } = TEXT[lang];
  const t = terminal({ columns: 80, rows: 24 });
  const done = runWizard({ input: t.input, output: t.output, githubLogin: "octo", env: { HOME: tempDir("wizard-home-"), LANG: lang } });
  done.catch(() => {});
  await t.press();
  const order = [];
  while (!t.text().includes(ui.confirm)) {
    const key = Object.entries(q).find(([, x]) => t.text().includes(x.ask))?.[0];
    if (!key || order.length >= 40) return { order, stuck: t.text() };
    order.push(key);
    await t.press(...(key === "name" ? ["shop"] : picks[key] ?? []), "enter");
  }
  await t.press("enter");
  return { order, made: await done };
}
