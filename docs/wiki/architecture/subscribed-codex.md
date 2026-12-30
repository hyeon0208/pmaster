---
description: 사람이 구독 중인 Codex를 리뷰에 쓰는 법: 묻는 때, 답이 저장되는 곳, OpenAI로 가는 것과 학습, 자리 하나, 읽을 수 있는 곳, 확인하지 않은 것
paths:
  - scripts/lib/review/subscription.mjs
  - scripts/lib/cross-review.mjs
---
# 구독 중인 Codex를 검토자로

ChatGPT 구독으로 Codex를 쓰는 사람은 API 키나 설정 파일 없이, 질문에 한 번 답하는 것으로 리뷰에서 Codex의 의견을 받는다. 같은 회사의 모델끼리만 보면 같은 곳을 함께 놓칠 수 있어서다. 답하기 전에는 구독 중인 Codex에 아무것도 보내지 않는다(프로젝트 `crossReview`에 켜 둔 Codex는 답이 없어도 부른다). "쓰지 않기" 뒤에는 그 Codex도 부르지 않는다. 왜 이렇게 하는지는 [0021](../../adr/0021-code-to-openai-after-persons-answer.md)에, 사람이 바꾸는 법은 `docs/pmaster/configuration.md`에 있다.

기본 검토자는 지금 연 세션의 AI다. 묻는 것은 다른 회사의 AI를 더 쓰는지뿐이다: 구독, 로그인, 코드를 내보내도 되는지는 세션 정보로 알 수 없다. Codex에서 연 세션에서는 반대로 Claude가 후보다([Codex로 연 세션](codex-sessions.md)).

## 묻기

- `pmx-run`은 작업을 시작할 때 `scripts/review subscription`을 돌리고, 질문이 나오면 묻는다. 그때 다른 질문도 있으면 한 번에 띄운다. 이 명령은 모델을 부르지 않는다. 묻지 않을 때는 까닭 한 줄을 출력한다.
- 묻지 않는 때:
  - 이미 답했음
  - 답을 저장할 수 없는 창(사람이 앉아 있는 터미널의 Claude Code가 아님, 자율 작업 세션)
  - Codex에서 연 세션
  - 프로젝트의 `crossReview`에 Codex가 이미 켜져 있음
  - Codex가 없거나, 로그인되지 않았거나, API 키로 로그인됨(구독이 아니라 쓴 만큼 돈이 나감). `codex login status`의 글을 알아보지 못해도 묻지 않는다
- 로그인 확인의 출력은 어디에도 옮기지 않는다. API 키로 로그인했으면 키의 일부가 들어 있다.
- `scripts/review subscription --again`은 답이 있어도 다시 묻는다. 켜고 끄는 길이 같다. 이미 켜져 있으면 로그아웃된 뒤에도 물어서 끌 수 있다.

## 저장

- 저장은 AskUserQuestion hook만 한다(`auto/hook.mjs`가 `takeAnswer`를 부름). 사람이 앉아 있는 창이고, 질문 글, 제목, 선택지의 이름과 설명이 스크립트가 만든 것과 같을 때만이다. 다르면 저장하지 않고, 그 까닭과 지금 저장돼 있는 답을 창에 알린다. 두 선택지가 아닌 글로 답해도 저장하지 않는다.
- 답은 사람의 `~/.config/pmaster/config.json`에 프로젝트마다 있다: `subscriptionReviewers`의 `{ path, codex: "yes"·"no", asked, at }`. 구독은 사람의 것이라 프로젝트 설정에 두지 않는다. 같은 저장소의 작업 폴더(worktree)는 한 프로젝트이고, 저장소 폴더를 옮기면 다시 묻는다.
- `asked`는 질문의 판 번호다(`QUESTION_VERSION`). 보내는 것이나 학습, 요금 안내가 바뀌면 올린다. 앞 판의 "쓰기"는 답이 아닌 것이 되어 다시 묻는다. 앞 판의 "쓰지 않기"는 계속 지키면서 다시 묻는다. 글자만 고친 것은 올리지 않는다. 테스트가 세 언어의 글을 판 번호와 함께 고정한다.
- 파일이 있는데 읽지 못하면 `unreadable`이고 "쓰지 않기"처럼 다룬다. 거기 "쓰지 않기"가 있었을 수 있다.
- `scripts/review`와 `scripts/cross-review`가 따를 답은 `codexAnswer` 하나가 정한다. 자율 작업의 세션에서는 저장된 답이 아니라 시작할 때 승인된 값을 준다. 실행기도 그 값만 본다([검토자](autonomous-review.md)의 "구독 중인 Codex").
- guard는 AI가 이 파일을 쓰는 것, hook을 직접 돌리는 것, 다른 답을 가리키도록 환경 변수(`ANSWER_VARS`)를 바꿔 리뷰를 돌리는 것을 막는다.

## 보내는 것과 학습

질문 글이 말하는 것: 리뷰마다 기획 글이나 바뀐 코드 전체(git에 넣지 않은 새 파일도), 자율 작업에서는 요청한 글, 그리고 Codex가 스스로 붙이는 전역 지침(`~/.codex/AGENTS.md`)과 스킬의 이름, 설명, 파일 경로. 구독 한도를 쓰고, 회사 요금제나 크레딧을 산 계정은 돈이 더 나갈 수 있다. 회사 코드면 회사 규칙을 먼저 보라고도 한다.

