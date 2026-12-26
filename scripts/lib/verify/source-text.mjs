// Reads JavaScript, TypeScript and Kotlin source as code, strings and comments, without a parser: scripts/ has no
// dependencies. For the test count (test-count.mjs) and the count of assertions (audit/audit.mjs).

// What follows a quote: the string up to its end, or up to a ${ } in it, which is code again. A quote with no end (in the
// text of a page) starts no string. [\s\S] goes over lines, . does not.
const JS_STRINGS = {
  '"': /(?:\\[\s\S]|[^"\\\n])*"/y,
  "'": /(?:\\[\s\S]|[^'\\\n])*'/y,
  "`": /(?:\\[\s\S]|(?!\$\{)[^`\\])*(?:`|\$\{)/y,
};
const KT_STRINGS = {
  '"""': /[\s\S]*?(?:"""+|\$\{)/y,
  '"': /(?:\\.|(?!\$\{)[^"\\\n])*(?:"|\$\{)/y,
  "'": /(?:\\.|[^'\\\n])+'/y,
  "`": /[^`\n]*`/y,
  // With $$ before the quote, ${ is only text.
  '$$"""': /[\s\S]*?"""+/y,
  '$$"': /(?:\\.|[^"\\\n])*"/y,
};
const JS_REGEX = /\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\[\n])+\//y;
// What a regular expression stands after. After anything else a "/" divides: also after "n!" and "i++".
const JS_BEFORE_REGEX = /(?:^|[(,=:[&|?{;]|=>|(?<!\+)\+|(?<![\w$)\]])!|(?<![.\w$])(?:return|typeof|case|await|of|in|else))$/;
// The ")" of a condition is followed by a statement, any other ")" is the end of a value.
const JS_PARENS = /(?<![.\w$])(?:if|while|with|for(?:\s+await)?)\s*\(|[()]/g;
// Not after ":", so an address in the text of a page is no comment.
const JS_COMMENT = /(?<![:\\])\/\/.*|\/\*[\s\S]*?\*\//y;
const KT_LINE_COMMENT = /\/\/.*/y;

const matchAt = (re, text, at) => {
  re.lastIndex = at;
  return re.exec(text)?.[0] ?? "";
};

// Kotlin block comments nest: a commented-out block may hold a /** */ of its own.
function kotlinBlockComment(text, at) {
  if (!text.startsWith("/*", at)) return "";
  let depth = 0;
  for (const m of text.slice(at).matchAll(/\/\*|\*\//g)) {
    depth += m[0] === "/*" ? 1 : -1;
    if (depth === 0) return text.slice(at, at + m.index + 2);
  }
  return "";
}

// The source without its comments, and where its strings and regular expressions are in that (inText: [from, to] each).
// Reads from the start, so that a comment sign in a string ("src/**") starts no comment. Strings stay as they are: skip
// marks are read from them ("!name").
export function readSource(text, kt) {
  const strings = kt ? KT_STRINGS : JS_STRINGS;
  const open = []; // the strings around the current ${ }, each with the braces open inside it
  const conditions = []; // for each open "(", whether it is that of a condition
  let afterCondition = false;
  let before = ""; // the end of the code kept so far, without the comments and spaces after it
  let out = "";
  const inText = [];
  let i = 0;
  const keep = (s) => {
    out += s;
    i += s.length;
    before = s.trimEnd().slice(-10) || before;
  };
  const keepText = (s) => {
    inText.push([out.length, out.length + s.length]);
    keep(s);
  };
  const keepString = (quote) => {
    const s = matchAt(strings[quote], text, i);
    if (s.endsWith("${")) open.push({ quote, braces: 0 });
    keepText(s);
  };
  while (i < text.length) {
    const comment = kt ? matchAt(KT_LINE_COMMENT, text, i) || kotlinBlockComment(text, i) : matchAt(JS_COMMENT, text, i);
    if (comment) {
      i += comment.length;
      continue;
    }
    const quote = Object.keys(strings).find((q) => text.startsWith(q, i));
    if (quote) {
      const dollars = before.endsWith("$$") && `$$${quote}` in strings ? "$$" : "";
      keep(quote);
      keepString(dollars + quote);
      continue;
    }
    if (!kt && text[i] === "/" && (JS_BEFORE_REGEX.test(before) || (afterCondition && before.endsWith(")")))) {
      const regex = matchAt(JS_REGEX, text, i);
      if (regex) {
        keepText(regex);
        continue;
      }
    }
    const code = matchAt(/[^"'`{}/]+/y, text, i) || text[i];
    keep(code);
    for (const [paren] of code.matchAll(JS_PARENS)) {
      if (paren === ")") afterCondition = conditions.pop();
      else conditions.push(paren !== "(");
    }
    if (!open.length) continue;
    if (code === "{") open.at(-1).braces++;
    else if (code === "}" && open.at(-1).braces-- === 0) keepString(open.pop().quote);
  }
  return { code: out, inText };
}

// How many matches start in code: a test or an assertion inside a string or a regular expression never runs.
export const countInCode = ({ code, inText }, res) =>
  res.reduce((n, re) => n + [...code.matchAll(re)].filter((m) => !inText.some(([from, to]) => from <= m.index && m.index < to)).length, 0);
