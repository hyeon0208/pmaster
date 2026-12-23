#!/usr/bin/env node
// 설정 화면 시험판: 화면만 보여 주고 파일은 하나도 만들지 않는다.
import { Prompt, isCancel } from "@clack/core";
import width from "fast-string-width";
import { wrapAnsi } from "fast-wrap-ansi";

const w = (s) => (typeof width === "function" ? width : width.default)(s);
const c = (n) => (s) => "\x1b[" + n + "m" + s + "\x1b[0m";
const cyan = c(36), green = c(32), dim = c(2), bold = c(1), yellow = c(33), red = c(31);
const pad = (s, n) => s + " ".repeat(Math.max(0, n - w(s)));
const BACK = Symbol("back");

const PROS = {
  domainLayered: ["기능도 역할도 바로 보입니다", "작은 서비스에는 폴더가 많습니다"],
  hexagonal: ["DB나 결제사를 바꿔도 핵심은 그대로입니다", "배우기 어렵고 파일이 많아집니다"],
  layered: ["가장 널리 알려져 배우기 쉽습니다", "기능 하나를 고칠 때 여러 폴더를 엽니다"],
};
const SERVER_TREES = {
  domainLayered: ["order/            주문", "  api/              요청 받기", "  application/      주문 처리", "  domain/           주문 규칙", "  infrastructure/   저장", "payment/          결제", "  ..."],
  hexagonal: ["order/            주문", "  domain/           주문 규칙", "  application/      할 일과 연결 약속", "    PlaceOrder", "    port/OrderStore", "  adapter/          바깥 연결", "    in/web/  out/db/"],
  layered: ["controller/       요청 받기", "  OrderController", "  PaymentController", "service/          처리", "  OrderService", "  PaymentService", "repository/       저장", "  OrderRepository"],
};
const FULLSTACK_TREES = {
  domainLayered: ["app/              화면 주소", "features/", "  order/            주문", "    ui/               화면", "    application/      주문 처리", "    domain/           주문 규칙", "    infrastructure/   저장", "  payment/          결제"],
  hexagonal: ["app/              화면 주소", "features/", "  order/            주문", "    ui/               화면", "    domain/           주문 규칙", "    application/      할 일과 연결 약속", "    adapter/          DB, 결제사 연결", "  payment/          결제"],
  layered: ["app/              화면 주소", "components/       화면 조각", "  OrderList", "services/         처리", "  orderService", "  paymentService", "repositories/     저장", "  orderRepository"],
};
const REC = { small: "layered", medium: "domainLayered", large: "hexagonal" };
const hasServer = (a) => a.shape !== "frontend";
const info = (...lines) => ({ lines });

