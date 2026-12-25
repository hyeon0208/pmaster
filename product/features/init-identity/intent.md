# 새 프로젝트의 첫 커밋에 git이 지어낸 이름을 쓰지 않기 (init-identity) intent

- 상태: 자율 작업이 정함 (2026-12-25, 사람 검토 없음)
- 종류: 버그 (TASKS.md T-155, 자율 작업 FINAL-FIX)
- 계기: 자율 작업 20261225-020347의 최종 점검이 `1b001ac`에서 NOT VERIFIED. 실패한 것은 `refuses a folder that is not empty, inside pmaster, or a git user that is not set` 하나다(종료 코드가 2여야 하는데 0).

## 무엇이 잘못됐나

1. `scripts/pmx-init`은 첫 커밋을 만들기 전에 git 사용자 이름과 이메일이 있는지 본다(`scripts/lib/install/install.mjs`의 `checkIdentity`). git이 지어낸 이름으로 커밋하지 않으려는 것이다.
2. 그런데 명령을 실행한 폴더에서 `git config --get`을 불러, 그 저장소에만 적은 이름(`.git/config`)도 있는 것으로 친다. 새 프로젝트는 다른 저장소라 그 이름을 쓰지 못한다.
3. 그래서 pmaster clone에만 이름을 적은 사람이 pmx-init을 돌리면 멈추지 않는다. 첫 커밋은 git이 컴퓨터 이름으로 지어낸 이름으로 만들어지거나, 지어낼 수 없는 컴퓨터에서는 파일을 다 쓴 뒤 실패한다.

최종 점검의 폴더에는 실행기가 사람의 이름을 그 저장소의 설정으로 적어 두므로(`scripts/lib/auto/copy.mjs`) 드러났다. 저장소에만 적은 이름이 없는 checkout에서는 통과한다. 이번 실행의 작업(T-139, T-140)이 만든 문제가 아니다.

## 고침

`checkIdentity`가 지금 저장소에만 적힌 값(`local`, `worktree`)을 빼고 본다. 사람의 전역 설정, 컴퓨터 설정, 환경 변수는 그대로 쓴다.

## 범위 밖

- 전역 설정이 `includeIf`로 폴더마다 다른 이름을 줄 때, 명령을 실행한 폴더와 새 프로젝트의 폴더가 다른 이름을 받는 경우. 지금과 같다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 테스트가 아니라 pmx-init을 고침: 테스트가 본 것이 실제 버그다
- 설정을 저장소 밖에서 읽지 않고 저장소의 값만 뺌: 밖에서 읽으면 `includeIf "gitdir:…"`로 이름을 정한 사람이 지금은 되는데 거절당한다

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 없음