보낸 내용이 학습에 쓰이는지(OpenAI 문서, 2026-12-23에 확인):

| 로그인 | 학습 | 문서 |
|---|---|---|
| 개인 ChatGPT(Free, Plus, Pro) | 설정이 켜져 있으면 쓰일 수 있고 **기본이 켜짐**. Settings > Data controls의 "Improve the model for everyone"에서 끔. 끈 뒤에도 좋아요·싫어요를 누른 대화는 쓰일 수 있음 | [데이터가 쓰이는 법](https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance), [Data controls](https://help.openai.com/en/articles/7730893-data-controls-faq) |
| ChatGPT Business, Enterprise, Edu | 기본으로 쓰지 않음 | [Codex와 요금제](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan), [Enterprise privacy](https://openai.com/enterprise-privacy/) |
| API 키 | 기본으로 쓰지 않음(조직이 켠 때만). 구독 중인 Codex의 자리에는 이 로그인을 쓰지 않음. 프로젝트 `crossReview`로 켠 Codex는 어떤 로그인인지 보지 않음 | [데이터 정책](https://openai.com/policies/how-your-data-is-used-to-improve-model-performance/) |

- 한도는 요금제마다 다르고 ChatGPT와 함께 쓸 수 있다. 예전 Business의 Codex 좌석은 첫 요청부터 크레딧을 쓰고, 토큰제 Enterprise는 달러로 청구된다(위 표의 "Codex와 요금제"). 로그인 글로는 요금제를 알 수 없어, 질문 글에 알리고 사람이 고르게 한다.
- 보내지 않는 것: 비밀 파일(`.env`, 키 파일)과 앞선 검토 기록(`neverSent`). 뺀 비밀 파일의 이름은 Codex와 Claude 검토자에게 알린다. 보낼 글에 비밀 값이 있으면 아무것도 보내지 않는다.

## 자리와 부르기

- 켜면 `crossReview` 모델 뒤에 하나 더해져(`withCodex`) 한 리뷰에서 한 자리만 맡는다. 하나뿐인 자리와 코드 리뷰의 문제 찾기 자리는 맡지 않는다. 그래서 검토자가 1명인 보통 작업에서는 부르지 않는다. 위험한 작업에서 보안이 든 자리도 맡지 않는다.
- `crossReview`에 Codex가 이미 있으면 자리를 더하지 않는다. 사람이 "쓰지 않기"라고 했으면 그 Codex도 그 사람의 리뷰에서는 부르지 않는다: 그 사람의 로그인으로 나간다.
- `scripts/cross-review`는 "쓰지 않기"만 따르고, "쓰기"로 자리를 더하지는 않는다.
- `scripts/pmx-auto decide`에는 구독 중인 Codex를 더하지 않는다: 자리 하나는 리뷰에만 준다. "쓰지 않기"면 프로젝트 `crossReview`의 Codex도 decide에서 뺀다.
- 부르기 직전에 로그인을 다시 본다. 답하지 못하면 Claude가 자리를 맡고 까닭이 남는다. 까닭은 Codex의 마지막 `error:` 줄이고, 되풀이된 지시문의 줄은 뺀다(`codexProblem`).
- 제한 시간이 지나면 Codex가 띄운 프로세스까지 묶음째 끝낸다(`runCli`). 깔린 `codex`는 겉의 실행 파일이라 그것만 끝내면 본체가 남는다.
- Codex에게 답의 형식을 정해 주는 것은 자율 작업의 검토 자리뿐이다([검토자](autonomous-review.md)의 "답을 세는 조건").

## 읽을 수 있는 곳

`codexLimits`가 넘긴 임시 폴더와 시스템 파일만 열고, 홈, 로그인 폴더, 저장소, 다른 임시 폴더, 네트워크를 막는다. 검토할 글에 숨은 지시가 있어도 사람의 파일이 커밋되는 기록에 들어가지 않게 한다. 이 설정을 모르는 Codex는 실패하고(`--strict-config`), 제한 없이 다시 부르지 않는다. 사람의 `config.toml`은 읽지 않으므로 거기 정한 모델도 쓰이지 않는다. 프로젝트의 `crossReview`로 켠 Codex도 같다. 막히는 곳을 직접 본 표는 0021에 있다.

## 한계와 확인하지 않은 것

- guard가 막지 못하는 길이 남는다(종류는 0021의 "결과").
- `/pmx-auto`만 쓰고 창에서 작업을 시작한 적이 없는 사람은 질문을 받지 못한다. AI에게 `scripts/review subscription`을 돌려 달라고 한다.
- 로그인을 키체인에 둔 사람은 로그인이 풀린 것처럼 보일 수 있다. 그때는 Claude가 맡는다.
- 시간을 넘겨 Claude가 대신해도 구독 사용량은 이미 쓴 것이다.
- 보낸 내용이 OpenAI에 얼마나 남는지, `codex exec --ephemeral`이 이 컴퓨터에 무엇을 남기는지는 모른다. 읽기 제한은 macOS의 0.163.0에서만 보았다.
- 실제 Codex는 2026-12-26부터 리뷰에 답하고 있다. 가끔 실행되지 못하는 까닭과, 스킬 목록을 보내지 않는 설정은 T-111에서 본다.

원본: `product/features/subscription-reviewers/`의 기획서와 검토 기록(커밋 62378134), `product/features/cut-off-wait/`의 진행 기록, `docs/adr/0021`
