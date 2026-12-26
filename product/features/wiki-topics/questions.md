# wiki-topics 결정할 질문 (T-142)

`docs/topics/`에 남은 주제 문서 3개(`pmx-update.md` 95줄, `protected-approval.md` 56줄, `status-and-resume.md` 72줄)와 `docs/project/`의 `features.md`(29줄, 영어), `experiments.md`(42줄, 영어)를 서비스 위키로 옮기고, 만들지 않은 검토자가 대조한 뒤 지운다. 기획은 `product/features/wiki-topics/intent.md`, 큰 그림은 `product/features/service-wiki/intent.md`, 페이지 규칙은 `docs/wiki/README.md`. T-137에서 이미 정한 것(구조 쪽은 원본 문장을 거의 그대로, 한계는 주제의 쪽마다, 고치지 않은 틈은 넘어가는 방법을 빼고, 원본의 `paths`는 모두 어느 쪽인가에)은 그대로 따른다.

## Q1. `pmx-update.md`를 나누나
다섯 파일 가운데 가장 길고(약 1만 7천 바이트) 흐름, 파일 종류, 안전장치, 사람이 하는 서명 열쇠 등록이 섞여 있다. 지금은 `scripts/lib/guard.mjs`를 고쳐도 전체를 읽어야 한다.
- a (추천): 셋으로 나눈다. `architecture/pmx-update.md`(흐름, 파일 종류, 기록, 세션 시작 알림), `architecture/pmx-update-safety.md`(서명 확인, 약해지는 변경, 누가 반영하나, 준비 worktree), `operations/release-signing.md`(열쇠 만들기, 릴리스 서명, 열쇠 바꾸기). `guard.mjs`는 안전장치 쪽만, `install.mjs`와 `adopt.mjs`는 흐름 쪽만, `install/update.mjs`와 `scripts/lib/update/`는 두 쪽을 모두 읽게 한다. 열쇠 목록과 서명 확인 코드는 운영 쪽도 읽게 한다.
- b: 한 쪽으로 옮긴다.

나머지 두 문서는 100줄보다 짧고 주제가 하나라 `architecture/`에 같은 이름의 한 쪽씩 둔다.

## Q2. 기능 목록(`features.md`)을 어디에, 어떻게
pmaster에 더한 기능 23개를 만든 순서로 "무엇, 왜, 결과"로 적은 표다. README의 "왜 이렇게 되어 있나"가 가리킨다. 앞쪽 줄 몇 개는 뒤의 기능이 바꿔 지금과 다르다(예: `mainLanding: pr`은 `git` 블록이 됨, `docs/INDEX.md`는 `docs/wiki/index.md`로 옮김).
- a (추천): `features/built-features.md` 한 쪽에 한국어로 옮긴다. 줄마다 만들 때의 모습이라고 머리에 밝히고, 뒤에 바뀐 줄에는 무엇이 바꿨는지 짧게 붙인다. 지금 모습은 구조 쪽이 말한다.
- b: 기능마다 `features/`에 한 쪽씩 새로 쓴다. 지금 모습을 코드에서 다시 확인해야 해서 옮기기보다 훨씬 크다(끝난 기획서를 옮기는 T-143과 겹침).
- c: `decisions/`에 둔다.

## Q3. 실험 기록(`experiments.md`)을 어디에
Claude Code 2.1.333에서 hook과 스킬이 어떻게 움직이는지 시험한 결과다. `docs/project/adr/0001`이 근거로 가리킨다.
- a (추천): `architecture/claude-code-behavior.md`. pmaster가 기대는 바깥 도구의 동작이라 "무엇과 이어지나"에 맞는다. 시험한 날짜와 버전을 그대로 둔다.
- b: `lessons/`(배운 점). 실패한 일은 아니다.

## Q4. 비워진 `docs/topics/`와 그 README
- a (추천): 세 문서만 지우고 `docs/topics/README.md`와 주제 문서를 읽는 장치는 그대로 둔다. 연결한 프로젝트에는 자기 주제 문서가 있을 수 있고, 업데이트가 이 파일로 문서 검사를 켰는지 판단한다. 새 프로젝트에서 빼는 일은 서비스에 위키를 넣는 T-141이 한다.
- b: README도 지우고 새 프로젝트에 넣지 않는다(업데이트의 판단도 고쳐야 함).
