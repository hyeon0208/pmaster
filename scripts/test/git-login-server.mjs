// A git server over http on this computer that wants a login for everything, for the tests of what may log in (T-093).
// A process of its own: the runner under test waits for git in blocking calls. The login is made up.
import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:http";
import path from "node:path";

export const LOGIN = { user: "someone", password: "made-up" };
export const HEADER = `Basic ${Buffer.from(`${LOGIN.user}:${LOGIN.password}`).toString("base64")}`;

// Serves the bare repositories in a folder and prints its port.
function serve(folder) {
  const backend = path.join(execFileSync("git", ["--exec-path"], { encoding: "utf8" }).trim(), "git-http-backend");
  const server = createServer((req, res) => {
    if (req.headers.authorization !== HEADER) {
      req.resume();
      res.writeHead(401, { "WWW-Authenticate": 'Basic realm="git"' }).end();
      return;
    }
    const url = new URL(req.url, "http://localhost");
    const env = {
      PATH: process.env.PATH, GIT_PROJECT_ROOT: folder, GIT_HTTP_EXPORT_ALL: "1", GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null",
      REMOTE_USER: LOGIN.user, REQUEST_METHOD: req.method, PATH_INFO: url.pathname, QUERY_STRING: url.search.slice(1),
      CONTENT_TYPE: req.headers["content-type"] ?? "", HTTP_CONTENT_ENCODING: req.headers["content-encoding"] ?? "", GIT_PROTOCOL: req.headers["git-protocol"] ?? "",
    };
    const cgi = spawn(backend, { env, stdio: ["pipe", "pipe", "ignore"] });
    const parts = [];
    cgi.stdin.on("error", () => {});
    req.pipe(cgi.stdin);
    cgi.stdout.on("data", (d) => parts.push(d));
    cgi.on("close", () => {
      const all = Buffer.concat(parts);
      const end = all.indexOf("\r\n\r\n");
      const { Status = "200", ...headers } = Object.fromEntries(all.subarray(0, end).toString().split("\r\n").map((l) => l.split(/: (.*)/s)));
      res.writeHead(parseInt(Status, 10), headers).end(all.subarray(end + 4));
    });
  });
  server.listen(0, "127.0.0.1", () => console.log(server.address().port));
  process.stdin.on("end", () => process.exit()).resume(); // the test process is gone
}
if (process.argv[1] === import.meta.filename) serve(process.argv[2]);

// Starts it: { url, close }.
export async function loginServer(folder) {
  const child = spawn(process.execPath, [import.meta.filename, folder], { stdio: ["pipe", "pipe", "inherit"] });
  const port = await new Promise((resolve, reject) => {
    child.stdout.once("data", (d) => resolve(Number(d)));
    child.once("exit", (code) => reject(new Error(`the git server ended with ${code}`)));
  });
  return { url: `http://127.0.0.1:${port}`, close: () => child.kill() };
}
