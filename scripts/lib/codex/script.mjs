// The shell calls of an `exec` script (codex-basic-flow). Current Codex models call tools from JavaScript:
//   const r = await tools.exec_command({ cmd: "npm test", workdir: "frontend" }); text(r.output);
// The hook hears only the command, so where it runs is read from the script. Only calls written out plainly are read;
// anything else that could change the folder, the shell or tty makes the script unreadable, and the caller blocks. It
// catches slips: a script made to hide a call can still do it.
const ESCAPES = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", v: "\v", 0: "\0", "\n": "" };
const BEFORE_REGEX = /^(return|typeof|case|in|of|delete|void|throw|new|else|do|await|yield|instanceof)$/;
const HEADS = /^(if|while|for|with)$/; // a statement follows their ( … ), so a / there starts a pattern
const MADE_UP = new Set(["eval", "Function", "constructor", "globalThis"]); // ways to a tool that no name here shows

const PLAINLY = 'call it directly, as tools.exec_command({ cmd, workdir: "<folder>" }), with workdir, shell and tty written out as plain values or left out';
class Unreadable extends Error {
  constructor(how = PLAINLY) { super(how); }
}

// [{ kind: "name" | "number" | "text" | "mark", value }]. A text is a string without ${…}; the code in a ${…} stands in
// brackets.
function tokensOf(source) {
  const src = source.replace(/\r\n?/g, "\n");
  const out = [];
  const heads = []; // for each open bracket, whether it is the ( … ) of an if, while, for or with
  let afterHead = false; // whether the last bracket closed was one
  let i = 0;
  const add = (kind, value) => out.push({ kind, value });
  const until = (mark, from) => {
    const at = src.indexOf(mark, from);
    if (at < 0) throw new Unreadable();
    return at + mark.length;
  };
  const escaped = () => { // at a backslash
    const [all, hex, wide, long] = /^\\(?:x([\da-f]{2})|u([\da-f]{4})|u\{([\da-f]{1,5})\})/i.exec(src.slice(i, i + 12)) ?? [];
    i += all?.length ?? 2;
    return all ? String.fromCodePoint(parseInt(hex ?? wide ?? long, 16)) : ESCAPES[src[i - 1]] ?? src[i - 1];
  };
  const quoted = (end) => {
    let text = "";
    let whole = true;
    for (i++; src[i] !== end;) {
      if (i >= src.length || (src[i] === "\n" && end !== "`")) throw new Unreadable();
      if (src[i] === "\\") text += escaped();
      else if (end === "`" && src.startsWith("${", i)) {
        whole = false;
        add("mark", "(");
        i += 2;
        code("}");
        add("mark", ")");
      } else text += src[i++];
    }
    i++;
    if (whole) add("text", text);
    else add("mark", "`");
  };
  const regex = () => {
    let set = false;
    for (i++; set || src[i] !== "/"; i++) {
      if (i >= src.length || src[i] === "\n") throw new Unreadable();
      if (src[i] === "\\") i++;
      else if (src[i] === "[") set = true;
      else if (src[i] === "]") set = false;
    }
    i++;
    add("mark", "/");
  };
  const slash = () => {
    const last = out.at(-1);
    if (isMark(last, "}")) throw new Unreadable("write no / right after a }: it can be a division or a pattern");
    if (!last || (isMark(last, ")") && afterHead) || (last.kind === "mark" && !/^[)\]`/]$/.test(last.value)) || (last.kind === "name" && BEFORE_REGEX.test(last.value))) return regex();
    add("mark", "/");
    i++;
  };
  function code(end) { // up to the bracket that closes it, or to the end of the script
    let depth = 0;
    while (i < src.length) {
      const c = src[i];
      if (depth === 0 && c === end) { i++; return; }
      const [name] = /^[\p{ID_Start}$_][\p{ID_Continue}$\u200c\u200d]*/u.exec(src.slice(i, i + 200)) ?? [];
      const [number] = /^\d[\w.]*/.exec(src.slice(i, i + 200)) ?? [];
      if (/\s/.test(c)) i++;
      else if (src.startsWith("//", i)) i = src.includes("\n", i) ? until("\n", i) : src.length;
      else if (src.startsWith("/*", i)) i = until("*/", i + 2);
      else if (/["'`]/.test(c)) quoted(c);
      else if (c === "/") slash();
      else if (c === "\\") throw new Unreadable(); // a name written with escapes
      else if (name || number) { add(name ? "name" : "number", name ?? number); i += (name ?? number).length; }
      else {
        const long = ["...", "?."].find((mark) => src.startsWith(mark, i));
        if (OPENS.test(c)) {
          depth++;
          const [before, word] = [out.at(-2), out.at(-1)];
          heads.push(c === "(" && word?.kind === "name" && (HEADS.test(word.value) ? !isMark(before, ".") : word.value === "await" && before?.value === "for"));
        }
        if (CLOSES.test(c)) {
          depth--;
          afterHead = heads.pop() ?? false;
        }
        if (long !== "?." || !/[([]/.test(src[i + 2] ?? "")) add("mark", long === "?." ? "." : long ?? c); // f?.(x) is f(x)
        i += (long ?? c).length;
      }
    }
    if (end) throw new Unreadable();
  }
  code(null);
  return out;
}

