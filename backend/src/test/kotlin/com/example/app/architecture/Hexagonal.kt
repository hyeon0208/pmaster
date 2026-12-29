package com.example.app.architecture

import com.lemonappdev.konsist.api.container.KoScope
import com.lemonappdev.konsist.api.declaration.KoFileDeclaration
import com.lemonappdev.konsist.api.provider.KoNameProvider
import com.lemonappdev.konsist.api.provider.modifier.KoVisibilityModifierProvider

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

    /** Database code: a controller could reach past the core with it. */
    private val databasePackages = listOf("com.querydsl.", "com.zaxxer.hikari.", "org.hibernate.", "org.jooq.", "org.postgresql.", "org.springframework.data.repository.")

    /** A library with one of these words in its package is database code too, whoever makes it: org.springframework.boot.jdbc. */
    private val databaseWords = setOf("jdbc", "jpa", "orm", "persistence", "r2dbc", "sql")

    /** Checks what a request has in it, without a database. */
    private const val VALIDATION = "org.hibernate.validator."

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
        val read = scope.files.associateWith { HexagonalNames(it, start.rootPackage) }
        val values = read.values.flatMap { it.values }.toSet()
        val files = read.map { (file, names) -> SourceFile(file, start, names, values) }
        val declared = files.flatMap { it.declared }
        val database = databaseOutsideFeatures(files).map { it.name }.toSet()
        return files.mapNotNull { file ->
            (file.names + declared.filter(file::uses).map { it.name }).firstNotNullOfOrNull { name ->
                fixFor(file.path, name, start.rootPackage, database)?.let { "${file.fullPath}: ${layerOf(file.path)} code uses `$name`. $it" }
            }
        }
    }

    /** What support and the file of the start class declare in files that use database code, themselves or through each other. */
    private fun databaseOutsideFeatures(files: List<SourceFile>): List<Declaration> {
        val shared = files.filter { "/" !in it.path || it.path.startsWith("support/") }
        val found = shared.filter { it.usesDatabase }.toMutableList()
        do {
            val more = shared.filter { file -> file !in found && found.any { it.declared.any(file::uses) } }
            found += more
        } while (more.isNotEmpty())
        return found.flatMap { it.declared }
    }

    /**
     * What a file shows the others at its top level. [name]: with its package. [needsCall]: it is a function that is used with
     * brackets after it. [isExtension]: it may stand after the dot of a value.
     */
    private class Declaration(
        val name: String,
        val needsCall: Boolean = false,
        val isExtension: Boolean = false,
    ) {
        val packageName = name.substringBeforeLast(".")
        val shortName = name.substringAfterLast(".")
    }

    /** [values]: the names of values anywhere in the project, which may stand before a dot as a package does. */
    private class SourceFile(
        file: KoFileDeclaration,
        start: Start,
        private val read: HexagonalNames,
        values: Set<String>,
    ) {
        val fullPath = file.path
        val path = fullPath.removePrefix("${start.root}/").removeSuffix(".kt")
        private val packageName = (listOf(start.rootPackage) + path.split("/").dropLast(1)).joinToString(".")
        private val openPackages = read.starImports + packageName
        private val inCode = read.inCode(values)

        /** The root package may have a short name: with shop, shop.name can be a value. An import never is one. */
        val names =
            read.imports +
                inCode.filterNot {
                    it.startsWith("${start.rootPackage}.") && it.substringAfterLast(".").first().isLowerCase() && layerOf(pathOf(it, start.rootPackage)) == null
                }

        val usesDatabase = names.any { !it.startsWith("${start.rootPackage}.") && isDatabaseCode(it) }

        val declared: List<Declaration> =
            (file.classesAndInterfacesAndObjects(includeNested = false) + file.typeAliases).filterNot(::isPrivate).map { Declaration(fullName(it as KoNameProvider)) } +
                file.properties(includeNested = false).filterNot(::isPrivate).map { Declaration(fullName(it), isExtension = it.receiverType != null) } +
                file.functions(includeNested = false).filterNot(::isPrivate)
                    .map { Declaration(fullName(it), needsCall = !it.hasInfixModifier, isExtension = it.receiverType != null) }

        private fun isPrivate(found: Any) = (found as KoVisibilityModifierProvider).hasPrivateModifier

        private fun fullName(found: KoNameProvider) = "$packageName.${found.name.replace("`", "")}"

        /** The names written with their package, and each part of them up to a dot. */
        private val written: Set<String> =
            (read.imports + inCode).flatMap { name -> name.indices.filter { name[it] == '.' }.map { name.take(it) } + name }.toSet()

        /** Also what it names without its package: a file sees its own folder and what it imports with a star. */
        fun uses(declaration: Declaration): Boolean {
            if (declared.any { it.name == declaration.name }) return false
            if (declaration.name in written) return true
            if (declaration.packageName !in openPackages) return false
            return read.uses(declaration.shortName, declaration.needsCall, declaration.isExtension)
        }
    }

    private fun pathOf(
        name: String,
        rootPackage: String,
    ) = name.removePrefix("$rootPackage.").replace(".", "/")

    /** The layer of a file or class, from its path under the start class; null outside every folder of the structure. */
    private fun layerOf(path: String): String? =
        when {
            sharedWithCore.any { "$path/".startsWith("$it/") } -> "domain"
            "$path/".startsWith("support/") -> "support"
            else -> folderOf(path.split("/").drop(1))
        }

    private fun fixFor(
        path: String,
        name: String,
        rootPackage: String,
        databaseOutsideFeatures: Set<String>,
    ): String? {
        if (!name.startsWith("$rootPackage.")) return fixForLibrary(layerOf(path), name)
        val usedPath = pathOf(name, rootPackage)
        // Before the layers: the two files the core shares are support too. A name without a folder is of the start class.
        if (path.startsWith("support/") && "/" in usedPath && !usedPath.startsWith("support/")) return TO_FEATURE
        val used = layerOf(usedPath)
        val isCore = used == "domain" || used == "application"
        val isPort = used == "application" && "port" in usedPath.split("/").drop(2)
        val isOtherFeature = usedPath.substringBefore("/") != path.substringBefore("/")
        val toCore = if (used == "support") TO_SHARED else TO_PORT.takeUnless { isCore }
        return when (layerOf(path)) {
            "domain" -> if (used == "application") TO_APPLICATION else toCore
            "application" -> if (isPort && isOtherFeature) TO_SERVICE else toCore
            "adapter/in" -> TO_SERVICE.takeIf { isPort || used == "adapter/out" || name in databaseOutsideFeatures }
            "adapter/out" -> if (used == "adapter/in") TO_DOMAIN else TO_SERVICE.takeIf { isOtherFeature && (isPort || used == "adapter/out") }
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
            "adapter/in" -> TO_SERVICE.takeIf { isDatabaseCode(name) }
            else -> null
        }

    private fun isDatabaseCode(library: String) =
        !"$library.".startsWith(VALIDATION) && (isListed(databasePackages, library) || library.split(".").any { it in databaseWords })

    /** An entry that ends with a dot is a package with all in it, any other one class. */
    private fun isListed(
        list: List<String>,
        name: String,
    ) = list.any { if (it.endsWith(".")) "$name.".startsWith(it) else name == it }

    /** Every Kotlin file sees the classes of java.lang itself. */
    private fun needsNoImport(name: String) = name.substringBeforeLast(".") == "java.lang"
}
