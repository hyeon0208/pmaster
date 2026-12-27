# 멈추기 전 검사가 오래 걸려도 확인 없이 멈추지 않게 하기 (stop-hook-slow-verify) intent

- 상태: 승인됨 (2026-12-28, 자율 작업)
- 종류: 버그 (TASKS.md T-211, T-209의 검토에서 찾음)

## 무엇이 잘못됐나

작업이 In Progress이면 에이전트가 멈출 때마다 Stop hook이 `scripts/verify`를 돌리고, VERIFIED가 아니면 멈춤을 막는다. 그런데 Claude Code는 이 hook을 20분만 기다린다(`.claude/settings.json`의 `timeout: 1200`). verify가 더 걸리면 hook이 답하기 전에 끊기고, Claude Code 문서에 따르면 끊긴 hook은 "판단 없음"으로 친다. 그러면 VERIFIED가 아닌데도 막히지 않고, 기록도 남지 않는다. T-209로 검사 하나가 40분까지 걸릴 수 있으므로 실제로 생길 수 있다.

- 생기는 곳: CI가 판정하지 않는 프로젝트. 기본 설정(`git.autoCommit`·`autoPush`가 false)이 여기에 든다. 하위 프로젝트의 작업도 같다.
- 생기지 않는 곳: CI가 PR을 판정하는 프로젝트(pmaster 자신 포함). Stop hook이 verify를 돌리지 않는다.

## 고침

1. **hook이 먼저 끊는다.** Claude Code가 hook을 끊기 1분 전(지금 설정으로 시작하고 19분)이 되면 verify와 그것이 띄운 프로세스를 모두 끝내고(SIGTERM, 잠시 뒤 SIGKILL) 멈춤을 막는다. 알리는 글에는 돌던 검사와 다음 할 일을 적는다.
   - 돌릴 명령을 그대로(`--root`, 자율 작업이면 고정 복사본의 경로 포함)
   - 배경에서 돌리고 그 제한 시간도 늘리라는 것(배경 명령도 보통 10분에 끊김)
   - 턴을 끝내지 말고 끝날 때까지 기다리라는 것(턴을 끝내면 이 hook이 또 돎)
2. **이미 확인한 내용은 다시 돌리지 않는다.** verify가 VERIFIED를 내면 검사한 내용의 해시를 `.pmaster/state/last-verified.json`에 함께 적고, hook은 지금 것과 같으면 verify 없이 멈춤을 허락한다. 이것이 없으면 1번 뒤에 멈출 때마다 다시 19분이 걸리고 다시 막힌다.
   - 해시는 저장소의 모든 파일(커밋했든 안 했든, 무시 파일과 기능의 progress.md 빼고)의 내용, 실행 권한, 링크가 가리키는 곳, 하위 저장소의 커밋과 파일로 만든다(`last-verified.mjs`의 `contentNow`).
   - 가장 최근 판정만 센다. 뒤의 verify가 VERIFIED가 아니면 앞의 기록을 지운다.
   - verify의 시작과 끝에 재서 같을 때만 적는다. 도는 중에 바뀐 내용은 검사한 것이 아니다.
   - 커밋(HEAD), 견준 기준(merge-base)과 판정한 verify의 위치도 적고, hook이 구한 것과 모두 같을 때만 인정한다. verify는 커밋도 검사하므로 VERIFIED 뒤에 커밋하면 다시 돌린다. `--base`나 `GITHUB_BASE_REF`로 기준을 바꾼 것, 자율 작업에서 작업 폴더의 verify가 낸 것은 인정하지 않는다.
   - 해시를 구하지 못했거나 파일이 옛 형식이거나 깨졌으면 지금처럼 verify를 돌린다.
3. 시간 때문에 막은 것도 `maxIterations`에 센다. 다 쓰고 허락할 때는 기록에 "시간 안에 끝나지 않음"과 돌던 검사를 남긴다.

## 알고 받아들이는 것

- verify를 직접 돌리지 않고 계속 멈추려 하면 `maxIterations`번(기본 3) 막은 뒤 지금처럼 허락하고 기록한다. 그때까지 최대 76분(19분 네 번) 걸린다.
- 무시 파일(`.env`, `node_modules`)이나 환경(도구 버전, 외부 서비스)만 바뀐 것은 해시로 알 수 없다. 판정 에이전트와 `scripts/land`는 지금처럼 다시 돌린다.
- 자율 작업의 리더가 상태 파일을 흉내 내는 것까지 막지는 않는다. 머지는 실행기의 고정 검사가 따로 판정한다.
- 에이전트가 배경의 verify를 기다리지 않고 멈추면 hook의 verify와 함께 돌아 둘 다 느려진다. 그사이 배경의 것이 VERIFIED를 냈으면 hook은 끊은 뒤 그것을 인정한다.
- 에이전트가 직접 돌린 verify도 인정하므로, 그 실행의 환경 변수는 hook이 고르지 않는다. 승인된 기준이 "VERIFIED 뒤에는 다시 돌리지 않음"이라 느린 프로젝트로 좁히지 않고 CHANGELOG와 how-it-works에 적는다.
- 끝난 verify가 한 번도 없으면 허락한 멈춤이 `/pmx-status`에 "멈춤"으로 나오지 않는다(progress.md의 기록은 남음).
- 실제 Claude Code가 끊긴 hook 뒤에 멈춤을 허락하는지는 문서로만 보았다. 고친 hook은 끊기기 전에 답하므로 그 동작에 기대지 않는다.

## 범위 밖

- `.claude/settings.json`의 제한 바꾸기: 자율 작업에서는 바꿀 수 없는 파일이고, 검사 하나가 40분까지 걸릴 수 있어 숫자를 늘려도 같은 구멍이 남는다.
- verify를 빠르게 하기

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- hook의 제한 (추정): `.claude/settings.json`의 Stop hook `timeout`에서 1분을 뺀 값(짧으면 절반). 사람이 설정을 바꾸면 따라간다. 설정에 없으면 Claude Code의 기본값 10분으로 본다

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음