const OPENS = /^[{([]$/;
const CLOSES = /^[})\]]$/;
const isMark = (token, ...values) => token?.kind === "mark" && values.includes(token.value);

// The tokens of a value that starts at tokens[at], up to the , or } after it.
function valueAt(tokens, at) {
  let depth = 0;
  let end = at;
  for (; end < tokens.length && (depth > 0 || !isMark(tokens[end], ",", "}")); end++) {
    if (tokens[end].kind === "mark") depth += OPENS.test(tokens[end].value) ? 1 : CLOSES.test(tokens[end].value) ? -1 : 0;
  }
  return tokens.slice(at, end);
}

// What an option of the call says, when it is one plain value: a text, true, false or undefined.
function plain([only, ...more]) {
  if (only?.kind === "text" && !more.length) return only.value;
  if (only?.kind === "name" && !more.length && /^(true|false|undefined)$/.test(only.value)) return { true: true, false: false }[only.value];
  throw new Unreadable();
}

// The { … } that starts at tokens[at], as { cmd, workdir, shell, tty }; cmd is null when the script makes it up.
function argumentOf(tokens, at) {
  const call = { cmd: null };
  let i = at + 1;
  while (!isMark(tokens[i], "}")) {
    const key = tokens[i++];
    if (!["name", "text"].includes(key?.kind) || key.value === "__proto__") throw new Unreadable(); // ...more, [made up]
    if (!isMark(tokens[i], ":", ",", "}")) throw new Unreadable();
    const value = isMark(tokens[i], ":") ? valueAt(tokens, i + 1) : [key]; // { cmd } alone names a variable
    if (isMark(tokens[i], ":")) i += 1 + value.length;
    if (key.value === "cmd") call.cmd = value.length === 1 && value[0].kind === "text" && value[0] !== key ? value[0].value : null;
    else if (["workdir", "shell", "tty"].includes(key.value)) call[key.value] = plain(value);
    if (isMark(tokens[i], ",")) i++;
  }
  if (!isMark(tokens[i + 1], ")", ",")) throw new Unreadable();
  return call;
}

// { calls }: every shell call the script can make. { how }: it cannot be read, and how to write it.
export function shellCallsOf(source) {
  try {
    const tokens = tokensOf(source);
    const calls = [];
    tokens.forEach(({ kind, value }, i) => {
      if (kind !== "name") return;
      if (MADE_UP.has(value)) throw new Unreadable();
      if (value === "tools" && !(isMark(tokens[i + 1], ".") && tokens[i + 2]?.kind === "name")) throw new Unreadable();
      if (value !== "exec_command") return;
      if (tokens[i - 2]?.value !== "tools" || !isMark(tokens[i + 1], "(") || !isMark(tokens[i + 2], "{")) throw new Unreadable();
      calls.push(argumentOf(tokens, i + 2));
    });
    return { calls };
  } catch (e) {
    if (e instanceof Unreadable) return { how: e.message };
    throw e;
  }
}
