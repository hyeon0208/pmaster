// A small bakery's design canvas for the design-canvas tests: screens that branch, join and lead back, three screens with
// a new draft from two tasks, two apps. The JSON is written the way .claude/skills/design-sync/SKILL.md says.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
export const FRAME = ".claude/skills/design-sync/canvas";
export const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'self' file: data: 'unsafe-inline'">`;
const applied = { date: "2026-12-01", task: "T-010" };

export const shop = () => ({
  name: "동네 빵집",
  note: "예시 화면",
  apps: [{ id: "web", name: "웹", width: 1280, height: 800 }, { id: "mobile", name: "모바일", width: 390, height: 844 }],
  screens: {
    home: { name: "첫 화면", about: "오늘 구운 빵을 봄", does: "빵을 골라 담습니다.", rules: ["품절된 빵도 보입니다."], applied },
    cart: {
      name: "장바구니", about: "담은 빵을 확인함", does: "수량을 확인하고 결제로 갑니다.", rules: ["비어 있으면 결제할 수 없습니다."], states: { filled: "담은 빵 있음", empty: "비어 있음" }, applied,
      draft: { task: "T-031", about: "쿠폰을 넣을 수 있음", does: "쿠폰을 넣고 결제로 갑니다.", rules: ["쿠폰은 하나만 씁니다."], states: { filled: "담은 빵 있음", used: "쿠폰 넣음" } },
    },
    coupon: { draft: { task: "T-031", name: "쿠폰 고르기", about: "가진 쿠폰을 봄", does: "쓸 쿠폰을 고릅니다." } },
    pay: { name: "결제", about: "카드로 결제함", does: "카드 번호를 넣습니다.", applied },
    done: { name: "주문 완료", about: "찾아갈 시간을 봄", does: "찾아갈 시간을 확인합니다.", applied },
    fail: { name: "결제 실패", about: "까닭을 봄", does: "다른 카드로 다시 합니다.", applied },
    orders: { name: "주문 목록", about: "지난 주문을 봄", does: "취소할 주문을 고릅니다.", applied },
    cancel: { name: "주문 취소", about: "취소할지 다시 물음", does: "취소를 확인합니다.", applied, draft: { task: "T-040", about: "취소 까닭을 고름" } },
    gone: { name: "취소됨", about: "환불 날짜를 봄", does: "환불 날짜를 확인합니다.", applied },
  },
  flows: [
    { id: "buy", name: "빵 사기", steps: [
      { from: "home", to: "cart", did: "장바구니 누름" },
      { from: "cart", to: "coupon", did: "쿠폰 넣기 누름", draft: "T-031" },
      { from: "coupon", to: "cart:used", did: "쿠폰 고름", draft: "T-031" },
      { from: "cart", to: "pay", did: "결제하기 누름" },
      { from: "pay", to: "done", did: "카드 승인" },
      { from: "pay", to: "fail", did: "카드 거절" },
      { from: "fail", to: "pay", did: "다시 시도 누름" },
    ] },
    { id: "cancel", name: "주문 취소하기", steps: [
      { from: "orders", to: "cancel", did: "취소 누름" },
      { from: "cancel", to: "gone", did: "네, 취소합니다 누름" },
      { from: "cancel", to: "orders", did: "아니요 누름" },
    ] },
  ],
});

// One screen and one step per line, so two tasks that change different screens do not touch the same line.
export function jsonText({ name, note, apps, screens, flows }) {
  const line = (value) => JSON.stringify(value);
  const rows = (list, pad) => list.map((row) => `\n${pad}${row}`).join(",");
  const parts = [
    `"name": ${line(name)}`,
    ...(note === undefined ? [] : [`"note": ${line(note)}`]),
    `"apps": [${rows(apps.map(line), "    ")}\n  ]`,
    `"screens": {${rows(Object.entries(screens).map(([id, screen]) => `${line(id)}: ${line(screen)}`), "    ")}\n  }`,
    `"flows": [${rows(flows.map(({ steps, ...flow }) => `${line(flow).slice(0, -1)},"steps":[${rows(steps.map(line), "      ")}\n    ]}`), "    ")}\n  ]`,
  ];
  return `{\n  ${parts.join(",\n  ")}\n}`.replaceAll("<", "\\u003c");
}

export const indexPage = (design, { lang = "ko", up = "..", json = jsonText(design) } = {}) => `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${CSP}
<title>디자인 캔버스</title>
<link rel="stylesheet" href="${up}/${FRAME}/canvas.css">
</head>
<body>
<script type="application/json" id="design-canvas">
${json}
</script>
<script src="${up}/${FRAME}/canvas.js"></script>
</body>
</html>
`;

