---
description: 검사의 복사본, 의존성 설치, 제한 시간, CI를 고치며 겪은 문제와 원인, 잰 수, 고칠 때와 시험을 쓸 때 지킬 것
---
# 검사의 복사본, 의존성, 시간, CI를 고치며 배운 점

지금 어떻게 움직이는지는 [구현 전 확인](../architecture/red-check.md), [검사 증명과 의존성 설치](../architecture/check-proof.md), [CI의 검사](../architecture/ci-checks.md)에 있다.

## 겪은 일

| 겪은 일 | 원인 | 바꾼 것 | 원본 기능 |
|---|---|---|---|
| 처음부터 통과하던 기준이 "맞게 실패함"이 됨 | 깊은 폴더에 `node_modules`가 없어 무엇이든 실패함. `npx`의 문구도 알아보지 못함 | 모든 폴더를 이어 주고 문구를 더함 | `red-nested-packages` |
| 다른 앱의 인증 파일과 로컬 DB가 임시 폴더에 놓임. 복사하는 동안 verify를 멈출 수 없음 | npm workspaces에서는 앱도 패키지로 이어짐. 복사가 verify 안에서 동기로 돎 | 모양과 이름으로 거르고 스크립트로 떼어 냄 | `red-copy-limit` |
| 증명이 끝나지 않고, 끊긴 실행이 거짓 PROVEN | 바로 아래 프로세스에만 SIGTERM. 종료 코드를 그대로 믿음 | 묶음째 끊고 끊긴 것은 증명이 아님 | `cut-with-children` |
| 설치가 멈추면 증명도 실행기도 끝없이 기다림 | 설치에 제한이 없었음. `spawnSync`의 `timeout`은 bash만 죽이고 npm은 남김 | 설치에도 제한 | `prove-deps-limit`, `deps-limit` |
| 아무것도 잡지 않는 검사가 PROVEN | 3번 경우에서만 설치가 실패함 | 설치 결과를 경우끼리 견줌 | `prove-install-failed` |
| 깨진 설치가 성공으로 보임 | 실패한 `cp`가 남긴 폴더 안에 다음 `cp`가 복사함 | 바로 지움 | `half-copied-deps` |
| 최종 점검만 `EACCES`로 실패, CI는 통과 | 고정 검사가 덮어쓴 읽기 전용 설정을 테스트의 복사본이 권한까지 물려받음 | `copyRepo`(`scripts/test/loaded-files.mjs`)가 쓰기 권한을 더함 | `read-only-copy` |
| 테스트가 진짜 codex를 불러 사용 한도를 씀 | PATH에 gitleaks의 폴더를 통째로 넣었는데 codex도 거기 있었음 | 필요한 도구만 링크한 폴더 | `codex-beside-gitleaks` |
| 전체 테스트가 20분에 끊겨 INCONCLUSIVE | 멈춘 것이 아니라 느림. 한 파일의 테스트는 하나씩 돎 | 긴 파일을 넷으로, 그래도 모자라 제한 40분 | `long-test-files`, `suite-time-limit` |
| guard의 "2초 안에 판단" 테스트가 바쁠 때 실패 | 실제 시간을 쟀음 | CPU 시간 | `suite-time-limit` |
| 바쁜 컴퓨터에서 실행기 테스트가 실패 | 끝나지 않는 실행을 끊으려던 15초가 정상 실행을 끊음 | 5분으로, 나머지는 시간이 아니라 일어난 일로 정함 | `main-ci-busy` |
| 임시 폴더 약 12만 7천 개(32GB) | 테스트 파일을 따로 돌리면 치우는 것이 없었음 | 프로세스마다 폴더 하나 | `test-temp-cleanup` |
| 막은 버그를 되살려도 테스트가 통과(11개 가운데 옛 테스트로 돌려 본 10개) | 테스트가 결과를 바꾸는 자리를 보지 않았음 | 테스트 6곳 | `test-gaps` |
| 같은 전체 검사가 로컬, judge, CI에서 세 번(28분) | 저마다 따로 판정함 | CI만 | `ci-judges` |
| CI가 같은 테스트를 두 번 돌리고, 네 대로 나눠도 195초에서 586초까지 고르지 않음 | 완료 기준이 같은 테스트를 또 부름. 이름순으로 나눔 | 결과를 다시 쓰고, 시간으로 나눔 | `ci-speed`, `ci-in-parts`, `ci-by-time` |
| 테스트만 지우는 되돌리기 PR이 CI를 통과 | 예외가 Claude Code 세션만 막았음 | CI에서는 예외 없음 | `revert-in-ci` |
| 리더가 받은 CI 로그에 원인이 없음 | `gh run view --log-failed`가 모든 단계를 주어 뒷정리 글로 끝남(실제 실패 4건 모두) | 마지막 오류 줄까지 자름 | `running-ci-logs` |
| land가 메시지를 못 찾거나 다른 작업의 메시지를 씀 | 스테이지된 것만 봄. 번호를 글자로 찾음 | 그 작업의 줄만 | `land-finished-message`, `land-in-progress-message` |

## 잰 수

