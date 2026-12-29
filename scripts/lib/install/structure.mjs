// readable-code (T-103, T-104): the folder structure picked for the Spring Boot server. pmaster's own sources are
// feature-layered; a project of another structure is made from them. The rules all share stay in one place, so only these
// change: where a file goes, exact package names, and the sentences of a guide (or lines of a file) that differ. Each must
// be in its source exactly once, or making the project fails: a guide that was reworded must not reach a project with the
// wrong folders. Guides that are about the folders themselves are written whole, in
// docs/reference-code/backend/spring-boot-<structure>/. See docs/adr/0058 and 0060.
const CODE = /^(backend\/src\/(?:main|test)\/kotlin\/com\/example\/app\/)(.*)$/;
const GUIDES = "docs/reference-code/backend/spring-boot/";
const ownGuidesOf = (structure) => `docs/reference-code/backend/spring-boot-${structure}/`;
const CONTEXT = "[CONTEXT]_guidelines.md", IGNORE = "[IGNORE]_deprecated.md";

// The check of each structure: the name its files in the architecture tests begin with; the folder of its fixtures has the structure's name.
const CHECKS = { "feature-layered": "FeatureLayered", hexagonal: "Hexagonal", layered: "Layered" };
const isCheckOf = (structure, f) => new RegExp(`^backend/src/test/.*/architecture/(${CHECKS[structure]}\\w*\\.kt$|${structure}/)`).test(f);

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

