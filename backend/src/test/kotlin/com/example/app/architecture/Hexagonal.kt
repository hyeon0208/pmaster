package com.example.app.architecture

import com.lemonappdev.konsist.api.container.KoScope
import com.lemonappdev.konsist.api.declaration.KoFileDeclaration
import com.lemonappdev.konsist.api.provider.KoNameProvider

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
        listOf(
            "jakarta.persistence.", "java.sql.", "javax.sql.", "com.querydsl.", "com.zaxxer.hikari.", "org.hibernate.", "org.jooq.",
            "org.springframework.data.jdbc.", "org.springframework.data.jpa.", "org.springframework.data.repository.", "org.springframework.jdbc.", "org.springframework.orm.",
        )

    /** The only classes of support the core may use. They keep to the rules of the domain themselves. */
    private val sharedWithCore = listOf("support/error/BusinessException", "support/error/ErrorCode")

    private const val TO_PORT =
        "Put it behind an interface in <feature>/application/port/ and implement that in <feature>/adapter/out/. " +
            "A library that only calculates or formats may be added to the list in Hexagonal.kt when a person approves it."
    private const val TO_SHARED = "The core may use only BusinessException and ErrorCode of support, each imported by name. $TO_PORT"
    private const val TO_APPLICATION = "Move this class to <feature>/application/, or what it needs to <feature>/domain/."
    private const val TO_SERVICE = "Call a service in <feature>/application/ of the feature that owns it instead: it holds the rules and the transaction."
    private const val TO_DOMAIN = "Pass domain objects: a link to the outside does not know the one on the other side."
    private const val TO_FEATURE = "Move this class to the feature that needs it: support holds only what any service could use as it is."

    fun forbiddenUses(scope: KoScope): List<String> {
        val start = startOf(scope) ?: return listOf(NO_START)
        val files = scope.files.map { SourceFile(it, start) }
        val databaseInSupport = files.filter { it.usesDatabaseInSupport() }.flatMap { it.declared() }
        return files.mapNotNull { file ->
            (file.names + file.namesBesideIt(files)).firstNotNullOfOrNull { name ->
                fixFor(file.path, name, start.rootPackage, databaseInSupport)
                    ?.let { "${file.fullPath}: ${layerOf(file.path)} code uses `$name`. $it" }
            }
        }
    }

    private class SourceFile(
        private val file: KoFileDeclaration,
        start: Start,
    ) {
        val fullPath = file.path
        val path = fullPath.removePrefix("${start.root}/").removeSuffix(".kt")
        private val folder = path.substringBeforeLast("/", "")
        private val packageName = "${start.rootPackage}.${folder.replace("/", ".")}"
        private val read = HexagonalNames(file, start.rootPackage)
        val names = read.all()

        fun usesDatabaseInSupport() = path.startsWith("support/") && names.any { isListed(webMayNotUse, it) }

        /** The full names of what this file declares at its top level. */
        fun declared(): List<String> =
            (file.classesAndInterfacesAndObjects(includeNested = false) + file.functions(includeNested = false) + file.properties(includeNested = false) + file.typeAliases)
                .map { "$packageName.${(it as KoNameProvider).name}" }

        /**
         * A file uses what lies in its own folder without an import. Only in support/error does that matter: the folder has
         * what the core may use beside what it may not. In every other folder all files are of one layer.
         */
        fun namesBesideIt(files: List<SourceFile>): List<String> {
            if (path !in sharedWithCore) return emptyList()
            return files.filter { it.folder == folder && it.path !in sharedWithCore }.flatMap { it.declared() }
                .filter { Regex("""\b${Regex.escape(it.substringAfterLast("."))}\b""").containsMatchIn(read.code) }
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
        databaseInSupport: List<String>,
    ): String? {
        if (!name.startsWith("$rootPackage.")) return fixForLibrary(layerOf(path), name)
        val usedPath = name.removePrefix("$rootPackage.").replace(".", "/")
        val used = layerOf(usedPath)
        // Not in a folder and in lower case, it is a value: the root package may have a short name such as shop.
        if (used == null && name.substringAfterLast(".").first().isLowerCase()) return null
        val isCore = used == "domain" || used == "application"
        val isPort = used == "application" && "port" in usedPath.split("/").drop(2)
        val isOtherFeature = usedPath.substringBefore("/") != path.substringBefore("/")
        val toCore = if (used == "support") TO_SHARED else TO_PORT.takeUnless { isCore }
        return when (layerOf(path)) {
            "domain" -> if (used == "application") TO_APPLICATION else toCore
            "application" -> if (isPort && isOtherFeature) TO_SERVICE else toCore
            "adapter/in" -> TO_SERVICE.takeIf { isPort || used == "adapter/out" || databaseInSupport.any { "$it.".startsWith("$name.") } }
            "adapter/out" -> if (used == "adapter/in") TO_DOMAIN else TO_SERVICE.takeIf { isOtherFeature && (isPort || used == "adapter/out") }
            "support" -> TO_FEATURE.takeUnless { usedPath.startsWith("support/") }
            else -> null
        }
    }

    private fun fixForLibrary(
        layer: String?,
        name: String,
    ): String? =
        when (layer) {
            "domain" -> TO_PORT.takeUnless { isListed(domainMayUse, name) || needsNoImport(name) }
            "application" -> TO_PORT.takeUnless { isListed(applicationMayUse, name) || needsNoImport(name) }
            "adapter/in" -> TO_SERVICE.takeIf { isListed(webMayNotUse, name) }
            else -> null
        }

    /** An entry that ends with a dot is a package with all in it, any other one class. */
    private fun isListed(
        list: List<String>,
        name: String,
    ) = list.any { if (it.endsWith(".")) "$name.".startsWith(it) else name == it }

    /** Every Kotlin file sees the classes of java.lang itself. */
    private fun needsNoImport(name: String) = name.substringBeforeLast(".") == "java.lang"
}
