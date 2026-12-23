---
description: Read when you wonder why reviews ask before they use the person's Codex, why only the hook saves that answer, what Codex may read during a review, or want to add another AI as a reviewer.
---
# 0021 구독 중인 Codex에는 사람이 답한 뒤에만 코드를 보낸다

- 날짜: 2026-12-23
- Status: accepted by hyeonjun
- 기능: `product/features/subscription-reviewers/` (TASKS.md T-067)

## 맥락

ChatGPT 구독으로 Codex를 쓰는 사람은 API 키 없이 다른 회사 모델의 검토를 받을 수 있다. 대신 기획 글과 바뀐 코드가 OpenAI로 간다. 개인 계정(Free, Plus, Pro)은 "Improve the model for everyone"이 기본으로 켜져 있어 보낸 내용이 학습에 쓰일 수 있다([OpenAI 도움말](https://help.openai.com/en/articles/7730893-data-controls-faq)). 한 번 보낸 코드는 되돌려 받을 수 없다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| Codex에 로그인돼 있으면 바로 씀 | 묻지 않음 | 사람이 모르는 사이에 코드가 나감 |
| 프로젝트 설정(`crossReview`)에 적음 | 이미 있는 길 | 구독은 사람 것인데 동료에게도 적용됨 |
| 프로젝트마다 한 번 묻고 사람 설정에 기억 | 보내기 전에 사람이 정함 | 질문이 하나 늘어남 |

## 결정

프로젝트마다 한 번 묻고, 답한 뒤에만 보낸다. 답은 그 사람의 `~/.config/pmaster/config.json`에 둔다.

- 기본 검토자는 지금 연 세션의 AI(Claude)이고, 묻는 것은 다른 회사 AI를 더 쓰는지뿐이다. 구독과 로그인, 코드를 내보내도 되는지는 세션 정보로 알 수 없다.
- 저장은 AskUserQuestion hook만 한다. 질문 글과 선택지가 스크립트가 만든 것과 똑같고 사람이 앉아 있는 창일 때만이다. AI가 저장 명령을 부를 수 있으면 스스로 켤 수 있다. guard는 AI가 그 파일을 쓰는 것, hook을 직접 돌리는 것, 다른 설정 폴더·실행·저장소를 가리키게 해서 리뷰를 돌리는 것을 막는다.
- "쓰지 않기"는 프로젝트 `crossReview`에 켜진 Codex도 그 사람의 리뷰에서 멈춘다. 그 사람의 로그인으로 나가기 때문이다. 답이 든 파일을 읽지 못하면 "쓰지 않기"였을 수 있으므로 같게 다룬다.
- 보내는 것이나 학습·요금 안내가 바뀌면 `QUESTION_VERSION`을 올린다. 앞의 "쓰기"는 앞의 내용에 대한 답이라 다시 묻는다.
- 한 리뷰에 한 자리다. 코드 리뷰의 문제 찾기 자리와 하나뿐인 자리는 코드를 직접 돌릴 수 있는 Claude가 맡는다. 자율 작업에서는 작업마다 첫 검토에만 부르고, 한 번 실패하면 그 실행에서는 더 부르지 않는다.
- Codex가 읽을 수 있는 곳을 넘긴 폴더와 시스템 파일로 좁힌다. 제한을 모르는 Codex는 실패하고 Claude가 맡는다. 제한 없이 다시 부르지 않는다.

## 읽기 제한에서 본 것 (codex-cli 0.163.0, macOS, `codex sandbox`, 모델 호출 없음)

| 읽으려는 곳 | 전(`-s read-only`) | 지금 |
|---|---|---|
| 넘긴 임시 폴더 | 읽힘 | 읽힘 |
| 홈 폴더, `~/.ssh`, `~/.codex/auth.json`, 이 저장소 | 읽힘 | 막힘 |
| `/tmp`, `/var/tmp`, 다른 임시 폴더 | 읽힘 | 막힘 (`:minimal`이 `/tmp`를 열어 두어 따로 막음) |
| `/etc`, `/usr` 같은 시스템 파일, `/`와 `/Applications`의 목록 | 읽힘 | 읽힘 |
| 쓰기, 네트워크 | 쓰기만 막힘 | 모두 막힘 |

## 결과

- API 키로 로그인된 Codex는 쓰지 않는다. 구독이 아니라 쓴 만큼 돈이 나간다.
- `config.toml`은 읽지 않으므로 거기 정한 모델은 리뷰에 쓰이지 않는다.
- Codex의 전역 지침(`~/.codex/AGENTS.md`)과 스킬의 이름, 설명, 파일 경로는 Codex가 스스로 붙여 OpenAI로 보낸다(Codex main 소스에서 봄). 질문 글이 이것을 말한다. 전역 지침을 끄는 설정은 찾지 못했다. 스킬 목록을 끄는 설정(`skills.include_instructions`)은 소스에 있지만 0.163.0에서 되는지 확인하지 못해 쓰지 않는다(T-111에서 함께 봄).
- 실제 모델을 부르는 리뷰, Linux, 다른 Codex 버전에서는 확인하지 않았다.
- guard가 읽지 못하는 방법(`node -e`, `{ …; }`·`( … )`·`if`로 묶은 명령, `env -S`, `pnpm dlx`처럼 `npx`가 아닌 도구 실행기)과 AI가 `codex exec`를 직접 치는 것은 막지 못한다. 묶은 명령을 읽지 못하는 것은 guard의 다른 규칙도 같다.
- `pmx-init`은 같은 파일이 깨져 있으면 새로 쓰므로, 그때는 저장한 답이 사라진다.
- 다른 AI를 더할 때도 같은 길을 쓴다: 질문 글, 사람의 답, 읽기 제한 확인.
