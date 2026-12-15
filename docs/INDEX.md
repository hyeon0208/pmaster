# 문서 색인

<!-- pmaster:docs-index -->

`npm run docs:index`가 문서마다 제목과 description을 모아 만든다. 손으로 고치지 않는다.

## 주제 문서 (지금 어떻게 동작하나)

| 문서 | 언제 읽나 |
|---|---|
| [자율 작업 (/pmx-auto)](topics/autonomous-work.md) | Read when changing autonomous work (/pmx-auto): the runner, its merge gate, reviewers, frozen tools, hooks or report. |

## 결정 기록 (왜 그렇게 골랐나)

| 문서 | 언제 읽나 |
|---|---|
| [0001 리뷰 기록 파일 이름은 cross-review.md 그대로 둔다](adr/0001-review-record-file-name.md) | Read when you wonder why reviews are still recorded in cross-review.md, or want to rename it. |
| [0002 자율 작업의 머지 검토자 수는 사람이 승인한 범위에서 정한다](adr/0002-autonomous-review-count-from-range.md) | Read when you wonder why autonomous work no longer needs three or five reviewers to merge, or want to change the reviewer count rule. |
| [0003 문서를 읽었는지는 세션 대화 기록으로 판단한다](adr/0003-docs-read-from-transcript.md) | Read when you wonder why the docs guard reads the Claude Code transcript instead of keeping its own read records, or when Claude Code's transcript format changes. |
| [0004 같은 실패 연속 횟수는 verify 증거에서 센다](adr/0004-same-failure-count-from-evidence.md) | Read when you wonder why the same-failure STOP is counted from .pmaster/evidence results and not from attempts.json or the mistake log, or want to change how it is counted. |
