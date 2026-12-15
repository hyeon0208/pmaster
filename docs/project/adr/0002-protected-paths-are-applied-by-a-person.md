# 0002. Protected paths are changed through patches a person applies

- Status: accepted (agent-flow, #3). Superseded by 0007 (`docs/adr/0007-protected-patch-button-approval.md`): the person may also approve with a button and the agent applies that exact patch once.

## Context

The checks (`scripts/`, `.githooks/`, `.github/`, `.claude/`, `workflow.*.json`) decide whether the agent's work is done. If the agent could edit them, it could make a failing change pass.

## Decision

The guard hook blocks agent writes to protected paths. The agent prepares a patch; a person reads it and applies it with `! git apply`. CODEOWNERS and CI enforce the same rule on pull requests.

## Consequences

- Changes to checks take one extra human step.
- The guard reads commands as text, so code that writes files gets past it; CODEOWNERS, branch protection and CI are the enforcing layers.
