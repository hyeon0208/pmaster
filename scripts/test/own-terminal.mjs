// Runs a command with a terminal of its own, the same way on macOS and Linux, for what only a person may do.
import { spawnSync } from "node:child_process";

// Keys are typed once what they answer is on the screen, as a person does: before the command listens, the terminal
// itself eats Ctrl+D.
const PTY = `
import fcntl, json, os, pty, signal, struct, sys, termios
signal.alarm(60)
steps = json.loads(sys.argv[1])
pid, fd = pty.fork()
if pid == 0:
    fcntl.ioctl(0, termios.TIOCSWINSZ, struct.pack("HHHH", 40, 100, 0, 0))
    os.execvp(sys.argv[2], sys.argv[2:])
seen = b""
while True:
    try:
        data = os.read(fd, 4096)
    except OSError:
        data = b""
    if not data:
        break
    seen += data
    sys.stdout.buffer.write(data)
    sys.stdout.flush()
    if steps and steps[0][0].encode() in seen:
        seen = b""
        os.write(fd, steps.pop(0)[1].encode())
sys.exit(os.waitstatus_to_exitcode(os.waitpid(pid, 0)[1]))
`;

export const outsideClaude = () => { const { CLAUDECODE: _, ...env } = process.env; return env; };

// steps: [what the screen says, keys]
export function inOwnTerminal(script, args, steps, { cwd, env = {} }) {
  return spawnSync("python3", ["-c", PTY, JSON.stringify(steps), script, ...args], { cwd, encoding: "utf8", timeout: 70_000, env: { ...outsideClaude(), ...env } });
}
