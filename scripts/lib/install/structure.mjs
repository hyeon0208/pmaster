// readable-code (T-103): the folder structure picked for the Spring Boot server. pmaster's own sources are
// feature-layered; a layered project is made from them. The rules both share stay in one place, so only these change:
// where a file goes, exact package names, and the sentences of the guides that name a folder. Each sentence must be in its
// guide exactly once, or making the project fails: a guide that was reworded must not reach a project with the wrong
// folders. Guides that are about the folders themselves are written whole, in docs/reference-code/backend/spring-boot-layered/.
// See docs/adr/0058.
const CODE = /^(backend\/src\/(?:main|test)\/kotlin\/com\/example\/app\/)(.*)$/;
export const GUIDES = "docs/reference-code/backend/spring-boot/";
export const LAYERED_GUIDES = "docs/reference-code/backend/spring-boot-layered/";
const CONTEXT = "[CONTEXT]_guidelines.md", IGNORE = "[IGNORE]_deprecated.md";

// The check of each structure: its class in the architecture tests; the folder of its fixtures has the structure's name.
const CHECKS = { "feature-layered": "FeatureLayered", layered: "Layered" };
const isCheckOf = (structure, f) => new RegExp(`^backend/src/test/.*/architecture/(${CHECKS[structure]}(FixtureTest)?\\.kt$|${structure}/)`).test(f);

const LAYERED = {
  code: [["health/api/", "controller/"], ["health/application/dto/", "dto/"]],
  packages: [["com.example.app.health.api", "com.example.app.controller"], ["com.example.app.health.application.dto", "com.example.app.dto"]],
  guides: [["application/dto/", "dto/"], ["api/", "controller/"], ["application/", "service/"], ["infrastructure/", "repository/"]],
  ownGuides: [`example-domain/${CONTEXT}`, `repository/${CONTEXT}`],
  sentences: {
    [CONTEXT]: [
      ["Sub-guides: `api`, `application` (`dto`), `domain`, `infrastructure`, `support`,", "Sub-guides: `controller`, `service`, `repository`, `domain`, `dto`, `support`,"],
      ["Under each domain's top-level package, keep `api`, `application`, `domain` and `infrastructure`.", "Under the root package, keep `controller`, `service`, `repository`, `domain` and `dto`. Every feature shares them: do not make a folder for a feature."],
    ],
    [`controller/${CONTEXT}`]: [["# API Context", "# Controller Context"], ["go in `api`;", "go in `controller`;"], ["go in `application.dto`.", "go in `dto`."]],
    [`controller/${IGNORE}`]: [["# API Ignore", "# Controller Ignore"], ["in `application.dto`.", "in `dto`."]],
    [`service/${CONTEXT}`]: [["# Application Context", "# Service Context"], ["in `application.dto`.", "in `dto`."]],
    [`service/${IGNORE}`]: [["# Application Ignore", "# Service Ignore"]],
    [`dto/${CONTEXT}`]: [["DTOs live in each domain's `application.dto`.", "DTOs live in `dto`."]],
    [`repository/${IGNORE}`]: [["# Infrastructure Ignore", "# Repository Ignore"]],
    [`testing/${CONTEXT}`]: [["com.example.app.profile.api.ProfileControllerTest", "com.example.app.controller.ProfileControllerTest"]],
  },
};

const moved = (table, rest) => {
  const move = table.find(([from]) => rest.startsWith(from));
  return move ? move[1] + rest.slice(move[0].length) : rest;
};

// Where a source file goes in a project with this structure, or null when it belongs to another one.
export function placeIn(structure, f) {
  if (Object.keys(CHECKS).some((other) => other !== structure && isCheckOf(other, f))) return null;
  if (structure !== "layered") return f.startsWith(LAYERED_GUIDES) ? null : f;
  if (f.startsWith(LAYERED_GUIDES)) return GUIDES + f.slice(LAYERED_GUIDES.length);
  if (f.startsWith(GUIDES)) {
    const to = moved(LAYERED.guides, f.slice(GUIDES.length));
    return LAYERED.ownGuides.includes(to) ? null : GUIDES + to;
  }
  const code = CODE.exec(f);
  return code ? code[1] + moved(LAYERED.code, code[2]) : f;
}

// The text of a server file or guide in a project with this structure. to: its place there, before the package is renamed.
export function wordedFor(structure, to, text) {
  if (structure !== "layered") return text;
  if (to.startsWith(GUIDES)) {
    for (const [from, now] of LAYERED.sentences[to.slice(GUIDES.length)] ?? []) {
      if (text.split(from).length !== 2) throw new Error(`the guide that becomes ${to} must have this exactly once: ${from}. Update scripts/lib/install/structure.mjs`);
      text = text.replace(from, () => now);
    }
    return text;
  }
  if (!to.endsWith(".kt")) return text;
  if (to.endsWith("/architecture/StructureTest.kt")) text = text.replaceAll(`${CHECKS["feature-layered"]}.`, `${CHECKS.layered}.`);
  return LAYERED.packages.reduce((t, [from, now]) => t.replace(new RegExp(`\\b${from.replaceAll(".", "\\.")}\\b`, "g"), now), text);
}
