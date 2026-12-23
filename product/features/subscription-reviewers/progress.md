# subscription-reviewers 진행 기록

T-067: 구독 중인 Codex를 검토자로 쓰기.

- 2026-12-23 task: T-067
- 2026-12-23 reviewers: 1-5 (by hyeonjun)
- 2026-12-23 decision: 초안의 질문 8개를 모두 추천안으로(1① 2① 3② 4① 5① 6① 7① 8①) — 2026-12-23 아침 답. "5번 제외하고 추천대로"의 5번은 이 8개가 아니라 그날 결정 목록의 번호이고, 같은 글에 "질문 8개 모두 추천안(1① 2① 3② 4① 5① 6① 7① 8①)"이라고 적혀 있음 (by hyeonjun)
- 2026-12-23 확인: 보낸 내용이 학습에 쓰이는지 OpenAI 공식 문서에서 확인. 개인 ChatGPT 계정은 기본값이 쓰임, Business·Enterprise·Edu와 API 키는 기본값이 쓰지 않음(주소는 intent)
- 2026-12-23 확인: Codex 문서(Context7 `/openai/codex`)에서 `codex login status`의 글과 종료 코드, `--ignore-user-config`, 읽을 폴더를 정하는 권한 설정이 있음을 봄. 깔린 0.163.0에서 되는지는 돌려 보지 않음(실제 codex 호출은 승인되지 않음)
- 2026-12-23 review: plan 3 reviewers, 25 findings (20 fixed), 나머지 5개는 사람에게 물음(intent의 "승인할 때 정할 것")
- 2026-12-23 확인: 검토 지적을 직접 봄. guard에 환경 변수를 붙인 리뷰, 설정 파일 쓰기, hook 직접 실행을 넣으니 지금은 모두 통과함. 자율 작업의 diff에 비밀 파일 거르기가 없음. 요금은 OpenAI 도움말 11369540에서 다시 읽음
- 2026-12-23 검토 뒤 바뀐 기준: `auto-codex-seat`는 새 항목(verify도 새것). 나머지 8개는 설명과 단계만 고치고 verify는 그대로
- 2026-12-23 하지 못함: 따져 묻기와 되묻기는 사람이 있어야 해서 하지 않음. 따져 묻기는 질문 8개의 답으로 일부 대신했고, 남은 질문 7개와 쉬운 말 설명은 승인 때 함께 봄
- 2026-12-23 멈춤: 사람 승인 대기(intent, 완료 기준 9개, 질문 7개). 테스트와 구현은 시작하지 않음. 다음은 승인 줄을 적고 실제 `codex sandbox` 확인
- 2026-12-23 approved: intent and acceptance (9 items) by hyeonjun
- 2026-12-23 approval: 기획, 완료 기준 9개, 질문 7개(모두 추천안), intent.md의 "구현 때 바꿀 보호 파일" 목록 (by hyeonjun). 원문: "추천대로 진행해"
- 2026-12-23 approval: 실제 Codex는 (가) 모델을 부르지 않는 읽기 제한 확인, (나) 막히면 실제 리뷰 딱 1번(이 저장소의 변경만, 비밀값 검사 먼저, 실패해도 다시 하지 않음)까지 (by hyeonjun)
- 2026-12-23 decision: 기본 검토자는 지금 연 세션의 AI이고 다른 회사 AI를 더 쓰는지만 물음. 이번 후보는 Codex 하나 — 원문 "어떤 에이전트를 쓸지는 현재 연 ai 세션정보로 판단하는게낫지 않을까?" (by hyeonjun)
- 2026-12-23 최신 main(e55459c, #104 병합) 위의 새 브랜치 `feat/T-067-codex-seat`로 옮김. 겹친 곳은 `TASKS.md`의 T-067 줄 자리 하나
- 2026-12-23 확인 (가): 실제 `codex sandbox`(0.163.0, macOS, 모델 호출 없음)로 읽기 제한을 봄. 내용은 출력하지 않고 읽히는지만 봄. 대조로 지금 방식(`:read-only`)은 홈 목록, `~/.zshrc`, `~/.ssh` 목록, `~/.codex/auth.json`, 이 저장소가 모두 읽힘. 새 권한 설정은 모두 막음. `:minimal`은 `/tmp`를 열어 두어 `/tmp`와 `/var/tmp`를 따로 막으니 막힘(넘긴 폴더가 `/tmp` 안에 있어도 그 폴더는 읽힘). 쓰기와 네트워크도 막힘. 남는 것: `/`와 `/Applications`의 목록, `/etc`, `/usr`, `/Library/Preferences`
- 2026-12-23 확인 (가): 틀린 설정 이름은 `codex sandbox`에서 실패하거나 더 좁게 막힘(홈이 열린 경우 없음). `codex exec`의 `--strict-config`는 (나)에서만 볼 수 있음
- 2026-12-23 red: 완료 기준 9개의 테스트를 먼저 씀. 새 파일 `scripts/lib/review/subscription.mjs`가 아직 없어 9개 모두 실패
- 2026-12-23 implement: 기준 9개의 테스트 22개 통과. 관련 기존 테스트(리뷰, 자율 작업, guard, 보호 파일, 문서) 통과, `npm run check:docs`·`check:config` 통과. 전체 검사는 CI가 함
- 2026-12-23 확인 (가): 코드가 실제로 만든 설정 그대로 `codex sandbox`(모델 호출 없음)를 돌림. 넘긴 폴더만 읽히고 홈 목록, `~/.codex/auth.json`, 이 저장소, `/tmp`, 다른 임시 파일, 쓰기, 네트워크는 막힘
- 2026-12-23 하지 않음 (나): 실제 리뷰 1번은 돌리지 않음. `codex exec`는 사람의 전역 지침(`~/.codex/AGENTS.md`)과 스킬 이름을 스스로 붙여 OpenAI로 보내고(Codex 소스, Context7), 끄는 설정을 찾지 못함. 승인은 "보내는 것은 이 저장소의 변경뿐"이라 넘지 않음. 그래서 확인 못 함: `codex exec`가 새 인자(`--strict-config`와 권한 설정)로 실제로 답하는지, 120초 안에 끝나는지
- 2026-12-23 review: code 4 reviewers, 22 findings (19 fixed), 겹친 것은 하나로 셈. 고친 19개 가운데 2개는 글로만 적음(실제 리뷰 미확인, guard의 묶음 명령 구멍). 1개는 사람에게 물음(질문 글), 2개는 고치지 않음(이유는 cross-review.md)
- 2026-12-23 확인: 지적을 재현하는 테스트를 먼저 써서 11개 실패를 보고 고침. 복사본에서 안전 동작 8개를 하나씩 망가뜨리니 모두 테스트가 잡음
- 2026-12-23 알림: 검토자 하나가 시험 PATH를 잘못 두어 진짜 `codex login status`가 2번 돌았음(HOME은 빈 임시 폴더, 모델 호출 없음, `codex exec` 없음). 승인한 범위 밖이라 보고서에 적음
- 2026-12-23 fix: 지적을 고친 뒤 기준 9개의 테스트 30개와 관련 기존 테스트(리뷰, 자율 작업, guard, 보호 파일, 문서), 모두 373개 통과. `npm run check:docs`·`check:config` 통과. 전체 검사는 CI가 함
- 2026-12-23 self-correct: nothing due
- 2026-12-23 다시 보기 1회차(3717d49): 3명 CLEAR, 1명 OPEN. 열린 것은 `npx eslint`를 풀어 준 수정이 `npx -y node@22 <hook>`까지 풀어 준 것. 작은 지적 6개도 함께 고침(cross-review.md의 "다시 보기" 줄)
- 2026-12-23 fix: 테스트를 먼저 바꿔 4개 실패를 보고 고침. 기능 테스트 31개 통과. 관련 테스트 498개 가운데 497개 통과, 1개(`cut-with-children`의 1.5초 제한)는 컴퓨터가 바쁠 때 실패했고 혼자 돌리면 3번 모두 통과. 이 변경이 건드리지 않은 코드(`auto/claude.mjs`)의 테스트임. `npm run check:docs`·`check:config` 통과
- 2026-12-23 결정 기록 번호를 0020에서 0021로 바꿈. 열려 있는 PR #108(T-081)이 0020을 씀
- 2026-12-23 알림: 검토자 둘(목표, 구조)이 재현할 때 `env -i`로 `CLAUDECODE`가 지워진 채 스크립트를 돌림(가짜 `codex`, 임시 폴더에서만, 커밋 없음). `AGENTS.md`가 금지하는 일이라 보고서에 적음
- 2026-12-23 다시 보기 2회차(524b888): 4명 모두 CLEAR. 막지 않는 작은 지적 4개도 고침(npx의 다른 이름, 정상 `npx eslint`가 막힘, `.env`를 읽으라는 글, CHANGELOG 문장)
- 2026-12-23 최신 main(a8fcbf0, #105 병합) 위의 새 브랜치 `feat/T-067-codex-reviewer`로 옮김. 달라진 것은 `TASKS.md`의 main 쪽 줄뿐
- 2026-12-23 다시 보기 3회차(341b703): 4명 모두 CLEAR
- 2026-12-23 re-review: CLEAR (content:b843b12e8aa7)