const FOLDER_CHECK = "| `StructureTest.kt`, `FolderRules.kt` in the same folder |\n";
const FOLDER_TEST = "{ FeatureLayered.misplacedFiles(scope).shouldBeEmpty() }\n";
const HEXAGONAL = {
  code: [["health/api/", "health/adapter/in/web/"], ["health/application/dto/", "health/adapter/in/web/dto/"]],
  packages: [["com.example.app.health.api", "com.example.app.health.adapter.`in`.web"], ["com.example.app.health.application.dto", "com.example.app.health.adapter.`in`.web.dto"]],
  guides: [["application/dto/", "adapter/in/web/dto/"], ["api/", "adapter/in/web/"], ["infrastructure/", "adapter/out/db/"]],
  ownGuides: [`example-domain/${CONTEXT}`, `domain/${CONTEXT}`, `domain/${IGNORE}`, `adapter/out/db/${CONTEXT}`, `adapter/out/db/${IGNORE}`],
  sentences: {
    [CONTEXT]: [
      ["Sub-guides: `api`, `application` (`dto`), `domain`, `infrastructure`, `support`,", "Sub-guides: `domain`, `application` (`port`), `adapter/in/web` (`dto`), `adapter/out/db`, `support`,"],
      ["Under each domain's top-level package, keep `api`, `application`, `domain` and `infrastructure`.",
        "Under each domain's top-level package, keep the core, `domain` and `application` (with `application.port`), apart from its links to the outside, `adapter.in` and `adapter.out`. The core knows neither the database nor the web, so either can change without it. Each link has a folder named after what it connects to (`web`, `db`, `payment`). `in` is a Kotlin keyword, so `package` and `import` lines have it in backticks: ``adapter.`in`.web``."],
      [FOLDER_CHECK, FOLDER_CHECK
        + "| The core uses only itself, `BusinessException`, `ErrorCode` and the libraries listed in `Hexagonal.kt`; anything else goes behind a port. A person approves a new entry of the list | Konsist test | `StructureTest.kt`, `Hexagonal.kt` in the same folder |\n"
        + "| `adapter.in` calls a service: no port, `adapter.out`, JPA or JDBC. `adapter.out` does not use `adapter.in`. The ports and `adapter.out` of another feature are closed, and `support` uses no feature | Konsist test | same files |\n"],
    ],
    [`adapter/in/web/${CONTEXT}`]: [
      ["# API Context", "# Web Adapter Context"],
      ["        profileReadService.getProfile(id)\n", "        ProfileResponse.from(profileReadService.getProfile(id))\n"],
      ["`ProfileApi` and `ProfileController` go in `api`; `CreateProfileRequest` and `ProfileResponse` go in `application.dto`.",
        "The controller passes the values of the request to the service and makes the response from the domain object it gets back. Never return the domain object itself: values meant to stay inside would leave the service. `ProfileApi` and `ProfileController` go in `adapter.in.web`; `CreateProfileRequest` and `ProfileResponse` go in `adapter.in.web.dto`."],
    ],
    [`adapter/in/web/${IGNORE}`]: [["# API Ignore", "# Web Adapter Ignore"], ["in `application.dto`.", "in `adapter.in.web.dto`."]],
    [`adapter/in/web/dto/${CONTEXT}`]: [
      ["DTOs live in each domain's `application.dto`.", "DTOs live in each domain's `adapter.in.web.dto`."],
      ["The controller passes the request DTO to the service, and the service returns the response DTO. Do not expose entities as API DTOs,",
        "The core knows no DTO: the controller passes the values of the request to the service and makes the response DTO from the domain object the service returns. Do not expose entities or domain objects as API DTOs,"],
      ["The conversion from an entity or domain object to a response", "The conversion from a domain object to a response"],
      ["fun from(profile: ProfileEntity)", "fun from(profile: Profile)"],
      ["fun of(profile: ProfileEntity,", "fun of(profile: Profile,"],
      ["A service calls `ProfileResponse.from(profile)` or `ProfileResponse.of(profile, isOwner)` to compose the use case;", "A controller calls `ProfileResponse.from(profile)` or `ProfileResponse.of(profile, isOwner)`;"],
    ],
    [`application/${CONTEXT}`]: [
      [`    private val profileRepository: JpaProfileRepository,
) {
    @Transactional(readOnly = true)
    fun getProfile(id: Long): ProfileResponse =
        profileRepository.findById(id)
            .map(ProfileResponse::from)
            .orElseThrow { IllegalArgumentException("Profile not found.") }

    fun findProfile(id: Long): ProfileResponse? =
        profileRepository.findById(id)
            .map(ProfileResponse::from)
            .orElse(null)
}
`, `    private val profileStore: ProfileStore,
) {
    @Transactional(readOnly = true)
    fun getProfile(id: Long): Profile =
        profileStore.find(id) ?: throw IllegalArgumentException("Profile not found.")

    fun findProfile(id: Long): Profile? =
        profileStore.find(id)
}
`],
      [`    private val profileRepository: JpaProfileRepository,
) {
    fun createProfile(request: CreateProfileRequest): ProfileResponse =
        ProfileResponse.from(profileRepository.save(ProfileEntity(name = request.name)))
}
`, `    private val profileStore: ProfileStore,
) {
    fun createProfile(name: String): Profile =
        profileStore.save(Profile(name = name))

    fun renameProfile(id: Long, newName: String): Profile {
        val profile = profileStore.find(id) ?: throw IllegalArgumentException("Profile not found.")
        profile.rename(newName)
        return profileStore.save(profile)
    }
}
`],
      ["Entity or domain to DTO conversion lives in the DTO's companion factory in `application.dto`.",
        "A service takes plain values or domain objects and returns domain objects; the web adapter makes the DTOs. A changed domain object is stored only when the service calls `save`. Change only an object read in the same transaction: one read earlier would write old values over newer ones."],
    ],
    [`support/${CONTEXT}`]: [["in the `@RestControllerAdvice` class `GlobalExceptionHandler`.",
      "in the `@RestControllerAdvice` class `GlobalExceptionHandler`. The core throws `BusinessException`, so `ErrorCode` says what went wrong as a `Kind` (`NOT_FOUND`, `CONFLICT`), not as an HTTP status; the handler turns the kind into the status."]],
    [`testing/${CONTEXT}`]: [["com.example.app.profile.api.ProfileControllerTest", "com.example.app.profile.adapter.in.web.ProfileControllerTest"]],
    "architecture/StructureTest.kt": [[FOLDER_TEST,
      `${FOLDER_TEST}            then("핵심은 DB나 웹 코드를 가져다 쓰지 않고, 연결끼리 바로 부르지 않는다") { FeatureLayered.forbiddenUses(scope).shouldBeEmpty() }\n`]],
    "support/error/ErrorCode.kt": [[`import org.springframework.http.HttpStatus

enum class ErrorCode(
    val status: HttpStatus,
    val message: String,
)
`, `enum class ErrorCode(
    val kind: Kind,
    val message: String,
) {
    ;

    /** What went wrong, in words without the web: GlobalExceptionHandler turns it into an HTTP status. */
    enum class Kind { INVALID, UNAUTHENTICATED, FORBIDDEN, NOT_FOUND, CONFLICT }
}
`]],
    "support/error/GlobalExceptionHandler.kt": [["        response(errorCode.status, errorCode.name, message)\n", `        response(statusOf(errorCode.kind), errorCode.name, message)

    private fun statusOf(kind: ErrorCode.Kind): HttpStatus =
        when (kind) {
            ErrorCode.Kind.INVALID -> HttpStatus.BAD_REQUEST
            ErrorCode.Kind.UNAUTHENTICATED -> HttpStatus.UNAUTHORIZED
            ErrorCode.Kind.FORBIDDEN -> HttpStatus.FORBIDDEN
            ErrorCode.Kind.NOT_FOUND -> HttpStatus.NOT_FOUND
            ErrorCode.Kind.CONFLICT -> HttpStatus.CONFLICT
        }
`]],
  },
};

