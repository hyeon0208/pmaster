package com.example.app.architecture

import com.lemonappdev.konsist.api.container.KoScope
import com.lemonappdev.konsist.api.declaration.KoFileDeclaration

/**
 * The core of a feature (order/{domain, application}) apart from its links to the outside (order/adapter/{in, out}).
 * The core may use only what is listed here, so a library nobody thought of fails too.
 */
object Hexagonal : FolderRules(
    inFeature = true,
    folders = listOf("domain", "application", "adapter/in", "adapter/out"),
    controller = "adapter/in",
    service = "application",
    entity = "adapter/out",
    repository = "adapter/out",
) {
    private val domainMayUse = listOf("kotlin.", "java.time.", "java.util.", "java.math.")
    private val applicationMayUse =
        domainMayUse + listOf("org.slf4j.", "org.springframework.stereotype.Service", "org.springframework.transaction.annotation.")

    /** Database code a controller could reach past the core with. */
    private val webMayNotUse =
        listOf("jakarta.persistence.", "java.sql.", "javax.sql.", "org.hibernate.", "org.springframework.jdbc.", "org.springframework.orm.", "org.springframework.data.jpa.", "org.springframework.data.repository.")

    /** The only classes of support the core may use. They keep to the rules of the domain themselves. */
    private val sharedWithCore = listOf("support/error/BusinessException", "support/error/ErrorCode")

    private const val TO_PORT =
        "Put it behind an interface in <feature>/application/port/ and implement that in <feature>/adapter/out/. " +
            "A library that only calculates may be added to the list in Hexagonal.kt when a person approves it."
    private const val TO_APPLICATION = "Move this class to <feature>/application/, or what it needs to <feature>/domain/."
    private const val TO_SERVICE = "Call a service in <feature>/application/ of the feature that owns it instead: it holds the rules and the transaction."
    private const val TO_DOMAIN = "Pass domain objects: a link to the outside does not know the one on the other side."
    private const val TO_FEATURE = "Move this class to the feature that needs it: support holds only what any service could use as it is."

    fun forbiddenUses(scope: KoScope): List<String> {
        val start = startOf(scope) ?: return listOf(NO_START)
        return scope.files.mapNotNull { file ->
            val path = file.path.removePrefix("${start.root}/").removeSuffix(".kt")
            namesIn(file, start.rootPackage).firstNotNullOfOrNull { name ->
                fixFor(path, name, start.rootPackage)?.let { "${file.path}: ${layerOf(path)} code uses `$name`. $it" }
            }
        }
    }

    /** The layer of a file or class, from its path under the start class; null outside every folder of the structure. */
    private fun layerOf(path: String): String? =
        when {
            sharedWithCore.any { "$path/".startsWith("$it/") } -> "domain"
            path.startsWith("support/") -> "support"
            else -> folderOf(path.split("/").drop(1))
        }

    private fun fixFor(
        path: String,
        name: String,
        rootPackage: String,
    ): String? {
        if (!name.startsWith("$rootPackage.")) return fixForLibrary(layerOf(path), name)
        val usedPath = name.removePrefix("$rootPackage.").replace(".", "/")
        val used = layerOf(usedPath)
        val isCore = used == "domain" || used == "application"
        val isPort = usedPath.split("/").drop(1).take(2) == listOf("application", "port")
        val isOtherFeature = usedPath.substringBefore("/") != path.substringBefore("/")
        return when (layerOf(path)) {
            "domain" -> if (used == "application") TO_APPLICATION else TO_PORT.takeUnless { isCore }
            "application" -> if (isPort && isOtherFeature) TO_SERVICE else TO_PORT.takeUnless { isCore }
            "adapter/in" -> TO_SERVICE.takeIf { isPort || used == "adapter/out" }
            "adapter/out" -> if (used == "adapter/in") TO_DOMAIN else TO_SERVICE.takeIf { isPort && isOtherFeature }
            "support" -> TO_FEATURE.takeUnless { usedPath.startsWith("support/") }
            else -> null
        }
    }

    private fun fixForLibrary(
        layer: String?,
        name: String,
    ): String? =
        when (layer) {
            "domain" -> TO_PORT.takeUnless { isListed(domainMayUse, name) }
            "application" -> TO_PORT.takeUnless { isListed(applicationMayUse, name) }
            "adapter/in" -> TO_SERVICE.takeIf { isListed(webMayNotUse, name) }
            else -> null
        }

    /** An entry that ends with a dot is a package with all in it, any other one class. */
    private fun isListed(
        list: List<String>,
        name: String,
    ) = list.any { if (it.endsWith(".")) "$name.".startsWith(it) else name == it }

    private val notCode = Regex("\"\"\"[\\s\\S]*?\"\"\"|\"(?:\\\\.|[^\"\\\\\\n])*\"|/\\*[\\s\\S]*?\\*/|//.*")

    /** What a file imports, and the classes it names in full without an import. */
    private fun namesIn(
        file: KoFileDeclaration,
        rootPackage: String,
    ): List<String> {
        val inFull = Regex("""(?<![\w.])(?:${Regex.escape(rootPackage)}|java|javax|jakarta|org|com|io|net|kotlinx)(?:\.[a-z]\w*)+\.[A-Z]\w*""")
        val code =
            notCode.replace(file.text, " ").replace("`", "").lines()
                .filterNot { it.startsWith("import ") || it.startsWith("package ") }
                .joinToString("\n")
        return file.imports.map { it.name.replace("`", "").removeSuffix(".*") } + inFull.findAll(code).map { it.value }
    }
}
