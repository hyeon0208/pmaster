// The computer's own notification when autonomous work ends or stops (auto-finish-notice, T-049): it reaches the person
// also when the Claude window is closed. Nothing to install: osascript on macOS, PowerShell on Windows; other systems
// get none. It never changes the run: a notifier that is missing, fails or hangs is ignored.
import { spawnSync } from "node:child_process";
import { openOnMain, summary, whyEnded } from "./report.mjs";
import { textOf } from "./text.mjs";

const MAC = ["-e", "on run a", "-e", 'display notification (item 2 of a) with title (item 1 of a) sound name "Glass"', "-e", "end run"];
const WINDOWS = "Add-Type -AssemblyName System.Windows.Forms, System.Drawing; $n = New-Object System.Windows.Forms.NotifyIcon; $n.Icon = [System.Drawing.SystemIcons]::Information; $n.Visible = $true; $n.ShowBalloonTip(10000, $env:PMX_NOTICE_TITLE, $env:PMX_NOTICE_BODY, 'Info'); Start-Sleep -Seconds 8; $n.Dispose()";

// The texts go in as arguments or environment, never into the script: a task's stop reason is not code.
export function notifyCommand(title, body, platform = process.platform) {
  if (platform === "darwin") return { cmd: "osascript", args: [...MAC, title, body], env: {} };
  if (platform === "win32") return { cmd: "powershell.exe", args: ["-NoProfile", "-NonInteractive", "-Command", WINDOWS], env: { PMX_NOTICE_TITLE: title, PMX_NOTICE_BODY: body } };
  return null;
}

// PMX_AUTO_HOME means a test's own state folder: its runs are not news for the person, unless the test asks for the
// notification (PMX_AUTO_NOTIFY=1).
export function notify(title, body, { spawn = spawnSync, platform = process.platform, env = process.env } = {}) {
  if (env.PMX_AUTO_HOME && env.PMX_AUTO_NOTIFY !== "1") return false;
  try {
    const c = notifyCommand(title, body, platform);
    return Boolean(c) && spawn(c.cmd, c.args, { stdio: "ignore", timeout: 20_000, windowsHide: true, env: { ...process.env, ...c.env } }).status === 0;
  } catch {
    return false;
  }
}

// What the notification says about an ended run.
export function notice(run) {
  const w = textOf(run.lang).notify;
  const left = (run.tasks ?? []).some((t) => t.status !== "merged" || openOnMain(t).length) || run.final?.failed;
  const title = run.status === "stopped" ? w.stopped : run.status === "failed" ? w.failed : left ? w.unfinished : w.done;
  return { title, body: [summary(run).split("\n")[1], whyEnded(run)].filter(Boolean).join("\n") };
}
