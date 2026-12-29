// Every text of the pmx-init wizard, in the three document languages. Questions and options are keyed as in
// ../answers.mjs; the wizard's own questions (size, shape, projectsDir, out) are here only.
import { TEXT as LEVEL_TEXT } from "../../auto/text.mjs";

const TREES = {
  "feature-layered": (t) => ["order/            " + t.order, "  api/              " + t.request, "  application/      " + t.handle, "  domain/           " + t.rules, "  infrastructure/   " + t.store, "payment/          " + t.payment, "  ..."],
  hexagonal: (t) => ["order/            " + t.order, "  domain/           " + t.rules, "  application/      " + t.jobs, "    OrderWriteService", "    port/OrderStore", "  adapter/          " + t.outside, "    in/web/  out/db/"],
  layered: (t) => ["controller/       " + t.request, "  OrderController", "  PaymentController", "service/          " + t.handle, "repository/       " + t.store, "domain/           " + t.rules, "dto/              " + t.dto],
  "react-vite": (t) => ["app/              " + t.start, "pages/            " + t.pages, "features/order/   " + t.order, "integrations/     " + t.outside, "shared/           " + t.common],
  nextjs: (t) => ["app/                " + t.waysIn, "components/orders/  " + t.screens, "server/orders/      " + t.server, "  actions, service, repository", "schemas/            " + t.input, "lib/                " + t.tools],
};
// The top folders each setup makes. No question asks for them (docs/adr/0045).
const FOLDERS = { split: ["web", "backend", "design"], backend: ["backend"], frontend: ["web", "design"] };
const folders = (setup, words) => ({ tree: FOLDERS[setup].map((f) => `${f}/`.padEnd(10) + words[f]) });
const tree = (name, words, good, bad) => ({ tree: TREES[name](words), good, bad });

const KO = { web: "화면", backend: "서버", design: "디자인 캔버스", order: "주문", payment: "결제", request: "요청 받기", handle: "처리", rules: "규칙", store: "저장", dto: "주고받는 값", jobs: "할 일과 연결 약속", outside: "바깥 연결",
  start: "시작, 주소 연결", pages: "주소마다 화면 하나", common: "함께 쓰는 것", waysIn: "들어오는 곳 (주소)", screens: "화면", server: "서버 코드", input: "입력 규칙과 타입", tools: "작은 도구" };
const EN = { web: "screens", backend: "server", design: "design canvas", order: "orders", payment: "payments", request: "takes requests", handle: "does the work", rules: "rules", store: "saves", dto: "data in and out", jobs: "jobs and ports", outside: "outside links",
  start: "startup, routing", pages: "one per address", common: "used everywhere", waysIn: "ways in (addresses)", screens: "screens", server: "server code", input: "input rules, types", tools: "small tools" };
const ZH = { web: "页面", backend: "服务器", design: "设计画布", order: "订单", payment: "支付", request: "接收请求", handle: "处理", rules: "规则", store: "保存", dto: "收发的数据", jobs: "任务与接口", outside: "外部连接",
  start: "启动与路由", pages: "每个地址一个页面", common: "公用部分", waysIn: "入口（地址）", screens: "页面", server: "服务器代码", input: "输入规则和类型", tools: "小工具" };

