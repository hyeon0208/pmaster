package com.example.app.architecture

import com.lemonappdev.konsist.api.Konsist
import com.lemonappdev.konsist.api.container.KoScope

/** Each rule returns violations as "<file>: <problem>. <how to fix>". */
object ArchitectureRules {
    const val MAIN = "src/main/kotlin"

    fun scope(path: String): KoScope = Konsist.scopeFromDirectory(path)

    private val directTime =
        Regex("""\b(LocalDateTime|LocalDate|LocalTime|Instant|ZonedDateTime|OffsetDateTime|Year|YearMonth)\.now\(\s*\)|System\.currentTimeMillis\(""")

    fun directTimeCalls(scope: KoScope): List<String> =
        scope.files.flatMap { file ->
            file.text.lines().mapIndexedNotNull { i, line ->
                directTime.find(line)?.let {
                    "${file.path}:${i + 1}: direct time call `${it.value}`. " +
                        "Inject `java.time.Clock` and call `now(clock)` (see support/config/TimeConfiguration.kt)."
                }
            }
        }

    fun multipleTopLevelTypes(scope: KoScope): List<String> =
        scope.files.mapNotNull { file ->
            val types =
                (file.classes(includeNested = false) + file.interfaces(includeNested = false) + file.objects(includeNested = false))
                    .filterNot { it.hasPrivateModifier }
            val sealedNames =
                (file.classes(includeNested = false).filter { it.hasSealedModifier } +
                    file.interfaces(includeNested = false).filter { it.hasSealedModifier })
                    .map { it.name }
                    .toSet()
            val counted = types.filterNot { type -> type.parents().any { it.name in sealedNames } }
            if (counted.size <= 1) {
                null
            } else {
                "${file.path}: ${counted.size} top-level types (${counted.joinToString { it.name }}). " +
                    "Move each type except the main one to its own file named after the type."
            }
        }

    fun controllerUsesRepository(scope: KoScope): List<String> =
        scope.classes().filter { it.name.endsWith("Controller") }.mapNotNull { controller ->
            val params = controller.primaryConstructor?.parameters.orEmpty().map { it.type.name }
            val props = controller.properties().mapNotNull { it.type?.name }
            val repos = (params + props).filter { it.endsWith("Repository") }.distinct()
            if (repos.isEmpty()) {
                null
            } else {
                "${controller.path}: ${controller.name} depends on ${repos.joinToString()}. " +
                    "Call a XxxReadService or XxxWriteService instead; controllers handle HTTP only."
            }
        }

    private val todo = Regex("""(//|/\*|^\s*\*).*\b(TODO|FIXME)\b""")

    fun todoComments(scope: KoScope): List<String> =
        scope.files.flatMap { file ->
            file.text.lines().mapIndexedNotNull { i, line ->
                if (todo.containsMatchIn(line)) {
                    "${file.path}:${i + 1}: TODO/FIXME comment. Resolve it now or record it in TASKS.md, then delete the comment."
                } else {
                    null
                }
            }
        }
}
