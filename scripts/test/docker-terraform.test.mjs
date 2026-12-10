// docker-terraform success criteria (intent/docker-terraform/plan.md). The live `docker compose up` test (criterion 1)
// builds images and takes minutes, so it runs only with PMX_DOCKER_E2E=1; the others need neither Docker nor Terraform.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { normalize } from "../lib/install/answers.mjs";
import { planFiles } from "../lib/install/install.mjs";
import { fakeBin, lastResult, tempProject, verify } from "./verify-helpers.mjs";

// A docker that is not installed, placed first on PATH so it hides a real one (CI has /usr/bin/docker).
const noDocker = () => fakeBin({ docker: "echo 'docker: command not found' >&2; exit 127" });

const repo = path.join(import.meta.dirname, "..", "..");
const read = (f) => readFileSync(path.join(repo, f), "utf8");
const answers = (extra) => normalize({ name: "shop", githubOwner: "someone", ...extra }).answers;
const text = (files, f) => files.get(f)?.data.toString("utf8");

test("criterion 1: a project with a backend gets compose files for its stack", () => {
  const vite = planFiles(answers({}));
  for (const f of ["compose.yaml", "compose.override.yaml", "backend/Dockerfile", "frontend/Dockerfile", "frontend/nginx.conf"]) {
    assert.ok(vite.has(f), `${f} is copied`);
  }
  const base = text(vite, "compose.yaml");
  assert.match(base, /^ {2}frontend:$/m, "the frontend service stays, without its marker");
  assert.doesNotMatch(base, /pmx-init:/);
  assert.match(base, /POSTGRES_DB: shop\b/, "the database is named after the project");
  assert.match(base, /jdbc:postgresql:\/\/db:5432\/shop\b/);

  const next = planFiles(answers({ frontend: "nextjs" }));
  assert.ok(next.has("frontend/Dockerfile"));
  assert.match(text(next, "frontend/Dockerfile"), /next build/);

  const apiOnly = planFiles(answers({ frontend: "none" }));
  for (const f of ["compose.yaml", "compose.override.yaml"]) {
    assert.ok(apiOnly.has(f));
    assert.doesNotMatch(text(apiOnly, f), /frontend/, `${f} has no frontend service without a frontend`);
    assert.match(text(apiOnly, f), /[^\n]\n$/, `${f} ends with one newline`);
  }

  const webOnly = planFiles(answers({ backend: "none" }));
  assert.ok(!webOnly.has("compose.yaml") && !webOnly.has("compose.override.yaml"), "no compose without a backend");
});

