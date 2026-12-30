// docker-stop-guard (T-260): a session of autonomous work does not stop or delete containers, volumes, images and networks
// that are not its own. The commands are strings for the guard only, and scripts/dev-up runs with a fake docker and a fake
// lsof: no test here calls the real Docker or looks at a real port.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { checkBash } from "../lib/guard.mjs";
import { tempDir } from "./temp-dir.mjs";
import { fakeBin } from "./verify-helpers.mjs";

for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_") || k === "PMX_NAME_SUFFIX") delete process.env[k];

const repo = path.join(import.meta.dirname, "..", "..");
const GUARD = path.join(repo, "scripts", "lib", "guard.mjs");
const DEV_UP = path.join(repo, "scripts", "dev-up");
const cfg = { git: { autoCommit: true, autoPush: false } };
const hash = (dir) => createHash("sha1").update(realpathSync(dir)).digest("hex").slice(0, 8);

const root = path.join(tempDir("dsg-"), "t1");
mkdirSync(root);
const own = `pmx-t1-${hash(root)}`;
const judge = (command, { at = root, auto = true } = {}) => checkBash(command, { root: at, cwd: at, cfg, auto, others: [] });
const blocked = (commands, opts) => { for (const c of commands) assert.match(judge(c, opts) ?? "passed", /own containers/, c); };
const passes = (commands, opts) => { for (const c of commands) assert.equal(judge(c, opts), null, c); };

test("docker-stops-others: what stops or deletes anything else is blocked in an autonomous session only", () => {
  const stops = [
    "docker rm -f saju-db", "docker stop saju-db", "docker kill -s KILL saju-db", "docker restart saju-db", "docker pause saju-db", "docker rename saju-db x", "docker rmi postgres:18",
    "docker container rm saju-db", "docker container remove -f saju-db", "docker container stop saju-db", "docker volume rm saju_pgdata", "docker volume remove saju_pgdata",
    "docker image rm postgres:18", "docker image remove postgres:18", "docker network rm saju_default", "docker network disconnect saju_default saju-db",
    "docker system prune -af --volumes", "docker container prune -f", "docker volume prune -f", "docker image prune", "docker network prune", "docker builder prune", "docker buildx prune",
    "docker stack rm saju", "docker stack down saju", "docker stack deploy -c x.yaml saju", "docker service rm web", "docker service scale web=0", "docker service update web", "docker swarm leave --force",
    "docker node rm n1", "docker secret rm s", "docker config rm c", "docker plugin rm p", "docker plugin disable p", "docker buildx rm b",
    "docker desktop stop", "docker desktop restart", "killall Docker", "pkill -f docker", "pkill -9 com.docker.backend", `osascript -e 'quit app "Docker"'`, `osascript -e 'tell application "Docker Desktop" to quit'`,
    "systemctl stop docker", "sudo systemctl restart docker.service", "service docker stop", "launchctl kill SIGTERM system/com.docker.socket",
    "docker $CMD saju-db", "docker compose $CMD", "docker --context x $CMD saju-db", "docker --debug $CMD saju-db", "docker compose -f x.yaml $CMD", "docker-compose $CMD",
    "docker --context x rm saju-db", "docker -H tcp://x stop saju-db", "/usr/local/bin/docker rm saju-db", "sudo docker rm saju-db", "timeout 5 docker stop saju-db", "docker ps -aq | xargs docker rm -f", "echo saju-db | xargs docker",
    "bash -c 'docker rm -f saju-db'", "(docker stop saju-db)", "if true; then docker stop saju-db; fi", "cd /tmp && docker volume rm saju_pgdata", "echo $(docker rm saju-db)",
  ];
  blocked(stops);
  passes(stops, { auto: false });
  passes([
    "docker ps -a", "docker logs --tail 5 saju-db", "docker inspect saju-db", "docker exec db rm -rf /tmp/x", "docker build -t app .", "docker pull postgres:18", "docker run --rm alpine rm x", "docker volume ls",
    "docker image ls", "docker network inspect x", "docker system df", "docker stack ls", "docker service logs web", "docker desktop status", "docker --context x ps", "docker start saju-db",
    "pkill -f vite", "killall node", "systemctl status docker", `osascript -e 'display notification "docker"'`, "grep -rn 'docker rm' docs", "git log --grep 'docker stop'",
  ]);
});

test("docker-own-compose: compose passes with the session's own name before its command, and nowhere else", () => {
  passes([
    `docker compose -p ${own} down`, `docker compose -p ${own} stop`, `docker compose -p ${own} up -d --build`, `docker compose -p${own} down`, `docker compose --project-name=${own} down --remove-orphans`,
    `docker-compose -p ${own} down`, `docker compose -f x.yaml -p ${own} down -t 5`, `docker compose -p ${own} run -p 8080:80 web`, `docker compose -p ${own} run -v x:/x web`, `docker compose -p ${own} rm -fsv`,
    "docker compose -f $FILE ps", "docker --context $CTX compose --env-file $X logs", "docker compose ps", "docker compose logs -f web", "docker compose config", "docker compose build", "docker compose exec db down", "docker-compose ps", "docker compose version",
  ]);
  blocked([
    ...["down", "stop", "kill", "rm -f", "restart", "pause", "scale web=0", "up -d", "create", "run web", "watch"].flatMap((c) => [`docker compose ${c}`, `docker-compose ${c}`, `docker compose -p saju ${c}`]),
    `docker compose -p ${own} -p saju down`, `docker compose run -p ${own} web`, `COMPOSE_PROJECT_NAME=${own} docker compose down`, "docker compose -f x.yaml --profile dev down", `docker compose -p ${own}$X down`,
    ...["-v", "-vt 5", "--volumes", "--volumes=true", "--rmi all", "--rmi=local"].map((o) => `docker compose -p ${own} down ${o}`),
  ]);
});