const STEPS = [
  { key: "lang", title: "문서 언어", ask: "문서를 어떤 언어로 쓸까요?", options: () => [
    { value: "ko", label: "한국어", ...info("기획서, 용어집, 작업 목록을 한국어로 씁니다.", "", "코드 이름은 언제나 영어입니다.") },
    { value: "en", label: "English", ...info("기획서, 용어집, 작업 목록을 영어로 씁니다.", "", dim("시험판 화면은 한국어만 나옵니다.")) },
    { value: "zh", label: "中文", ...info("기획서, 용어집, 작업 목록을 중국어로 씁니다.", "", dim("시험판 화면은 한국어만 나옵니다.")) }] },
  { key: "name", title: "서비스 이름", ask: "서비스 이름을 적어 주세요", text: true, hint: "영어 소문자, 숫자, - 를 쓸 수 있습니다. 예: my-shop",
    check: (v) => (/^[a-z][a-z0-9-]{0,38}[a-z0-9]$/.test(v ?? "") ? undefined : "영어 소문자로 시작하고 소문자, 숫자, - 만 써 주세요") },
  { key: "size", title: "규모", ask: "어느 정도 크기의 서비스인가요?", options: () => [
    { value: "small", label: "작음", ...info("혼자 만들거나 기능이 5개 이하", "", "예: 할 일 목록, 소개 사이트") },
    { value: "medium", label: "중간", ...info("몇 명이 함께 만들고 기능이 계속 늘어남", "", "예: 쇼핑몰, 예약 서비스") },
    { value: "large", label: "큼", ...info("여러 팀이 나눠 맡고 규칙이 복잡함", "", "예: 주문, 결제, 배송 팀이 따로 있음") }], start: () => "medium" },
  { key: "shape", title: "구성", ask: "화면과 서버를 어떻게 구성할까요?", start: (a) => (a.size === "small" ? "fullstack" : "split"), options: () => [
    { value: "fullstack", label: "풀스택 (하나로)", ...info("화면과 서버를 한 프로젝트에 둡니다.", "Next.js로 만들고 스택은 따로 묻지 않습니다.", "", green("장점 ") + "만들고 배포하기 간단합니다", yellow("단점 ") + "커지면 화면과 서버를 따로 키우기 어렵습니다") },
    { value: "split", label: "화면과 서버 분리", ...info("화면 프로젝트와 서버 프로젝트를 따로 둡니다.", "다음에 스택을 하나씩 고릅니다.", "", green("장점 ") + "따로 배포하고 앱도 같은 서버를 쓸 수 있습니다", yellow("단점 ") + "관리할 것이 두 배입니다") },
    { value: "backend", label: "서버만", ...info("화면 없이 서버만 만듭니다.") },
    { value: "frontend", label: "화면만", ...info("서버 없이 화면만 만듭니다.") }] },
  { key: "backend", title: "서버", ask: "서버는 무엇으로 만들까요?", when: (a) => ["split", "backend"].includes(a.shape), options: () => [
    { value: "spring-boot", label: "Kotlin + Spring Boot", ...info("데이터베이스는 PostgreSQL을 씁니다.") },
    { value: "nestjs", label: "NestJS", disabled: "준비 중" }] },
  { key: "frontend", title: "화면", ask: "화면은 무엇으로 만들까요?", when: (a) => ["split", "frontend"].includes(a.shape), options: () => [
    { value: "react-vite", label: "React + Vite", ...info("로그인 뒤에 쓰는 서비스에 잘 맞습니다.") },
    { value: "nextjs", label: "Next.js", tag: "실험 중", ...info("검색에 잘 나와야 하는 서비스에 맞습니다.", "", yellow("아직 실험 단계입니다.")) }] },
  { key: "structure", title: "폴더 구조", ask: "코드 폴더를 어떻게 나눌까요?", when: hasServer, start: (a) => REC[a.size],
    options: (a) => [["domainLayered", "기능별 + 역할별"], ["hexagonal", "핵심과 연결 분리"], ["layered", "역할별 (레이어드)"]]
      .map(([value, label]) => ({ value, label, tag: REC[a.size] === value ? "추천" : "", lines: [...(a.shape === "fullstack" ? FULLSTACK_TREES : SERVER_TREES)[value], "", green("장점 ") + PROS[value][0], yellow("단점 ") + PROS[value][1]] })) },
  { key: "infra", title: "서버 환경", ask: "서버 환경을 코드로 관리할까요?", options: () => [
    { value: "terraform", label: "Terraform 사용", ...info("서버와 데이터베이스 설정을 파일로 남깁니다.") },
    { value: "none", label: "나중에", ...info("지금은 만들지 않습니다.") }] },
  { key: "git", title: "작업 방식", ask: "끝난 작업을 어떻게 합칠까요?", options: () => [
    { value: "fast", label: "빠르게", tag: "혼자", ...info("작업 브랜치에서 main으로 바로 합칩니다.", "PR은 만들지 않습니다.") },
    { value: "team", label: "팀으로", tag: "여럿", ...info("PR로 확인한 뒤 dev에 합칩니다.") },
    { value: "custom", label: "직접 정하기", ...info("PR, 커밋, 자동 머지를 하나씩 고릅니다.", "", dim("시험판에서는 자세한 질문을 건너뜁니다.")) }] },
];
const shown = (a) => STEPS.filter((s) => !s.when || s.when(a));
const labelOf = (s, a) => (s.text ? a[s.key] : s.options(a).find((o) => o.value === a[s.key])?.label);

function box(title, lines, n) {
  const inner = n - 4;
  return [dim("╭─ ") + title + dim(" " + "─".repeat(Math.max(0, n - 5 - w(title))) + "╮"),
    ...lines.flatMap((l) => (l ? wrapAnsi(l, inner, { hard: true, trim: false }).split("\n") : [""])).map((l) => dim("│ ") + pad(l, inner) + dim(" │")), dim("╰" + "─".repeat(n - 2) + "╯")];
}
function head(a, step) {
  const all = shown(a), at = step ? all.indexOf(step) : all.length, cols = Math.min(process.stdout.columns || 80, 92);
  const past = step ? all.slice(0, at) : [];
  const small = (process.stdout.rows || 24) < 34; // 낮은 창에서는 고른 답을 한 줄로 줄인다
  const count = step ? at + 1 + " / " + all.length : "마지막 확인";
  const left = bold(cyan("◆ pmaster")) + "  새 프로젝트";
  const bar = Math.round(((cols - 2) * at) / all.length);
  return [" " + pad(left, cols - 2 - w(count)) + dim(count), " " + cyan("━".repeat(bar)) + dim("─".repeat(cols - 2 - bar)), "",
    ...(small && past.length ? [" " + green("✔ ") + dim(wrapAnsi((past.length > 3 ? "… " : "") + past.slice(-3).map((s) => labelOf(s, a)).join(" · "), cols - 6, { hard: true }).split("\n").join("\n   "))] : past.map((s) => " " + green("✔ ") + dim(pad(s.title, 12)) + labelOf(s, a))), ...(past.length ? [""] : [])];
}
function columns(left, right, n) {
  return Array.from({ length: Math.max(left.length, right.length) }, (_, i) => pad(left[i] ?? "", n) + (right[i] ?? ""));
}
const clear = () => process.stdout.write("\x1b[2J\x1b[3J\x1b[H");