// What changes for each structure other than that of pmaster's sources.
const MADE = { hexagonal: HEXAGONAL, layered: LAYERED };
// Where pmaster has the server's code and the guides of every structure.
export const SERVER_SOURCES = ["backend/", GUIDES, ...Object.keys(MADE).map(ownGuidesOf)];

const moved = (table, rest) => {
  const move = table.find(([from]) => rest.startsWith(from));
  return move ? move[1] + rest.slice(move[0].length) : rest;
};

// Where a source file goes in a project with this structure, or null when it belongs to another one.
export function placeIn(structure, f) {
  if (Object.keys(CHECKS).some((other) => other !== structure && (isCheckOf(other, f) || f.startsWith(ownGuidesOf(other))))) return null;
  const made = MADE[structure];
  if (!made) return f;
  const own = ownGuidesOf(structure);
  if (f.startsWith(own)) return GUIDES + f.slice(own.length);
  if (f.startsWith(GUIDES)) {
    const to = moved(made.guides, f.slice(GUIDES.length));
    return made.ownGuides.includes(to) ? null : GUIDES + to;
  }
  const code = CODE.exec(f);
  return code ? code[1] + moved(made.code, code[2]) : f;
}

// The text of a server file or guide in a project with this structure. to: its place there, before the package is renamed.
export function wordedFor(structure, to, text) {
  const made = MADE[structure];
  if (!made) return text;
  const name = to.startsWith(GUIDES) ? to.slice(GUIDES.length) : CODE.exec(to)?.[2];
  for (const [from, now] of made.sentences[name] ?? []) {
    if (text.split(from).length !== 2) throw new Error(`what becomes ${to} must have this exactly once: ${from}. Update scripts/lib/install/structure.mjs`);
    text = text.replace(from, () => now);
  }
  if (!to.endsWith(".kt")) return text;
  if (to.endsWith("/architecture/StructureTest.kt")) text = text.replaceAll(`${CHECKS["feature-layered"]}.`, `${CHECKS[structure]}.`);
  return made.packages.reduce((t, [from, now]) => t.replace(new RegExp(`\\b${from.replaceAll(".", "\\.")}\\b`, "g"), now), text);
}