const BUTTONS = {
  home: [["cart", "장바구니"]], cart: [["pay", "결제하기"]], "cart.draft": [["coupon", "쿠폰 넣기"], ["pay", "결제하기"]], "coupon.draft": [["cart:used", "쿠폰 쓰기"]],
  pay: [["done", "결제"], ["fail", "거절되는 카드"]], fail: [["pay", "다시 시도"]], orders: [["cancel", "취소"]], cancel: [["gone", "네, 취소합니다"], ["orders", "아니요"]], "cancel.draft": [["gone", "네, 취소합니다"], ["orders", "아니요"]],
};
const PARTS = {
  cart: '<p data-state="filled">소금빵 2개, 7,000원</p><p data-state="empty">담은 빵이 없습니다.</p>',
  "cart.draft": '<p data-state="filled">소금빵 2개, 7,000원</p><p data-state="used">쿠폰을 써서 6,000원</p>',
};

export const screenPage = (name, title, { up = "../..", more = "" } = {}) => `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${CSP}
<title>${title}</title>
<style>
body { margin: 0; font: 18px/1.5 -apple-system, sans-serif; color: #222; background: #fffaf2 }
header { padding: 16px 24px; background: #6b3f1d; color: #fff; font-weight: 700 }
main { max-width: 720px; margin: 0 auto; padding: 32px 24px }
button { min-height: 48px; padding: 0 20px; border: 0; border-radius: 8px; background: #6b3f1d; color: #fff; font: inherit; margin-right: 8px }
.phone { color: #6b3f1d }
@media (max-width: 600px) { button { width: 100%; margin: 0 0 8px } }
</style>
<script src="${up}/${FRAME}/screen.js"></script>
</head>
<body>
<header>동네 빵집</header>
<main><h1>${title}</h1>${PARTS[name] ?? "<p>예시 내용</p>"}<p class="phone" data-app="mobile">휴대폰에서만 보이는 글</p>
${(BUTTONS[name] ?? []).map(([to, label]) => `<button data-go="${to}">${label}</button>`).join("")}<label>메모 <input></label>${more}</main>
</body>
</html>
`;

// The files of a canvas in the design folder `at`, by path from the project root.
export function canvasFiles(design = shop(), { at = "design", lang } = {}) {
  const up = at.split("/").map(() => "..").join("/");
  const files = { [`${at}/index.html`]: indexPage(design, { lang, up }) };
  for (const [id, screen] of Object.entries(design.screens)) {
    const add = (name, title) => { files[`${at}/screens/${name}.html`] = screenPage(name, title, { up: `${up}/..` }); };
    if (screen.name) add(id, screen.name);
    if (screen.draft) add(`${id}.draft`, screen.draft.name ?? screen.name);
  }
  return files;
}

export const APPROVED = "- 2026-12-20 task: T-031\n- 2026-12-20 approved: intent and acceptance (3 items) by me\n- 2026-12-21 approval: design coupon\n";
export const TASKS = `# Tasks

## Planned

- [ ] T-040 [frontend] 취소 까닭 -> verify: x -> feature: reasons

## In Progress

- [ ] T-031 [frontend] 쿠폰 -> verify: x -> feature: coupon

## Completed

- [x] T-010 [frontend] 첫 화면들 -> verify: x -> feature: first
`;
export const projectFiles = {
  "workflow.config.json": JSON.stringify({ design: "ai", docsLanguage: "ko" }),
  "TASKS.md": TASKS,
  "product/features/coupon/progress.md": APPROVED,
};

// Gives the design approvals in the coupon feature's record the key of the drafts that are there now, as a person who approves
// them does (design-gate). Without drafts, or with a wrong canvas, there is no key and the record stays as it is.
export function signed(dir) {
  const file = path.join(dir, "product/features/coupon/progress.md");
  const { stdout } = spawnSync(process.execPath, [path.join(repo, "scripts/lib/design-canvas.mjs"), "key", "T-031"], { cwd: dir, encoding: "utf8" });
  const key = /\(design:[0-9a-f]{12}\)/.exec(stdout)?.[0];
  if (key) writeFileSync(file, readFileSync(file, "utf8").replace(/approval: design coupon(?![\w-])/g, `$& ${key}`));
  return dir;
}

// A folder with the canvas frame of this repository and these files.
export function shopFolder(files = canvasFiles()) {
  const dir = tempDir("canvas-");
  if (existsSync(path.join(repo, FRAME))) cpSync(path.join(repo, FRAME), path.join(dir, FRAME), { recursive: true });
  for (const [file, text] of Object.entries({ ...projectFiles, ...files })) {
    if (text === null) continue;
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    writeFileSync(path.join(dir, file), text);
  }
  return dir;
}
