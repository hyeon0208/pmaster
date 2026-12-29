# wiki-task-end 결정할 질문 (T-135)

기능이나 버그 작업을 끝내면, 고친 위키 페이지나 "고칠 것 없음"과 이유가 `progress.md`에 남고, 빠지면 검사가 실패한다. 큰 그림은 `product/features/service-wiki/intent.md`(사람이 승인함)의 "쌓기(T-135)의 검사" 절에 있고, 거기 적힌 것은 다시 정하지 않는다. 관련 코드: `scripts/lib/verify/main.mjs`, `scripts/lib/verify/tasks.mjs`, `scripts/lib/task-records.mjs`, `scripts/lib/docs-index.mjs`, `scripts/check-docs.mjs`, `.claude/skills/pmx-run/SKILL.md`, `scripts/lib/auto/main.mjs`(리더 지시문).

## Q1. 검사를 어디에 두나
승인된 기획: 자율 작업의 리더는 PR 전에 가벼운 검사 명령을 돌린다.
- a (추천): `scripts/verify` 안에 둔다(`TASKS.md`의 verify 칸과 번호를 보는 자리). 같은 코드를 `node scripts/lib/verify/wiki-record.mjs`로 따로도 돌린다(1초 안쪽). PR의 "Verify (base checks)"가 main의 검사 코드로 보므로 PR이 검사를 느슨하게 고쳐도 걸린다.
- b: `npm run check:docs`에 넣는다. 새 명령이 없고 리더가 이미 돌린다. 대신 PR 자신의 검사 코드로만 보게 되고, 기준 브랜치를 verify와 따로 정한다.

## Q2. 작업 종류를 적는 모양
승인된 기획: `task:` 줄에 종류(기능, 버그, 구조 정리)를 함께 적는다. 구조 정리는 보지 않는다. 문서만 고치거나 기획만 하는 작업, 설정 정리의 종류는 정해져 있지 않다.
- a (추천): `- <date> task: T-135 (feature)`. 낱말은 `feature`, `bug`, `refactor`, `other`(문서 정리, 기획만, 잡일) 넷이고, `feature`와 `bug`만 검사한다.
- b: 셋만 두고, 동작이 바뀌지 않는 작업은 모두 `refactor`로 적는다.
- c: `other`도 검사한다(`wiki: none, <이유>`를 한 줄 더 쓰게 됨).

## Q3. 종류가 모르는 낱말이면(`(featrue)`)
- a (추천): 종류가 없는 것과 같게 알림만 낸다. 알림에 쓸 수 있는 낱말을 적는다.
- b: 새로 더한 줄이면 실패시킨다. 예전 기록의 `(이어서, 사람 세션)` 같은 줄은 새 줄이 아니라 걸리지 않는다.

## Q4. 적은 페이지를 어디까지 확인하나
적을 수 있는 곳은 위키 페이지, 결정 기록, 용어집, `PRODUCT.md`로 승인돼 있다.
- a (추천): 그 자리의 파일이고, 지금 있고, 이 변경에서 실제로 바뀌었는지까지 본다. 아직 위키로 옮기지 않은 주제 문서(`docs/topics/`)도 받는다(연결한 프로젝트에 남아 있을 수 있음).
- b: 자리와 있는지만 본다. 고치지 않은 페이지를 적어도 지나간다.
- c: a에서 `docs/topics/`는 뺀다.

## Q5. `wiki: none, <이유>`의 이유를 어떻게 보나
- a (추천): 비어 있거나 틀에 적힌 글 그대로(`<이유>`, `<why>`)면 실패. 내용이 맞는지는 검토자가 본다.
- b: 글자 수나 낱말로도 거른다.

## Q6. 위키 줄을 더하지 않고 끝낸 작업에 기능 폴더가 없으면
`-> feature:`가 없으면 읽을 `progress.md`가 없다.
- a (추천): 막지 않고 알림을 낸다. 승인된 규칙("종류가 없으면 막지 않음")과 같게 다룬다.
- b: 실패시킨다. 작은 잡일도 모두 폴더가 있어야 한다.