async function pick(a, step, { ask, options, start, preview }) {
  clear();
  let i = Math.max(0, options.findIndex((o) => o.value === start));
  const move = (d) => { do i = (i + d + options.length) % options.length; while (options[i].disabled); };
  const p = new Prompt({ render() {
    const cols = Math.min(process.stdout.columns || 80, 92);
    const left = options.map((o, k) => {
      const tag = o.disabled ? dim(" " + o.disabled) : o.tag ? " " + yellow(o.tag) : "";
      return k === i ? cyan(" ● ") + bold(o.label) + tag : dim(" ○ ") + (o.disabled ? dim(o.label) : o.label) + tag;
    });
    const wide = cols >= 72, side = cols >= 90 ? 39 : 33, lines = options[i].lines ?? [];
    const body = !lines.length ? left : wide ? columns(left, box(preview, lines, cols - side - 1), side) : [...left, "", ...box(preview, lines, cols - 1)];
    return [...head(a, step), " " + bold(ask), "", ...body, "", " " + dim("↑↓ 이동   Enter 선택   ← 뒤로   Esc 그만두기")].join("\n");
  } }, false);
  p.on("key", (_, k) => {
    if (k.name === "up" || k.name === "k") move(-1);
    else if (k.name === "down" || k.name === "j") move(1);
    else if (k.name === "left" || k.name === "backspace") { p.value = BACK; p.state = "submit"; return; }
    p.value = options[i].value;
  });
  p.value = options[i].value;
  return p.prompt();
}

async function type(a, step) {
  clear();
  let before = a[step.key] ?? "";
  const p = new Prompt({ initialUserInput: before, validate: step.check, render() {
    const v = this.userInput;
    const line = v.slice(0, this._cursor) + "\x1b[7m" + (v[this._cursor] ?? " ") + "\x1b[0m" + v.slice(this._cursor + 1);
    return [...head(a, step), " " + bold(step.ask), "", " " + cyan("› ") + line, "",
      " " + (this.state === "error" ? red("! " + this.error) : dim(step.hint)), "", " " + dim("Enter 다음   빈칸에서 ← 뒤로   Esc 그만두기")].join("\n");
  } });
  p.on("userInput", (v) => { p.value = v; });
  p.value = before;
  p.on("key", (_, k) => {
    if ((k.name === "left" || k.name === "backspace") && before === "") { p.value = BACK; p.state = "submit"; }
    before = p.userInput;
  });
  return p.prompt();
}

const ask = (a, s) => (s.text ? type(a, s) : pick(a, s, { ask: s.ask, options: s.options(a), start: a[s.key] ?? s.start?.(a), preview: s.key === "structure" ? "이렇게 나뉩니다" : "설명" }));
const stop = () => { clear(); console.log("그만뒀습니다. 만들어진 것은 없습니다.\n"); process.exit(0); };

if (!process.stdin.isTTY) { console.error("터미널에서 직접 실행해 주세요."); process.exit(1); }
const a = {};
let n = 0;
let fixing = false; // 마지막 확인에서 고치는 중이면, 답이 빈 질문만 묻고 확인 화면으로 돌아간다
const nextOf = () => { const m = shown(a).findIndex((x) => a[x.key] === undefined); return m < 0 ? shown(a).length : m; };
for (;;) {
  const steps = shown(a);
  if (n < steps.length) {
    const v = await ask(a, steps[n]);
    if (isCancel(v)) stop();
    if (v === BACK) { n = Math.max(0, n - 1); continue; }
    // 규모를 바꾸면 폴더 구조 추천도 새로 고른다.
    if (steps[n].key === "size" && a.size !== v) delete a.structure;
    a[steps[n].key] = v;
    n = fixing ? nextOf() : n + 1;
    continue;
  }
  for (const k of Object.keys(a)) if (!steps.some((s) => s.key === k)) delete a[k];
  const go = await pick(a, null, { ask: "이대로 만들까요? 고칠 것이 있으면 그 줄에서 Enter를 누르세요.", options: [{ value: "make", label: "이대로 만들기" }, ...steps.map((s) => ({ value: s.key, label: pad(s.title, 14) + labelOf(s, a) }))] });
  if (isCancel(go)) stop();
  fixing = go !== BACK;
  if (go === BACK) { n = steps.length - 1; continue; }
  if (go === "make") break;
  const s = steps.find((x) => x.key === go);
  const v = await ask(a, s);
  if (isCancel(v)) stop();
  if (v !== BACK) {
    if (go === "size" && a.size !== v) delete a.structure;
    a[go] = v;
    n = nextOf();
  }
}
clear();
console.log(head(a, null).slice(0, 2).join("\n") + "\n\n " + green("✔ 끝까지 골랐습니다.") + "\n   시험판이라 실제로 만든 것은 없습니다.\n");
