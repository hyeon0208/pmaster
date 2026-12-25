---
description: Read when you wonder why git in the sessions of autonomous work cannot fetch or push over the network, why public repositories are refused too, what this does not stop, or want to change any of these.
---
# 0041 자율 작업 세션의 git은 이 컴퓨터의 저장소에만 닿는다

- 날짜: 2026-12-26
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/leader-no-git-login/` (TASKS.md T-093)
- 0033과 0020이 T-093에 맡긴 것을 정한다. 0033은 T-093을 "근본 해결"이라고 했지만, 아래 "결과"만큼만 막는다

## 맥락

자율 작업의 세션에는 `gh` 로그인만 없었다. 사람의 컴퓨터에 키체인이나 SSH 로그인이 있으면 세션에서 도는 스크립트의 `git push`가 그 로그인으로 올라갈 수 있었다. guard는 명령의 글만 읽으므로 스크립트 안의 push를 보지 못하고, main에 보호 규칙이 없으면 GitHub도 막지 않는다(0033).

세션의 git에는 네트워크가 필요하지 않다. main은 실행기가 자기 저장소로 받아 사람의 저장소로 옮기고, push도 실행기가 한다(0027).

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 로그인 없는 http(s) 읽기는 남기고 로그인이 드는 것만 막음 | 공개 git 저장소를 새 의존성으로 받을 수 있음 | 로그인이 있을 수 있는 곳(도우미, 헤더, 주소, `~/.netrc`, 주소 바꾸기, 따로 정한 push 주소)을 하나씩 막아야 하고, 시험에서 두 곳이 남음 |
| **이 컴퓨터의 저장소만 허락함** | 환경 변수 몇 개. 빠뜨린 경우가 생겨도 올라가지 않고 작업이 보류될 뿐임 | 공개 저장소도 git으로 읽지 못함 |
| 운영체제로 격리함(다른 사용자, sandbox) | 환경을 물려받지 않는 코드까지 막음 | 운영체제마다 다르고 Claude 로그인, 빌드, 테스트 서버가 깨질 수 있음. 사람이 정할 일 |

## 결정

- `sessionEnv`(`scripts/lib/auto/claude.mjs`)가 git에게 이 컴퓨터의 저장소만 허락하고(`GIT_ALLOW_PROTOCOL=file`), 로그인 도우미와 비밀번호 묻기를 끈다. 뒤의 둘은 git에서 로그인을 받아 스스로 접속하는 것(git-lfs)에 필요하다.
- 리더만이 아니라 작업의 코드를 돌리는 모든 단계가 받는다: 검토자, decide, 의존성 설치, 고정 검사, 함께 쓰는 폴더에서 도는 실행기의 git. 리더만 막으면 같은 코드가 설치와 검사에서 돈다.
- 이 값은 맨 나중에 넣는다. 사람이 같은 `GIT_…` 변수를 정해 두었어도 이긴다.
- `SSH_AUTH_SOCK`은 남긴다. SSH 키로 커밋에 서명하는 저장소에서 리더의 커밋이 모두 실패하지 않게 한다.
- 끄는 설정은 두지 않는다.
- 운영체제의 격리(T-166), 재개 때 origin 주소와 홈의 git 설정 확인(T-165), 리더가 없을 때 바뀐 설정과 `.git/hooks`(T-164)는 따로 한다.

## 결과

- 스크립트가 그냥 부른 `git push`와 `git fetch`는 git이 거절하고 까닭을 말한다. 환경을 물려받지 않는 코드까지 막지는 않는다: `gh` 로그인을 빼는 것과 같은 정도다. 들어온 커밋은 전처럼 보고서가 보인다.
- git 저장소를 새 의존성으로 받아야 하는 작업은 보류될 수 있다. 리더는 무엇이 필요한지 적고 막힘으로 끝낸다. 잠금 파일이 같으면 `node_modules`를 복사하므로 그대로다.
- 고정 검사에서 네트워크의 git 저장소를 읽는 테스트는 실패한다.