- 복사: `node_modules` 542MB에 약 4초, 945MB(세 폴더)에 약 16초(macOS, APFS clone). copy-on-write가 없는 디스크(Linux)에서는 재지 못했다. 작은 파일 3만 개는 하나씩 8.6초, 여덟 개씩 2.8초, 목록 만들기 0.09초.
- 실제 workspaces에서 기준 6개의 구현 전 확인 38초(전에는 6초). 실패하거나 결과를 가져온 기준을 다시 돌리기 때문이다.
- 전체 테스트(11코어, 2026-12-27): 22분 39초, 디스크가 바쁘면 36분. 절반 넘게 운영체제가 프로세스와 파일을 다루는 시간이고, 메모리 디스크에서도 빨라지지 않았다.
- guard의 판단: 바쁠 때 실제 2.9초, CPU 0.8초 아래.
- CI(2026-12-22, 결과를 다시 쓰기 전): PR 하나에 약 8분 30초. 검토자들도 저마다 전체 검사를 돌려 컴퓨터가 느려졌다.
- CI(2026-12-28): 두 판정 작업이 19분과 24분, 그중 전체 테스트 16분 36초.
- 시간으로 나눈 뒤 main의 CI 6번(2026-12-31): 가장 늦은 대가 516~751초. 전의 586초보다 **빨라졌다고 볼 수 없다.** 그 사이 테스트도 늘었고, 같은 표로 고르게 나눠도 대마다 걸린 시간이 크게 다르다(한 실행 안에서 336초와 722초).
- 새 시간 표로 줄어드는 것은 30~60초(어림). 가장 긴 두 파일(`auto-resume-record` 437초, `auto-merged-early` 379초)은 한 대의 몫보다 짧아, 나눠도 빨라지지 않는다.
- CI의 시간으로 만든 표에서는 나눈 두 반쪽이 한 대에 놓일 수 있다(6번 가운데 3번). 표를 바꾸려면 반쪽을 떼어 놓는 코드나 그것을 보는 테스트부터 정한다.

## 고칠 때

- 같은 자리에서 치명적 지적이 되풀이되면 그 줄을 고치지 말고 방법을 바꾼다. `red-nested-packages`는 검토 11회차까지 갔고, 5회차까지의 치명적 지적은 거의 모두 복사본을 지금 폴더에 잇거나 이미 만든 결과를 가져와서 생겼다.
- "전보다 나빠지는 경우가 없다"고 적기 전에 실제 설치로 견준다. 이 말은 두 번 틀렸다.
- 실제 도구로 본다: Next.js의 거절 문구는 버전마다 다르고, npm은 원인 뒤에 사용법을 100줄쯤 낸다.
- 제한을 두기 전에 멈춘 것인지 느린 것인지 가린다. 멈춘 것은 CPU를 쓰지 않는다.
- 자율 작업의 실행기는 시작할 때의 코드로 돈다. 실행기만 고치면 도는 중인 실행에는 듣지 않는다.
- CI를 빠르게 하는 일은 머지된 뒤의 CI에서 다시 잰다. 결과를 만드는 파일을 바꾼 PR은 그 결과를 쓰지 않는다.
- `scripts/prove-check` 같은 진입점은 링크가 든 경로로도 불러 본다. 아무것도 하지 않고 0으로 끝난 적이 있다.

## 시험을 쓸 때

- 고친 규칙을 복사본에서 하나씩 망가뜨려 테스트가 실패하는지 본다. 제품 코드가 이미 맞으면 "먼저 실패"를 보일 수 없으므로 이 방법뿐이다.
- 지금 폴더를 바꾸면 안 되는 코드는, 앞뒤로 프로젝트의 모든 파일과 링크를 견주는 도우미로 시험한다.
- 고치기 전 코드에서 멈추지 말고 실패해야 red가 된다. 가짜 프로세스는 수십 초 뒤 스스로 끝나게 한다.
- 멈춘 복사는 `NODE_OPTIONS`로 정한 이름의 파일만 기다리게 해 흉내 낸다. 가짜 git보다 실제 경로를 더 많이 거친다.
- 시간으로 정하지 않는다. 정한다면 CPU 시간이나 넉넉한 값으로. 느린 컴퓨터는 `git`을 조금씩 늦춰 흉내 낸다.
- 테스트의 PATH에는 도구의 폴더를 통째로 넣지 않는다. node의 폴더에도 다른 도구가 있을 수 있다.
- 모든 테스트 파일은 `scripts/test/temp-dir.mjs`를 (도우미를 거쳐서라도) 불러온다. 강제로 끊긴 테스트가 남기는 것은 치우지 못한다.
- 테스트 파일에 `{ skip: … }` 같은 예시 글을 쓰면 [테스트 세기](../architecture/test-counting.md)가 건너뛴 테스트로 센다. `scripts/test/fixtures/`에 둔다.
- 거절하는 문구를 고르는 테스트는 CI처럼 폴더에 생기는 파일(`audit-run.txt`)이 있는 채로도 본다.
- `verify-leaves-nothing`은 macOS가 임시 폴더에 만드는 `xcrun_db` 때문에 이 변경과 상관없이 실패할 수 있다. CI가 다시 본다.

원본: `product/features/<원본 기능>/`의 기획서, 검토 기록과 진행 기록(커밋 f3fddf00): `product/features/red-nested-packages/`, `product/features/red-copy-limit/`, `product/features/cut-with-children/`, `product/features/prove-deps-limit/`, `product/features/deps-limit/`, `product/features/prove-install-failed/`, `product/features/half-copied-deps/`, `product/features/read-only-copy/`, `product/features/codex-beside-gitleaks/`, `product/features/long-test-files/`, `product/features/suite-time-limit/`, `product/features/main-ci-busy/`, `product/features/test-temp-cleanup/`, `product/features/test-gaps/`, `product/features/ci-judges/`, `product/features/ci-speed/`, `product/features/ci-in-parts/`, `product/features/ci-by-time/`, `product/features/revert-in-ci/`, `product/features/running-ci-logs/`, `product/features/land-finished-message/`, `product/features/land-in-progress-message/`