export const TEXT = {
  ko: {
    ui: {
      project: "새 프로젝트", last: "마지막 확인", soon: "준비 중", best: "추천", good: "장점", bad: "단점", about: "설명", looks: "이렇게 나뉩니다",
      move: "↑↓ 이동   Enter 선택   ← 뒤로   Esc 그만두기", type: "Enter 다음   빈칸에서 ← 뒤로   Esc 그만두기", notYet: "아직 준비 중이라 고를 수 없습니다.",
      confirm: "이대로 만들까요? 고칠 것은 그 줄에서 Enter를 누르세요.", create: "이대로 만들기", more: (n) => n + "개 더",
      fixed: (d) => "디자인: " + (d === "ai" ? "AI 디자인 캔버스" : "없음") + "   데이터베이스: PostgreSQL", fixedNoDb: (d) => "디자인: " + (d === "ai" ? "AI 디자인 캔버스" : "없음"),
      stopped: "그만뒀습니다. 만들어진 것은 없습니다.", yes: "예", no: "아니요",
    },
    after: {
      made: (n, out) => "만들었습니다: " + out + " (파일 " + n + "개, 첫 커밋 포함)",
      github: "GitHub에 올리려면 터미널에서 직접 실행하세요. 저장소 만들기, 첫 push, 보호 규칙까지 합니다:",
      crossLater: "나중에 켜기", next: "다음에 할 일", git: "AI가 어디까지 할지는 터미널에서 scripts/pmx-config ai 로 언제든 바꿀 수 있습니다.",
      cross: { title: "다른 AI 검토", ask: "기획과 코드를 다른 AI에게도 검토받을까요?", options: { false: { label: "나중에", lines: ["지금은 켜지 않습니다."] }, true: { label: "지금 설정하기", lines: ["검토할 AI를 고릅니다.", "켜면 기획과 코드 변경이 그 AI 회사로 전송됩니다."] } } },
    },
    q: {
      docsLanguage: { title: "문서 언어", ask: "어떤 언어를 쓸까요?", all: ["화면, 기획서, 용어집, 작업 목록에 씁니다.", "코드 이름은 언제나 영어입니다."] },
      name: { title: "서비스 이름", ask: "서비스 이름을 적어 주세요", hint: "영어 소문자, 숫자, - 를 쓸 수 있습니다. 예: my-shop", error: "영어 소문자로 시작하고 소문자, 숫자, - 만 써 주세요 (40자까지)" },
      size: { title: "규모", ask: "어느 정도 크기의 서비스인가요?", options: {
        small: { label: "작음", lines: ["혼자 만들거나 기능이 5개 이하", "", "예: 할 일 목록, 소개 사이트"] },
        medium: { label: "중간", lines: ["몇 명이 함께 만들고 기능이 계속 늘어남", "", "예: 쇼핑몰, 예약 서비스"] },
        large: { label: "큼", lines: ["여러 팀이 나눠 맡고 규칙이 복잡함", "", "예: 주문, 결제, 배송 팀이 따로 있음"] } } },
      shape: { title: "구성", ask: "화면과 서버를 어떻게 구성할까요?", options: {
        fullstack: { label: "풀스택 (하나로)", lines: ["화면과 서버를 한 프로젝트에 둡니다."], good: "만들고 배포하기 간단합니다", bad: "커지면 따로 키우기 어렵습니다" },
        split: { label: "화면과 서버 분리", ...folders("split", KO), lines: ["화면과 서버를 따로 둡니다.", "다음에 스택을 하나씩 고릅니다."], good: "따로 배포하고 앱도 같은 서버를 씁니다", bad: "관리할 것이 두 배입니다" },
        backend: { label: "서버만", ...folders("backend", KO), lines: ["화면 없이 서버만 만듭니다."] },
        frontend: { label: "화면만", ...folders("frontend", KO), lines: ["서버 없이 화면만 만듭니다."] } } },
      backend: { title: "서버", ask: "서버는 무엇으로 만들까요?", options: {
        "spring-boot": { label: "Kotlin + Spring Boot", lines: ["데이터베이스는 PostgreSQL을 씁니다."] },
        nestjs: { label: "NestJS", lines: ["TypeScript로 만드는 서버입니다."] } } },
      frontend: { title: "화면", ask: "화면은 무엇으로 만들까요?", options: {
        "react-vite": { label: "React + Vite", ...tree("react-vite", KO), lines: ["로그인 뒤에 쓰는 서비스에 잘 맞습니다."] },
        nextjs: { label: "Next.js", tag: "실험 중", ...tree("nextjs", KO), lines: ["검색에 잘 나와야 하는 서비스에 맞습니다.", "아직 실험 단계이고 v1 범위 밖입니다."] } },
        all: ["AI 디자인 캔버스가 함께 켜집니다. 빼려면 답 파일(--answers)에 \"design\": \"none\"을 적습니다."] },
      structure: { title: "폴더 구조", ask: "서버 코드 폴더를 어떻게 나눌까요?", options: {
        "feature-layered": { label: "기능별 + 역할별", ...tree("feature-layered", KO, "기능도 역할도 바로 보입니다", "작은 서비스에는 폴더가 많습니다") },
        hexagonal: { label: "핵심과 연결 분리", ...tree("hexagonal", KO, "DB나 결제사를 바꿔도 핵심은 그대로", "배우기 어렵고 파일이 많아집니다") },
        layered: { label: "역할별 (레이어드)", ...tree("layered", KO, "가장 널리 알려져 배우기 쉽습니다", "기능 하나에 여러 폴더를 엽니다") } } },
      kotlinPackage: { title: "패키지 이름", ask: "Kotlin 패키지 이름을 적어 주세요", hint: "회사 주소를 거꾸로 적습니다. 예: com.mycompany.shop", error: "영어 소문자를 점으로 이어 주세요. 예: com.mycompany.shop" },
      infra: { title: "서버 환경", ask: "서버 환경을 코드로 관리할까요?", options: {
        terraform: { label: "Terraform 사용", lines: ["서버와 데이터베이스 설정을 파일로 남깁니다."] },
        none: { label: "쓰지 않음", lines: ["서버 환경 파일을 만들지 않습니다."] } } },
      aiLevel: { title: "AI가 할 일", ask: "AI가 어디까지 해도 될까요?", options: { ...LEVEL_TEXT.ko.config.levels, own: { label: "직접 정하기", lines: ["합치는 방식, PR, 커밋, push를 하나씩 고릅니다."] } } },
      gitMode: { title: "작업 방식", ask: "끝난 작업을 어떻게 합칠까요?", options: {
        fast: { label: "빠르게 (혼자)", lines: ["작업 브랜치에서 main으로 바로 합칩니다.", "PR은 없고, 커밋은 AI가 명령만 보여 줍니다."] },
        team: { label: "팀으로 (여럿)", lines: ["PR로 확인한 뒤 dev에 합칩니다.", "커밋과 push는 AI가 명령만 보여 줍니다."] },
        custom: { label: "직접 정하기", lines: ["합칠 곳, PR, 커밋, push를 하나씩 고릅니다."] } } },
      mergeInto: { title: "합칠 곳", ask: "끝난 작업을 어느 브랜치에 합칠까요?", options: {
        main: { label: "main", lines: ["main 하나로 단순하게 갑니다."] }, dev: { label: "dev", lines: ["dev에 모았다가 출시할 때 main으로 옮깁니다."] } } },
      needPR: { title: "PR 쓰기", ask: "사람이 확인하는 PR을 꼭 거칠까요?", options: { true: { lines: ["PR로만 합칠 수 있습니다."] }, false: { lines: ["PR 없이 합칠 수 있습니다."] } } },
      autoCommit: { title: "AI 커밋", ask: "AI가 직접 커밋해도 될까요?", options: { true: { lines: ["검사를 통과하면 AI가 커밋합니다."] }, false: { lines: ["AI는 커밋 명령만 보여 줍니다."] } } },
      autoPush: { title: "AI push", ask: "AI가 직접 올리고 PR을 열어도 될까요?", options: { true: { lines: ["AI가 작업 브랜치를 올리고 PR을 엽니다.", "main에 합치는 것은 사람이 합니다."] }, false: { lines: ["AI는 명령만 보여 줍니다."] } } },
      autoApply: { title: "실수 막기", ask: "되풀이된 실수를 막는 검사를 바로 넣을까요?", options: { true: { lines: ["같은 실수가 되풀이되면 AI가 검사를 만들어 바로 넣습니다.", "보호된 파일은 사람이 적용합니다."] }, false: { lines: ["AI는 검사를 제안만 합니다."] } } },
      githubOwner: { title: "GitHub 이름", ask: "GitHub 사용자나 조직 이름을 적어 주세요", hint: "중요한 파일이 바뀔 때 확인할 사람으로 적습니다.", error: "영어, 숫자, - 만 쓸 수 있습니다" },
      projectsDir: { title: "기본 폴더", ask: "새 프로젝트를 모아 둘 폴더를 적어 주세요", hint: "처음 한 번만 묻고 기억합니다.", error: "쓸 수 있는 폴더 경로를 적어 주세요" },
      out: { title: "만들 폴더", ask: "이 프로젝트를 만들 폴더를 적어 주세요", hint: "없는 폴더나 빈 폴더여야 합니다.", error: "쓸 수 없는 곳입니다. pmaster 바깥의 새 폴더나 빈 폴더를 적어 주세요" },
    },
  },
  en: {
    ui: {
      project: "New project", last: "Last check", soon: "coming soon", best: "best fit", good: "Good", bad: "Bad", about: "About", looks: "How it looks",
      move: "↑↓ move   Enter pick   ← back   Esc quit", type: "Enter next   ← back when empty   Esc quit", notYet: "Not available yet, so it cannot be picked.",
      confirm: "Create it like this? Press Enter on a line to change it.", create: "Create the project", more: (n) => n + " more",
      fixed: (d) => "Design: " + (d === "ai" ? "AI design canvas" : "none") + "   Database: PostgreSQL", fixedNoDb: (d) => "Design: " + (d === "ai" ? "AI design canvas" : "none"),
      stopped: "Stopped. Nothing was created.", yes: "Yes", no: "No",
    },
    after: {
      made: (n, out) => "Created: " + out + " (" + n + " files, with the first commit)",
      github: "To put it on GitHub, run this yourself in a terminal. It makes the repository, uploads the project and sets the protection rule:",
      crossLater: "Turn it on later", next: "Next", git: "Change how far the AI may go at any time, in a terminal: scripts/pmx-config ai",
      cross: { title: "Cross review", ask: "Should other AI models review plans and code too?", options: { false: { label: "Later", lines: ["It stays off for now."] }, true: { label: "Set it up now", lines: ["You pick the AI models.", "Plans and code changes are then sent to those companies."] } } },
    },
    q: {
      docsLanguage: { title: "Language", ask: "Which language should we use?", all: ["For these screens, plans, the glossary and the task list.", "Names in code are always English."] },
      name: { title: "Service name", ask: "What is the service called?", hint: "Lowercase letters, digits and -. Example: my-shop", error: "Start with a lowercase letter; use lowercase letters, digits and - (up to 40)" },
      size: { title: "Size", ask: "How big is the service?", options: {
        small: { label: "Small", lines: ["One person, or up to 5 features", "", "Example: a to-do list, a landing site"] },
        medium: { label: "Medium", lines: ["A few people, and features keep coming", "", "Example: a shop, a booking service"] },
        large: { label: "Large", lines: ["Several teams and complex rules", "", "Example: separate order, payment and delivery teams"] } } },
      shape: { title: "Setup", ask: "How should the screens and the server be set up?", options: {
        fullstack: { label: "Full stack (one)", lines: ["Screens and server in one project."], good: "simple to build and deploy", bad: "hard to grow each part on its own" },
        split: { label: "Separate parts", ...folders("split", EN), lines: ["Screens and server are kept apart.", "You pick each stack next."], good: "deploy apart; an app can share the server", bad: "twice as much to look after" },
        backend: { label: "Server only", ...folders("backend", EN), lines: ["Only a server, no screens."] },
        frontend: { label: "Screens only", ...folders("frontend", EN), lines: ["Only screens, no server."] } } },
      backend: { title: "Server", ask: "What should the server be built with?", options: {
        "spring-boot": { label: "Kotlin + Spring Boot", lines: ["The database is PostgreSQL."] },
        nestjs: { label: "NestJS", lines: ["A server written in TypeScript."] } } },
      frontend: { title: "Screens", ask: "What should the screens be built with?", options: {
        "react-vite": { label: "React + Vite", ...tree("react-vite", EN), lines: ["Good for services people use after signing in."] },
        nextjs: { label: "Next.js", tag: "experimental", ...tree("nextjs", EN), lines: ["Good for services people find by search.", "Still experimental and outside the v1 scope."] } },
        all: ["The AI design canvas comes with it. To leave it out, set \"design\": \"none\" in an answers file (--answers)."] },
      structure: { title: "Folders", ask: "How should the server code be split into folders?", options: {
        "feature-layered": { label: "Feature + role", ...tree("feature-layered", EN, "feature and role are easy to see", "many folders for a small service") },
        hexagonal: { label: "Core and links", ...tree("hexagonal", EN, "swap the database, keep the core", "harder to learn, more files") },
        layered: { label: "By role (layered)", ...tree("layered", EN, "best known, easy to learn", "one feature opens many folders") } } },
      kotlinPackage: { title: "Package", ask: "What is the Kotlin package name?", hint: "Your web address backwards. Example: com.mycompany.shop", error: "Join lowercase words with dots. Example: com.mycompany.shop" },
      infra: { title: "Infrastructure", ask: "Keep the server environment as code?", options: {
        terraform: { label: "Use Terraform", lines: ["Server and database settings are kept in files."] },
        none: { label: "No", lines: ["No environment files are made."] } } },
      aiLevel: { title: "The AI may", ask: "How far may the AI go?", options: { ...LEVEL_TEXT.en.config.levels, own: { label: "Choose myself", lines: ["Pick the way of merging, pull requests, commits and pushes one by one."] } } },
      gitMode: { title: "Way of working", ask: "How should finished work be merged?", options: {
        fast: { label: "Fast (solo)", lines: ["From the work branch straight into main.", "No pull request; the AI only shows the commit commands."] },
        team: { label: "Team", lines: ["Into dev, after a check in a pull request.", "The AI only shows the commit and push commands."] },
        custom: { label: "Choose myself", lines: ["Pick the branch, pull requests, commits and pushes one by one."] } } },
      mergeInto: { title: "Merge into", ask: "Which branch should finished work go to?", options: {
        main: { label: "main", lines: ["Simple: one main branch."] }, dev: { label: "dev", lines: ["Collect in dev, move to main at a release."] } } },
      needPR: { title: "Pull requests", ask: "Must a person check a pull request first?", options: { true: { lines: ["Work is merged only through a pull request."] }, false: { lines: ["Work can be merged without one."] } } },
      autoCommit: { title: "AI commits", ask: "May the AI commit by itself?", options: { true: { lines: ["The AI commits once the checks pass."] }, false: { lines: ["The AI only shows the commit commands."] } } },
      autoPush: { title: "AI pushes", ask: "May the AI push and open pull requests?", options: { true: { lines: ["The AI pushes the work branch and opens the pull request.", "A person still merges it."] }, false: { lines: ["The AI only shows the commands."] } } },
      autoApply: { title: "Stop mistakes", ask: "Add checks for repeated mistakes right away?", options: { true: { lines: ["When a mistake repeats, the AI makes a check and adds it.", "In protected files a person applies it."] }, false: { lines: ["The AI only proposes the check."] } } },
      githubOwner: { title: "GitHub name", ask: "What is your GitHub user or organization name?", hint: "Written down as the one who checks changes to important files.", error: "Use letters, digits and - only" },
      projectsDir: { title: "Main folder", ask: "Which folder should new projects go in?", hint: "Asked once and remembered.", error: "Type the path of a folder you can write in" },
      out: { title: "Folder", ask: "Which folder should this project be made in?", hint: "A new or an empty folder.", error: "Cannot be used. Type a new or empty folder outside pmaster" },
    },
  },
  zh: {
    ui: {
      project: "新项目", last: "最后确认", soon: "准备中", best: "推荐", good: "优点", bad: "缺点", about: "说明", looks: "目录结构",
      move: "↑↓ 移动   Enter 选择   ← 返回   Esc 退出", type: "Enter 下一步   空白时 ← 返回   Esc 退出", notYet: "还在准备中，不能选择。",
      confirm: "就这样创建吗？要修改时，在那一行按 Enter。", create: "创建项目", more: (n) => "还有 " + n + " 项",
      fixed: (d) => "设计：" + (d === "ai" ? "AI 设计画布" : "无") + "   数据库：PostgreSQL", fixedNoDb: (d) => "设计：" + (d === "ai" ? "AI 设计画布" : "无"),
      stopped: "已退出，没有创建任何内容。", yes: "是", no: "否",
    },
    after: {
      made: (n, out) => "已创建：" + out + "（" + n + " 个文件，含首次提交）",
      github: "要放到 GitHub，请在终端里亲自运行。它会创建仓库、首次推送并设置保护规则：",
      crossLater: "以后开启", next: "下一步", git: "AI 能做到哪一步，可随时在终端运行 scripts/pmx-config ai 修改。",
      cross: { title: "其他 AI 评审", ask: "也让其他 AI 评审计划和代码吗？", options: { false: { label: "以后再说", lines: ["现在不开启。"] }, true: { label: "现在设置", lines: ["选择负责评审的 AI。", "开启后，计划和代码改动会发送给这些公司。"] } } },
    },
    q: {
      docsLanguage: { title: "语言", ask: "使用哪种语言？", all: ["用于这些画面、计划、术语表和任务列表。", "代码中的名称始终使用英文。"] },
      name: { title: "服务名称", ask: "请输入服务名称", hint: "可用小写字母、数字和 -。例：my-shop", error: "以小写字母开头，只用小写字母、数字和 -（最多 40 个字符）" },
      size: { title: "规模", ask: "服务有多大？", options: {
        small: { label: "小", lines: ["一个人开发，或不超过 5 个功能", "", "例：待办清单、介绍网站"] },
        medium: { label: "中", lines: ["几个人一起开发，功能不断增加", "", "例：商城、预约服务"] },
        large: { label: "大", lines: ["多个团队分工，规则复杂", "", "例：订单、支付、配送各有团队"] } } },
      shape: { title: "组成", ask: "页面和服务器如何组成？", options: {
        fullstack: { label: "全栈（一体）", lines: ["页面和服务器放在一个项目里。"], good: "开发和部署简单", bad: "变大后难以分开扩展" },
        split: { label: "页面与服务器分开", ...folders("split", ZH), lines: ["页面和服务器分别存放。", "接下来逐个选择技术栈。"], good: "分开部署，App 也能共用服务器", bad: "要维护的东西加倍" },
        backend: { label: "只要服务器", ...folders("backend", ZH), lines: ["只创建服务器，没有页面。"] },
        frontend: { label: "只要页面", ...folders("frontend", ZH), lines: ["只创建页面，没有服务器。"] } } },
      backend: { title: "服务器", ask: "服务器用什么开发？", options: {
        "spring-boot": { label: "Kotlin + Spring Boot", lines: ["数据库使用 PostgreSQL。"] },
        nestjs: { label: "NestJS", lines: ["用 TypeScript 编写的服务器。"] } } },
      frontend: { title: "页面", ask: "页面用什么开发？", options: {
        "react-vite": { label: "React + Vite", ...tree("react-vite", ZH), lines: ["适合登录后使用的服务。"] },
        nextjs: { label: "Next.js", tag: "实验中", ...tree("nextjs", ZH), lines: ["适合需要被搜索到的服务。", "仍在实验阶段，不在 v1 范围内。"] } },
        all: ["会同时启用 AI 设计画布。不需要时，在答案文件（--answers）中写 \"design\": \"none\"。"] },
      structure: { title: "目录结构", ask: "服务器代码的目录如何划分？", options: {
        "feature-layered": { label: "按功能 + 角色", ...tree("feature-layered", ZH, "功能和角色一目了然", "对小服务来说目录偏多") },
        hexagonal: { label: "核心与连接分离", ...tree("hexagonal", ZH, "更换数据库也不影响核心", "较难学习，文件较多") },
        layered: { label: "按角色（分层）", ...tree("layered", ZH, "最广为人知，容易学习", "改一个功能要打开多个目录") } } },
      kotlinPackage: { title: "包名", ask: "请输入 Kotlin 包名", hint: "把网址倒过来写。例：com.mycompany.shop", error: "用点连接小写单词。例：com.mycompany.shop" },
      infra: { title: "服务器环境", ask: "用代码管理服务器环境吗？", options: {
        terraform: { label: "使用 Terraform", lines: ["把服务器和数据库设置保存为文件。"] },
        none: { label: "不使用", lines: ["不创建服务器环境文件。"] } } },
      aiLevel: { title: "AI 权限", ask: "允许 AI 做到哪一步？", options: { ...LEVEL_TEXT.zh.config.levels, own: { label: "自己决定", lines: ["逐个选择合并方式、PR、提交和 push。"] } } },
      gitMode: { title: "工作方式", ask: "完成的工作如何合并？", options: {
        fast: { label: "快速（一个人）", lines: ["从工作分支直接合并到 main。", "没有 PR，AI 只显示提交命令。"] },
        team: { label: "团队", lines: ["通过 PR 检查后合并到 dev。", "AI 只显示提交和 push 命令。"] },
        custom: { label: "自己决定", lines: ["逐个选择合并分支、PR、提交和 push。"] } } },
      mergeInto: { title: "合并到", ask: "完成的工作合并到哪个分支？", options: {
        main: { label: "main", lines: ["只用一个 main，简单。"] }, dev: { label: "dev", lines: ["先集中到 dev，发布时再合并到 main。"] } } },
      needPR: { title: "使用 PR", ask: "必须先由人检查 PR 吗？", options: { true: { lines: ["只能通过 PR 合并。"] }, false: { lines: ["没有 PR 也可以合并。"] } } },
      autoCommit: { title: "AI 提交", ask: "允许 AI 自己提交吗？", options: { true: { lines: ["检查通过后由 AI 提交。"] }, false: { lines: ["AI 只显示提交命令。"] } } },
      autoPush: { title: "AI push", ask: "允许 AI 自己 push 并创建 PR 吗？", options: { true: { lines: ["AI 推送工作分支并创建 PR。", "合并仍由人来做。"] }, false: { lines: ["AI 只显示命令。"] } } },
      autoApply: { title: "防止出错", ask: "马上加入防止重复出错的检查吗？", options: { true: { lines: ["同样的错误重复出现时，AI 会创建检查并马上加入。", "受保护的文件由人来应用。"] }, false: { lines: ["AI 只提出建议。"] } } },
      githubOwner: { title: "GitHub 名称", ask: "请输入 GitHub 用户名或组织名", hint: "重要文件变更时，由此人检查。", error: "只能使用字母、数字和 -" },
      projectsDir: { title: "默认文件夹", ask: "新项目放在哪个文件夹？", hint: "只问一次并记住。", error: "请输入可以写入的文件夹路径" },
      out: { title: "创建位置", ask: "在哪个文件夹创建这个项目？", hint: "必须是新文件夹或空文件夹。", error: "不能使用。请输入 pmaster 之外的新文件夹或空文件夹" },
    },
  },
};
export const LANGUAGES = { ko: "한국어", en: "English", zh: "中文" };
