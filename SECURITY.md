# Security

## Reporting a vulnerability

Please do not open a public issue for a security problem. Use GitHub's private reporting instead: open the repository's **Security** tab and choose **Report a vulnerability**. Only the maintainers see the report.

Include what you found, how to reproduce it, and what it lets someone do. You will get an answer in the report thread.

## Scope

pmaster is a template and a set of local scripts. Reports that matter most:

- a way for the agent to change protected paths or bypass `scripts/verify` without a person noticing (see "Limits" in the README for known gaps),
- secrets reaching a commit despite the git hooks and the CI scan,
- a script in `scripts/` that runs untrusted input as code.

The known limits listed in the README are not vulnerabilities by themselves.
