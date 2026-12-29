# pmaster 사용법
<!-- updated: 2026-12-29 -->

언어: [English](README.md) | 한국어 | [中文](README.zh.md)

하고 싶은 일마다 뭐라고 말하거나 치면 되는지 적었다. 말은 프로젝트 폴더에서 연 Claude Code에 하고, `scripts/`로 시작하는 명령은 터미널에서 친다.

## 만들고 고치기

| 하고 싶은 일 | 말하거나 칠 것 |
|---|---|
| 기능을 만들거나 바꾸기, 버그 고치기 | 평소 말로 한다("환불 버튼 추가해줘"). AI가 먼저 기획하고 승인을 받는다 |
| 코드 없이 기획만 | "환불 기능 기획만 해줘" |
| 멈춘 작업 이어 하기 | "이어서 해줘" |
| 하는 중인 일, 다음 일, 끝난 일 보기 | `/pmx-status` |
| 자리를 비운 동안 AI에게 작업 맡기기 | `/pmx-auto <작업>`. 먼저 사람이 `scripts/pmx-config auto`로 켠다 |
| 작업이 끝났는지 확인 | `scripts/verify`. VERIFIED만 완료다 |
| 내 컴퓨터에서 앱 띄우기 | 서버가 있는 프로젝트는 `scripts/dev-up`, 끌 때는 `scripts/dev-up --down`. pmaster 전부터 자기 방법이 있던 프로젝트는 `PLAN.md`의 "Local run" |

## 묻고 적어 두기

문서는 두 가지다. 서비스가 무엇을 하는지는 서비스의 문서에 있다: 서비스 위키(`docs/wiki/`), 자기 문서 체계를 쓰는 프로젝트는 그 문서. pmaster를 쓰는 법은 이 폴더(`docs/pmaster/`)에 있고, pmaster를 업데이트할 때마다 새로워진다.

| 하고 싶은 일 | 말하거나 칠 것 |
|---|---|
| 서비스나 pmaster에 대해 묻기 | 그냥 묻거나 `/pmx-ask <질문>`. 답에 문서와 줄, 둘 중 어느 쪽에서 찾았는지가 나온다 |
| 문서(기획서, 정책, 메모)를 서비스 위키에 정리하기 | 문서와 함께 "위키에 정리해줘", 또는 `/pmx-wiki <파일이나 글>`. 계획을 먼저 보여 준다 |
| 이미 있는 서비스의 첫 위키 페이지 만들기 | `/pmx-wiki start`. 페이지 목록을 보고 쓸 것을 고른다 |

위 표의 마지막 두 가지는 서비스 위키가 있어야 한다. 자기 문서 체계를 쓰는 프로젝트에는 없다.

## 설정하고 업데이트하기

| 하고 싶은 일 | 말하거나 칠 것 |
|---|---|
| AI가 어디까지 해도 되는지 정하기(명령만 보여 주기, 커밋, PR, 합치기) | 직접 연 터미널에서 `scripts/pmx-config ai` |
| 프로젝트를 GitHub에 올리고 `main` 보호하기 | 직접 연 터미널에서 `scripts/pmx-config github` |
| 다른 모델에게도 검토받기 | 직접 연 터미널에서 `scripts/pmx-config cross-review` |
| pmaster 새 버전 가져오기 | `/pmx-update`가 바뀌는 것을 보여 준다. 반영은 그 명령이 알려 주는 대로 직접 연 터미널에서 한다 |
| 내 컴퓨터에 빠진 도구 찾기 | `scripts/doctor` |

## 더 읽기

- [동작 방식](how-it-works.ko.md): 흐름, 기획, hook, 검사, 검토, Git 모드
- [설정](configuration.ko.md): `workflow.config.json`의 모든 항목
- [문서와 파일](documents.ko.md): pmaster가 만드는 모든 파일, 누가 쓰고 언제 지워지나