test("criterion 2: deploy settings hold no development settings", () => {
  const base = read("compose.yaml").replace(/#.*$/gm, "");
  assert.doesNotMatch(base, /^\s*volumes:\s*\n\s*- \.\//m, "no source mounts");
  assert.doesNotMatch(base, /5005|jdwp|target: dev|\.env\.example/, "no debug port, dev stage or example values");
  assert.doesNotMatch(base, /- "\$\{PGPORT/, "the database port is not published");
  const deploy = read("scripts/compose-deploy").replace(/^\s*#.*$/gm, "");
  assert.match(deploy, /docker compose -f compose\.yaml up -d/);
  assert.doesNotMatch(deploy, /override|-f compose\.yaml\s+-f/, "only compose.yaml");
  const tmp = mkdtempSync(path.join(tmpdir(), "pmx-deploy-config-"));
  writeFileSync(path.join(tmp, "compose.yaml"), read("compose.yaml"));
  writeFileSync(path.join(tmp, "compose.override.yaml"), read("compose.override.yaml"));
  writeFileSync(path.join(tmp, ".env"), "");
  const r = spawnSync("docker", ["compose", "-f", "compose.yaml", "config", "--no-interpolate"], { cwd: tmp, encoding: "utf8" });
  if (r.status === 0) assert.doesNotMatch(r.stdout, /5005|\.env\.example/, "the resolved deploy config has no dev settings");
});

test("criterion 2: development ports are open only on this computer", () => {
  const ports = read("compose.override.yaml").split("\n").filter((l) => /^\s*- "[^"]*:\d+"\s*$/.test(l));
  assert.ok(ports.some((l) => l.includes("5432")) && ports.some((l) => l.includes("5005")), "database and debug ports are listed");
  for (const l of ports) assert.match(l, /- "127\.0\.0\.1:/, `bound to localhost: ${l.trim()}`);
});

test("criterion 3: verify reaches a verdict without Docker", () => {
  const dir = tempProject({ "compose.yaml": read("compose.yaml"), "compose.override.yaml": read("compose.override.yaml") });
  const PATH = noDocker();
  assert.notEqual(spawnSync("sh", ["-c", "docker info"], { env: { PATH } }).status, 0, "docker does not work on the test PATH");
  const r = verify(dir, "--all", { PATH });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(lastResult(dir).verdict, "VERIFIED");
});

test("criterion 3: dev-up without Docker stops with a hint instead of hanging", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-devup-nodocker-"));
  writeFileSync(path.join(dir, "compose.yaml"), read("compose.yaml"));
  const r = spawnSync("bash", [path.join(repo, "scripts", "dev-up"), "--root", dir], { encoding: "utf8", env: { ...process.env, PATH: noDocker() }, timeout: 30000 });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Docker/);
});

const tfFiles = (dir) => readdirSync(path.join(repo, dir)).filter((f) => f.endsWith(".tf")).sort();

test("criterion 4: dev and prod differ only in tfvars and backend.hcl values", () => {
  const dev = tfFiles("infra/environments/dev"), prod = tfFiles("infra/environments/prod");
  assert.deepEqual(dev, ["backend.tf", "main.tf", "outputs.tf", "variables.tf", "versions.tf"]);
  assert.deepEqual(prod, dev);
  for (const f of dev) assert.equal(read(`infra/environments/prod/${f}`), read(`infra/environments/dev/${f}`), `${f} is the same`);
  for (const env of ["dev", "prod"]) {
    assert.match(read(`infra/environments/${env}/terraform.tfvars`), new RegExp(`environment\\s*=\\s*"${env}"`));
    assert.match(read(`infra/environments/${env}/backend.hcl`), new RegExp(`key\\s*=\\s*"${env}/`), "state is kept per environment");
  }
  assert.match(read("infra/environments/dev/backend.tf"), /backend "s3" \{\}/, "backend settings come from backend.hcl");
  const ignored = spawnSync("git", ["check-ignore", "-q", "infra/environments/dev/terraform.tfvars"], { cwd: repo });
  assert.equal(ignored.status, 1, "terraform.tfvars is tracked so new projects get it");
});

const SECRET_VALUE = /(password|secret|token|api[_-]?key|private[_-]?key)\w*["']?\s*[:=]\s*["']?(?!\$\{)[^\s"'#]+/i;

test("criterion 5: compose and Terraform files hold no secret values", () => {
  const files = ["compose.yaml", "compose.override.yaml"];
  const walk = (d) => readdirSync(path.join(repo, d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (e.name === ".terraform" ? [] : walk(`${d}/${e.name}`)) : [`${d}/${e.name}`]);
  files.push(...walk("infra").filter((f) => /\.(tf|tfvars|hcl)$/.test(f)));
  for (const f of files) {
    for (const line of read(f).split("\n")) {
      if (/^\s*#/.test(line) || /_secret_id|secret_ids|^\s*[A-Z_]+\s*=\s*"[a-z0-9-]+-(dev|prod)-[a-z-]+"$/.test(line)) continue;
      assert.doesNotMatch(line, SECRET_VALUE, `${f}: ${line.trim()}`);
    }
  }
  assert.doesNotMatch(read("compose.yaml"), /^\s*-?\s*POSTGRES_PASSWORD|DATABASE_PASSWORD/m, "credentials come from .env");
  assert.doesNotMatch(read("infra/modules/app/variables.tf"), /variable "secret_ids"[^}]*default/s, "no default for secret references");
  // The checker itself catches a planted value.
  assert.match("POSTGRES_PASSWORD: hunter2", SECRET_VALUE);
  assert.match('db_password = "hunter2"', SECRET_VALUE);
});

test("criterion 1 (live): one `docker compose up` starts backend, frontend and database", { skip: process.env.PMX_DOCKER_E2E !== "1" && "set PMX_DOCKER_E2E=1 (needs Docker, builds images)", timeout: 1500000 }, async () => {
  for (const [i, frontend] of ["react-vite", "nextjs"].entries()) {
    // Own ports per run: fetch keeps connections alive, and the previous project's socket is gone.
    const port = (base) => String(base + i * 10);
    const dir = mkdtempSync(path.join(tmpdir(), `pmx-compose-${frontend}-`));
    for (const [f, { data }] of planFiles(answers({ frontend }))) {
      mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      writeFileSync(path.join(dir, f), data);
    }
    const env = { ...process.env, APP_PORT: port(38080), WEB_PORT: port(33000), PGPORT: port(35432), DEBUG_PORT: port(35005) };
    const dc = (...args) => spawnSync("docker", ["compose", "-p", `pmx-e2e-${frontend}`, ...args], { cwd: dir, env, encoding: "utf8", timeout: 1200000 });
    try {
      const up = dc("up", "-d", "--build", "--wait");
      assert.equal(up.status, 0, up.stdout + up.stderr);
      const api = await fetch(`http://localhost:${port(38080)}/api/v1/health`);
      assert.equal(api.status, 200);
      const web = await fetch(`http://localhost:${port(33000)}/`);
      assert.equal(web.status, 200, `${frontend} page`);
    } finally {
      dc("down", "-v");
    }
  }
});
