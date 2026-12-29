package com.example.app.architecture

import com.lemonappdev.konsist.api.container.KoScope
import com.lemonappdev.konsist.api.declaration.KoFileDeclaration

/**
 * Where each file belongs, counted from the folder of the start class. What a class is comes from its annotations and
 * parents, not from its name. Returns violations as "<file>: <problem>. <how to fix>".
 *
 * [inFeature]: these folders lie in a folder of their feature. [folders]: every folder, in the order they are shown.
 */
open class FolderRules(
    private val inFeature: Boolean,
    private val folders: List<String>,
    private val controller: String,
    private val service: String,
    private val entity: String,
    private val repository: String,
) {
    private val prefix = if (inFeature) "<feature>/" else ""

    fun misplacedFiles(scope: KoScope): List<String> {
        val start =
            scope.classes().singleOrNull { it.hasAnnotationWithName("SpringBootApplication") }?.containingFile
                ?: return listOf("The code has no single class with @SpringBootApplication, so the folders cannot be checked. Keep one start class.")
        val root = start.path.substringBeforeLast("/")
        val rootPackage = start.packagee?.name.orEmpty()
        return scope.files.filterNot { it.path == start.path }.mapNotNull { problem(it, root, rootPackage) }
    }

    private fun problem(
        file: KoFileDeclaration,
        root: String,
        rootPackage: String,
    ): String? {
        val inRoot = file.path.startsWith("$root/")
        val path = file.path.removePrefix("$root/").split("/").dropLast(1)
        val isSupport = inRoot && path.firstOrNull() == "support"
        val folder = if (inRoot && !isSupport) path.getOrNull(if (inFeature) 1 else 0) else null
        val wrongRole = rolesOf(file).firstOrNull { it.second != folder }
        val expected = (listOf(rootPackage) + path).joinToString(".")
        return when {
            wrongRole != null -> "${file.path}: ${wrongRole.first} in another folder than its own. Move it to $prefix${wrongRole.second}/."
            !isSupport && folder !in folders -> "${file.path}: not in a folder of this structure. Move it to $prefix{${folders.joinToString()}}/, or to support/ when any service could use it as it is."
            file.packagee?.name != expected -> "${file.path}: its package is not its folder. Write `package $expected`, or move the file to the folder of its package."
            else -> null
        }
    }

    private fun rolesOf(file: KoFileDeclaration): List<Pair<String, String>> {
        val classes = file.classes(includeNested = false)
        val interfaces = file.interfaces(includeNested = false)
        return listOfNotNull(
            ("a controller" to controller).takeIf { classes.any { it.hasAnnotationWithName("RestController", "Controller") } },
            ("a service" to service).takeIf { classes.any { it.hasAnnotationWithName("Service") } },
            ("an entity" to entity).takeIf { classes.any { it.hasAnnotationWithName("Entity") } },
            ("a repository" to repository).takeIf {
                classes.any { it.hasAnnotationWithName("Repository") } ||
                    interfaces.any { type -> type.hasAnnotationWithName("Repository") || type.parents().any { it.name.substringBefore("<").endsWith("Repository") } }
            },
        )
    }
}