test("docker-own-names: what is named after the session can go, one name of another cannot", () => {
  passes([
    `docker rm -f ${own}-pg`, `docker rm -f ${own}-pg ${own}-web`, `docker stop -t 10 ${own}-pg`, `docker stop --time=10 ${own}-pg`, `docker kill -s KILL ${own}-pg`, `docker volume rm ${own}_pgdata`,
    `docker network rm ${own}_default`, `docker rmi ${own}-web:latest`, `docker container rm ${own}`, `docker rename ${own}-a ${own}-b`,
  ]);
  blocked([
    `docker rm -f ${own}-pg saju-db`, `docker volume rm ${own}_pgdata saju_pgdata`, "docker rm -f", `docker rm ${own}-$X`, "docker rm -f $(docker ps -aq)", `docker rm ${own}-pg $X`, `docker rm "${own}-{a,b}"`,
    `docker rename saju-db ${own}-db`, `docker rm ${own}x`, "docker rm pmx-t1-pg", "docker rm pmx-t1", "docker rm pmx-t2-00000000-pg", `echo saju-db | xargs docker rm ${own}-pg`,
  ]);
  const upper = path.join(tempDir("dsg-"), "T-1");
  mkdirSync(upper);
  passes([`docker compose -p pmx-t-1-${hash(upper)} down`, `docker volume rm pmx-t-1-${hash(upper)}_pgdata`, `docker rm -f pmx-T-1-${hash(upper)}-pg`], { at: upper });
});

// The guard as the hook runs it.
const hook = (dir, command, env = {}) => spawnSync(process.execPath, [GUARD], {
  input: JSON.stringify({ tool_name: "Bash", tool_input: { command }, cwd: dir }), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: dir, ...env },
});
// scripts/dev-up with a docker that only writes down how it was called, and an lsof that knows one process.
function devUp(dir, args, { env = {}, listener = "" } = {}) {
  const calls = path.join(tempDir("dsg-calls-"), "calls");
  writeFileSync(calls, "");
  const PATH = fakeBin({ docker: `echo "$*" >> "${calls}"`, lsof: `echo "${listener}"` });
  const r = spawnSync(DEV_UP, ["--root", dir, ...args], { encoding: "utf8", env: { ...process.env, PATH, ...env } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return readFileSync(calls, "utf8");
}
function worktree(name) {
  const main = tempDir("dsg-repo-");
  const g = (...a) => assert.equal(spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...a], { cwd: main, encoding: "utf8" }).status, 0, a.join(" "));
  g("init", "-q", "-b", "main");
  g("commit", "-q", "--allow-empty", "-m", "x");
  const dir = path.join(tempDir("dsg-wt-"), name);
  g("worktree", "add", "-q", "-b", "task", dir);
  return dir;
}

test("docker-session-hook: the hook blocks by the run's environment and names what scripts/dev-up names", () => {
  for (const [name, suffix, role] of [["T-1", "", "leader"], ["t1", "", "leader"], ["project", "0a1b2c3d", "reviewer"]]) {
    const dir = worktree(name);
    const env = { PMX_NAME_SUFFIX: suffix };
    const auto = { ...env, PMX_AUTO_RUN: "20261231-000000", PMX_AUTO_ROLE: role };
    const container = devUp(dir, ["--down"], { env }).match(/^rm -f (\S+)$/m)[1];
    writeFileSync(path.join(dir, "compose.yaml"), "# scripts/compose-deploy\n");
    const project = devUp(dir, ["--down"], { env }).match(/^compose -p (\S+) down$/m)[1];
    const no = hook(dir, "docker volume rm saju_pgdata", auto);
    assert.equal(no.status, 2, no.stderr);
    const told = no.stderr.match(/docker compose -p \S+ down/)?.[0];
    assert.equal(told, `docker compose -p ${project} down`);
    for (const c of [told, `docker rm -f ${container}`]) assert.equal(hook(dir, c, auto).status, 0, c);
    assert.equal(hook(dir, "docker volume rm saju_pgdata", env).status, 0, "a person's session");
  }
});

test("docker-dev-up: scripts/dev-up touches its own folder only", async () => {
  const other = tempDir("dsg-other-");
  passes(["scripts/dev-up", "scripts/dev-up --down", "scripts/dev-up --root examples/x --down", `bash scripts/dev-up --root ${root}`, "cd scripts && ./dev-up --down"]);
  const others = [`scripts/dev-up --root ${other} --down`, `bash scripts/dev-up --down --root ${other}`, `${other}/scripts/dev-up --down`, `cd ${other} && scripts/dev-up --down`, "scripts/compose-deploy", "bash scripts/compose-deploy --root ."];
  blocked(others);
  passes(others, { auto: false });

  const dir = worktree("t1");
  const service = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" });
  try {
    const ended = new Promise((ok) => service.once("exit", () => ok("ended")));
    devUp(dir, ["--down"], { listener: service.pid });
    assert.equal(await Promise.race([ended, new Promise((ok) => setTimeout(ok, 1500, "alive"))]), "alive", "nothing was started here, so what listens is another service");
    // What this folder did start is still stopped by its saved port.
    mkdirSync(path.join(dir, ".pmaster/state/dev-up"), { recursive: true });
    writeFileSync(path.join(dir, ".pmaster/state/dev-up/ports"), "SAVED_PGPORT=20001\nSAVED_APP_PORT=20002\n");
    devUp(dir, ["--down"], { listener: service.pid });
    assert.equal(await ended, "ended");
  } finally {
    service.kill("SIGKILL");
  }
});
