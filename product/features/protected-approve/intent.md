# pmaster 안전장치 변경 버튼 승인(protected-approve) intent

- 상태: 승인 (2026-12-16 다시 설계)
- 날짜: 2026-12-15
- 선행: 자율 작업 보호 경로 수정(fix/auto-guard)이 main에 들어간 뒤(같은 guard 파일).
- 변경 이력:
  - 2026-12-16 계획 검토(3명) 뒤 사용자 결정: 패치 하나를 창 한 번에 묻는 대신, AI가 보호 파일을 Edit·Write 도구로 고치면 **파일마다 Claude Code가 정확한 변경(diff)을 보여 주는 허락 창**으로 묻는다(검토자 대안 채택). 창과 막을 때의 문구는 `docsLanguage`를 따른다. Claude Code 동작(창 모습, 허용 규칙·"다시 묻지 않기"가 묻기를 건너뛰는지)은 구현 뒤 머지 전에 사람이 시험하고, 건너뛰면 머지하지 않는다. "적용할 때마다 묻기"와 "`/pmx-apply` 없음"을 사용자가 확인했다.
  - 2026-12-16 다시 설계(사용자 결정). 2026-12-15 자율 작업 초안(PR #34)은 검토 4회차 내내 "AI가 hook 스크립트를 직접 돌리거나 기록 파일을 써서 [적용]을 꾸밀 수 있다"는 지적으로 보류됐다(이슈 #31 T-009 절). 같은 계정으로 코드를 돌리는 AI는 파일·대화 기록·비밀값·TTY를 모두 만들거나 흉내 낼 수 있으므로, 승인의 근거를 **Claude Code가 직접 띄우는 허락 창**으로 바꾼다. 바뀐 결정: ① AskUserQuestion 세 단추 대신 Claude Code 허락 창 ② 승인 기록이 없어지므로 "만료 없음·같은 세션만" 대신 적용할 때마다 묻는다 ③ `/pmx-apply`는 만들지 않는다 ④ guard를 거치지 않고 보호 파일을 직접 바꾸는 기존 구멍은 범위 밖(CODEOWNERS·CI·PR 검토). 그대로인 결정: 수동 `! git apply`, 자율 작업 중 안 보임.
  - 2026-12-15 사용자 승인. 승인 만료 시간 없음, 세션이 바뀌면 다시 확인.
  - 2026-12-15 초안. 사용자 요청: 안전장치 패치를 매번 복사해 `git apply`로 붙여 넣는 수고를 없애고, 읽기 쉬운 요약으로 승인.

## 한 장 요약

| 항목 | 내용 |
|---|---|
| 무엇 | AI가 안전장치 파일을 Edit·Write 도구로 고치면, guard가 막는 대신 Claude Code 허락 창을 띄우게 한다. 창에는 Claude Code가 그 파일의 정확한 변경(diff)을 보여 주고, guard는 파일 이름과 경고(검사 장치 자체를 바꾸는지)를 덧붙인다. 사람이 Yes를 누르면 보인 그대로 바뀐다 |
| 왜 | 복사해 붙여 넣기는 승인이 아니라 수고다. 그리고 파일이나 스크립트로 남긴 승인은 AI가 꾸밀 수 있다(PR #34) |
| 대상 | 안전장치 소스 파일(`scripts/`, `.claude/`, `.github/`, `.githooks/`, `workflow.*.json`, lint·아키텍처 규칙). git 내부·검사 상태(`.git/`, `.pmaster/state/`, 검사 증거)는 지금처럼 늘 막는다. 일반 코드는 지금처럼 AI가 직접 고친다 |
| 성공 기준 | 사람은 Claude Code 창에서 실제 변경을 읽고 Yes 한 번으로 그 파일을 반영한다. AI가 만들 수 있는 어떤 파일·스크립트 실행도 guard의 판정을 바꾸지 못한다 |
| 결정표 | 아래 "결정" 절 |
| AI가 혼자 정한 것 | 묻는 도구·모드·경로, 경고 목록(아래 절) |
| ⚠ 되돌리기 어려운 결정 | AI가 보호 파일을 바꾸는 공식 통로가 처음 생김(아래 절) |

## 무엇

### 1. 확인 창 (Claude Code 허락 창)

```text
Edit scripts/lib/verify/main.mjs
  (Claude Code가 보여 주는 실제 변경 diff)
[settings] 안전장치 파일을 바꿉니다: scripts/lib/verify/main.mjs
  ⚠ 검사 장치 자체를 바꿉니다          (해당할 때만)
  위 변경을 읽고 Yes = 적용, No = 거절
Yes / No
```

- 변경 내용은 Claude Code가 그 도구 호출에서 직접 보여 준다(guard나 AI가 만든 글이 아님).
- guard가 붙이는 글은 파일 이름, 새 파일인지, ⚠ 경고뿐이다. AI가 쓴 글은 창에 넣지 않는다(꾸밀 틈을 없앰).
- "하는 일·약해지나" 같은 쉬운 말 요약은 AI가 고치기 전에 대화에 쓴다(안내는 pmx-correct 스킬).
- 파일이 여러 개면 파일마다 창이 뜬다.
- No(거절)면 바뀌지 않고, AI는 이유를 묻거나 다른 방법을 찾는다.

### 2. 허락 방식

1. AI가 보호 파일을 Edit·Write(·MultiEdit) 도구로 고친다.
2. guard(PreToolUse)는 묻기 조건이 맞으면 Claude Code에 `ask`를 돌려준다. 조건: 사람이 답할 수 있는 모드(`default`·`acceptEdits`·`auto`), 자율 작업이 아님, 경로가 안전장치 소스 파일이고 심볼릭 링크를 거치지 않으며 프로젝트 안, 경로에 제어·방향 문자가 없음.
3. Claude Code가 허락 창을 띄우고, 사람이 Yes를 누르면 보인 그 변경이 그대로 적용된다.
4. 조건이 안 맞으면 지금처럼 막는다. 답할 사람이 없는 모드(bypassPermissions·dontAsk·plan·모름)에서는 이유와 함께 "패치를 만들어 사람에게 `! git apply`를 부탁하라"고 안내한다.

- 승인 기록 파일은 없다. 승인은 Claude Code 허락 창의 사람의 답뿐이고, AI가 만들 수 있는 파일이나 스크립트 실행은 guard의 판정에 쓰이지 않는다.
- Bash 명령으로 보호 경로를 쓰는 것(`git apply`, 리디렉션, `cp` 등)은 지금처럼 막는다. 사람이 직접 `! git apply …`로 적용하는 길도 남긴다.
- 자율 작업 중에는 이 창이 나오지 않는다(자율 작업의 기존 규칙 그대로).

## 왜

- 복사·붙여 넣기는 수고일 뿐 승인의 질을 올리지 않는다.
- PR #34에서 본 것처럼, 같은 계정으로 코드를 돌리는 AI 앞에서 파일·스크립트 기반 승인 기록은 명령 패턴을 아무리 막아도 꾸밀 수 있다. Claude Code 허락 창은 AI가 답할 수 없고, 창에 보이는 변경과 적용되는 변경이 같다는 것을 Claude Code가 보장한다.

## 범위 밖

- 일반 코드 변경의 승인 방식.
- 요약이 맞는지 장치로 증명하는 것. 대신 실제 변경이 창에 늘 보인다.
- AI가 `node -e` 등으로 guard를 거치지 않고 보호 파일을 직접 바꾸는 것(이 기능 전부터 있던 구멍, CODEOWNERS·CI·PR 검토가 잡는다). 이 기능은 그 구멍을 넓히지 않는다.
- 사람이 설치한 PermissionRequest hook·mod가 허락 창에 대신 답하는 것, AI가 사용자 설정(`~/.claude/settings.json`)에 그런 hook을 심는 것(같은 종류의 기존 구멍, 문서에 적는다).
- 승인 피로: 약하게 만드는 변경을 작은 변경 여러 개로 나눠 하나씩 승인받는 것(문서에 적는다).

## 용어

- 허락 창: Claude Code가 도구 실행 전에 띄우는 Yes/No 확인 창(hook의 `ask`).
- 안전장치 소스 파일: guard 보호 경로 중 사람이 읽고 고칠 수 있는 파일(`scripts/`, `.claude/`, `.github/`, `.githooks/`, `workflow.*.json`, lint·아키텍처 규칙). `.git/`·`.pmaster/state/`·검사 증거는 아님.

## 결정

| 항목 | 결정 | 근거 |
|---|---|---|
| 승인의 근거 | Claude Code 허락 창(hook `ask`)만 | 파일·대화 기록·비밀값·TTY는 같은 계정의 AI가 만들거나 흉내 낼 수 있음(사용자 결정 2026-12-16) |
| 묻는 모양 | Edit·Write 도구 호출, 파일마다 창 | Claude Code가 정확한 diff를 보여 줌. heredoc·잘림·제어 문자 문제가 사라짐(검토자 대안, 사용자 결정 2026-12-16) |
| 유효 기간 | 고칠 때마다 묻는다, `/pmx-apply` 없음 | 승인 기록이 없음(사용자 확인 2026-12-16) |
| 문구 언어 | `docsLanguage`(ko·en·zh) | 사용자 결정 2026-12-16 |
| Claude Code 동작 확인 | 구현 뒤 머지 전 사람 시험, 묻기를 건너뛰는 길이 있으면 머지 안 함 | 사용자 결정 2026-12-16 |
| 기존 구멍(guard 우회) | 범위 밖 | 사용자 결정 2026-12-16 |
| 수동 `! git apply` | 유지 | 2026-12-15 결정 |
| 자율 작업 | 창 안 띄움(기존 규칙) | 2026-12-15 결정 |

## 성공 기준

1. 안전장치 파일을 고쳐야 할 때 Claude Code 허락 창에 실제 변경과 guard의 파일 이름·경고가 나오고, Yes 한 번으로 반영된다(복사·붙여 넣기 없음). 창 모습은 사람 확인 작업으로 판정한다.
2. 검사 장치 자체(guard, hook 설정, verify, audit, land, Stop hook, git hooks, CI, CODEOWNERS, `workflow.config.json`)를 바꾸면 ⚠ 줄이 보인다.
3. AI가 만들 수 있는 승인 흔적(기록 파일, 대화 기록 줄, hook 스크립트를 가짜 입력으로 실행 등)이 있든 없든 guard의 판정은 같다. 허락 창은 조건에 맞는 Edit·Write 도구 호출에만 나오고, 어떤 Bash 명령도 허락 창이나 허락을 얻지 못한다.
4. 사람이 답할 수 없는 모드, 자율 작업, 심볼릭 링크·제어 문자 경로, git 내부·검사 상태 경로에서는 묻지 않고 막는다.
5. 사람이 직접 `! git apply`로 적용하는 길도 그대로 된다. 기존 테스트가 모두 통과한다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->

- 묻는 도구 (추정): `Edit`·`Write`·`MultiEdit`. Claude Code가 변경 내용을 보여 주는 도구다. `NotebookEdit`와 MCP 쓰기 도구는 창에 무엇이 보일지 몰라 지금처럼 막는다.
- 묻는 모드 (추정): `default`·`acceptEdits`·`auto`만. `bypassPermissions`는 문서에 `ask` 동작이 없어, `dontAsk`는 문서상 `ask`가 거절로 바뀌어, `plan`은 계획 중 고칠 일이 없어 막는다. 모드가 없거나 모르는 값이어도 막는다.
- 묻는 경로 (추정): 보호 경로 중 `.git/`, `.pmaster/state/`, 검사 증거 폴더, 자율 작업 기록 폴더(`~/.pmaster/auto`), 다른 작업 폴더는 빼고 모두. 경로가 심볼릭 링크를 거치면(보이는 경로와 실제 파일이 다르면) 묻지 않고 막는다.
- ⚠ 목록 (추정): `scripts/lib/guard.mjs`, `.claude/settings*.json`, `scripts/lib/verify/`, `scripts/lib/audit/`, `scripts/lib/land.mjs`, `scripts/lib/stop-hook.mjs`, `scripts/verify`, `scripts/audit-run`, `scripts/land`, `.githooks/`, `.github/`(CODEOWNERS 포함), `workflow.config.json`.

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->

- AI가 보호 파일을 바꾸는 공식 통로를 만든다: 선택지 사람만 `! git apply` / Claude Code 허락 창으로 AI가 고침, 고른 것 허락 창, 이유 붙여 넣기 수고를 없애면서 승인을 꾸밀 수 없게 함, 바꿀 때 비용 프로젝트들이 이 흐름에 기대면 되돌릴 때 스킬·안내를 모두 바꿔야 함(guard는 한 줄로 되돌릴 수 있음), 확인 hyeonjun 2026-12-16(방식 선택), 한 장 승인에서 다시 확인.

## 디자인 필요 여부

생략.

## 개발 스택

dev/pmaster (Claude Code hook·스킬, Node 스크립트).
