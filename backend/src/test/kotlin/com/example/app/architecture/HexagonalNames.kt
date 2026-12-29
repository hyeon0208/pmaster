package com.example.app.architecture

import com.lemonappdev.konsist.api.declaration.KoFileDeclaration
import java.io.File
import java.util.jar.JarFile

/** The names a file uses with their package: those it imports, and those it writes in full. */
class HexagonalNames(
    file: KoFileDeclaration,
    private val rootPackage: String,
) {
    /** The code without comments, text and backticks, with each name on one line. */
    private val code: String =
        KotlinCode(file.text).read().replace("..", " ").replace(Regex("""\s*\.\s*"""), ".").replaceFirst(Regex("""\bpackage\s[^\n;]*"""), "")

    private val importLines = importLine.findAll(code).toList()

    val imports: List<String> = importLines.map { it.groupValues[1] }

    val starImports: List<String> = importLines.filter { it.groupValues[2].isNotEmpty() }.map { it.groupValues[1] }

    val words: Set<String> = word.findAll(code).map { it.value }.toSet()

    /** Words that stand on their own somewhere, as the name of a value does where it is declared: cart in "cart: Cart". */
    val values: Set<String> = wordAlone.findAll(code).map { it.value }.toSet() + setOf("this", "super", "it")

    /** The names written in full. [values]: names that are values, not packages. */
    fun inCode(values: Set<String>): List<String> = dottedName.findAll(code).mapNotNull { withPackage(it.value, values) }.toList()

    /** Whether a function is called or passed on. A parameter of the same name is neither. */
    fun calls(function: String): Boolean = Regex("""(?<![\p{L}\p{N}_])$function[ \t]*[({<\p{L}_]|::\s*$function(?![\p{L}\p{N}_])""").containsMatchIn(code)

    /** The part of a dotted name up to its class or function, or null for a value such as order.item.name. */
    private fun withPackage(
        dotted: String,
        values: Set<String>,
    ): String? {
        val parts = dotted.split(".")
        if (dotted.startsWith("$rootPackage.")) return upToClass(parts, rootPackage.split(".").size)
        val knownPackage = (parts.size - 1 downTo 1).find { parts.take(it).joinToString(".") in packages }
        if (knownPackage != null) return parts.take(maxOf(knownPackage, classIn(parts)) + 1).joinToString(".")
        // A package this service is not tested with: only a package or a value can stand before a class. A name in capitals
        // may be a constant (order.limits.MAX), and a value can make an inner class (cart.Line(1)).
        val isPackage = classIn(parts) > 0 && parts[classIn(parts)].any { it.isLowerCase() } && parts.first() !in values
        return if (isPackage) upToClass(parts, 0) else null
    }

    private fun classIn(parts: List<String>) = parts.indexOfFirst { it.first().isUpperCase() }

    private fun upToClass(
        parts: List<String>,
        from: Int,
    ): String {
        val classAt = (from until parts.size).find { parts[it].first().isUpperCase() } ?: parts.lastIndex
        return parts.take(classAt + 1).joinToString(".")
    }

    private companion object {
        const val WORD = """[\p{L}_][\p{L}\p{N}_]*"""
        val word = Regex(WORD)
        val wordAlone = Regex("""(?<![\p{L}\p{N}_.])$WORD(?![\p{L}\p{N}_.])""")
        val importLine = Regex("""(?:^|[\n;])[ \t]*import\s+($WORD(?:\.$WORD)*)(\.\*)?""")
        val dottedName = Regex("""(?<![\p{L}\p{N}_.])$WORD(?:\.$WORD)+""")

        /** Every package of the JDK and of the libraries this service is tested with. */
        val packages: Set<String> by lazy {
            val jars = System.getProperty("java.class.path").split(File.pathSeparator).map(::File).filter { it.isFile && it.extension == "jar" }
            jars.flatMap(::packagesIn).toSet() + ModuleLayer.boot().modules().flatMap { it.packages }
        }

        fun packagesIn(jar: File): Set<String> =
            JarFile(jar).use { opened ->
                opened.entries().asSequence().map { it.name }.filter { it.endsWith(".class") }
                    .map { it.substringBeforeLast("/", "").replace("/", ".") }.toSet()
            }
    }
}

/** Reads Kotlin text and leaves out what is not code: comments, and text except the code in its templates. */
private class KotlinCode(
    private val text: String,
) {
    private val code = StringBuilder()
    private var at = 0

    fun read(): String {
        while (at < text.length) readCode()
        return code.toString()
    }

    /** Reads to the end, or past the brace that closes the template this code is in. */
    private fun readCode() {
        var openBraces = 0
        while (at < text.length) {
            val next = text[at]
            when {
                isNext("//") -> skipTo(text.indexOf('\n', at))
                isNext("/*") -> skipComment()
                next == '"' -> readText()
                next == '\'' -> skipTo(at + (character.matchAt(text, at)?.value?.length ?: 1))
                next == '`' -> readQuotedName()
                next == '}' && openBraces == 0 -> return skipTo(at + 1)
                else -> {
                    if (next == '{') openBraces++
                    if (next == '}') openBraces--
                    code.append(next)
                    at++
                }
            }
        }
    }

    private fun readText() {
        val templateStart = "$".repeat(code.takeLastWhile { it == '$' }.length.coerceAtLeast(1)) + "{"
        val end = if (isNext(LONG_QUOTE)) LONG_QUOTE else "\""
        at += end.length
        while (at < text.length && !isNext(end)) {
            when {
                isNext(templateStart) -> {
                    at += templateStart.length
                    code.append(' ')
                    readCode()
                    code.append(' ')
                }
                end != LONG_QUOTE && isNext("\\") -> at += 2
                isNext(templateStart.dropLast(1)) -> readShortTemplate(templateStart.length - 1)
                else -> at++
            }
        }
        at += end.length
        // Long text may end with quotes of its own.
        while (end == LONG_QUOTE && isNext("\"")) at++
        code.append(' ')
    }

    /** A name after a dollar sign is code: "$name". What follows it is text again. */
    private fun readShortTemplate(dollars: Int) {
        at += dollars
        code.append(' ')
        when {
            isNext("`") -> readQuotedName()
            at < text.length && (text[at].isLetter() || text[at] == '_') -> while (at < text.length && (text[at].isLetterOrDigit() || text[at] == '_')) code.append(text[at++])
        }
        code.append(' ')
    }

    /** Comments lie in each other in Kotlin. */
    private fun skipComment() {
        var open = 0
        do {
            when {
                isNext("/*") -> open++.also { at += 2 }
                isNext("*/") -> open--.also { at += 2 }
                else -> at++
            }
        } while (open > 0 && at < text.length)
        code.append(' ')
    }

    /** A dot in backticks is part of the name. */
    private fun readQuotedName() {
        val end = text.indexOf('`', at + 1)
        code.append(text.substring(at + 1, if (end < 0) text.length else end).replace('.', '_'))
        skipTo(if (end < 0) end else end + 1)
    }

    private fun isNext(expected: String) = text.startsWith(expected, at)

    /** A negative place is the end: what was looked for is not there. */
    private fun skipTo(place: Int) {
        at = if (place < 0) text.length else place
    }

    private companion object {
        const val LONG_QUOTE = "\"\"\""
        val character = Regex("""'(?:\\.[^']*|[^'\\])'""")
    }
}
