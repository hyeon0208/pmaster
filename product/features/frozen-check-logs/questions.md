# frozen-check-logs 결정 질문 (scripts/pmx-auto decide, 2026-12-23)

계획 전체는 `product/features/frozen-check-logs/intent.md`.

배경: 자율 작업 실행기의 `frozenChecks`(`scripts/lib/auto/main.mjs`)는 커밋 하나를 임시 worktree에 받아 시작 때 복사해 둔 `scripts/verify --all`과 `scripts/audit-run`을 돌리고, 끝나면 그 worktree를 지운다. 검사의 로그와 `result.json`은 그 안의 `.pmaster/evidence`에 있어 함께 사라진다. 리더는 출력의 마지막 4000자만 받는다. 특히 flaky(실패 뒤 재실행 통과) 줄은 `flaky check root-test-scripts (log <지워진 경로>)`뿐이라 어느 테스트인지 알 수 없다. 최종 점검이 실패하면 고치는 작업의 리더는 "전체 검사: NOT VERIFIED"라는 말만 받는다.

1. **실패한 테스트 이름을 뽑는 곳**: (a) `scripts/verify`가 실패·flaky 줄 밑에 이름을 적고 `result.json`에도 남기며, 실행기는 그것을 읽음(추천. 판정은 그대로. CI가 판정하는 저장소에서는 작업마다 고정 검사를 돌리지 않고 CI 로그 끝부분을 리더에게 주는데, 그 로그에도 이름이 들어감. 대신 검사 스크립트인 `scripts/lib/verify/`를 건드림) (b) 실행기가 남긴 로그를 읽어 뽑음(verify는 그대로. CI와 평소 verify의 flaky는 여전히 이름이 없고, 로그의 꼴을 실행기도 알아야 함).
2. **남기는 것**: (a) 통과하지 못한 고정 검사 한 번의 증거 폴더 전체와 verify·audit-run의 출력(추천. 고르는 코드가 없고 옆 검사의 로그도 원인 찾기에 쓰임. 보통 몇 MB이고, 로그 하나가 최대 128MB까지 갈 수 있음) (b) 실패·flaky인 검사의 로그만.
   둘 다 `~/.pmaster/auto/<저장소>/runs/<id>/checks/`에 두고 실행 기록과 함께 지워진다(최근 10번).
3. **보고서(공개 저장소면 공개 이슈)에 싣는 것**: (a) 검사 이름, 실패한 테스트 이름, `~`로 줄인 로그 자리만(추천. 오류 글에는 이 컴퓨터의 경로나 값이 섞일 수 있음) (b) 첫 오류 줄도 함께.
4. **결국 고쳐져 머지된 작업**: (a) 작업별 내역에 "실패한 검사" 줄을 남김(추천. T-046의 flaky가 바로 이 경우라, 없으면 아침에 알 수 없음) (b) 보류된 작업에만.

---

두 번째로 물은 것 (기획 리뷰 뒤):

배경: T-054는 "실패한 고정 검사의 로그 남기기"다(왜: 실행기가 검사 폴더를 지우면서 로그도 지워, 어느 테스트가 실패했는지 알 수 없음). 이미 정한 것: `scripts/verify`가 실패·flaky 줄 밑에 `failed tests: …`로 테스트 이름을 적고 `result.json`에도 남긴다. 실행기는 통과하지 못한 고정 검사의 증거 폴더를 실행 기록 폴더에 복사하고, 검사 이름·테스트 이름·로그 자리를 리더와 아침 보고서에 넘긴다.

기획 검토자의 지적: 이 저장소처럼 CI가 판정하는 곳(`needPR`·`autoCommit`·`autoPush`와 `Verify (base checks)`)에서는 `.github/`·`package.json`·`workflow.config.json`을 바꾸지 않은 작업은 작업마다 고정 검사를 돌리지 않고 CI만 본다(`ciChecksAlone`). 최종 점검의 고정 검사는 늘 돈다. 그래서 작업의 CI가 flaky로 실패하면 이름은 CI 로그 끝부분(`failedLogs`)을 받는 리더와 GitHub의 CI 로그에는 나오지만, 아침 보고서에는 `ci: failure`라고만 나온다. CI의 로그와 증거(`verify-evidence`)는 GitHub에 남아 지워지지 않는다.

1. **CI에서 실패한 테스트 이름도 아침 보고서에 실을까**: (a) 이번에 함께: 실행기가 받은 CI 로그에서 `failed tests:` 줄을 뽑아 CI 링크와 보고서에 실음(CI 로그의 꼴을 읽는 코드와 테스트가 늘고, 작업의 말인 "고정 검사"보다 넓어짐) (b) 이번에는 하지 않고 한계로 적고 TASKS.md에 다음 작업으로 남김(추천: 지워지는 로그가 아니고, 사람은 PR의 CI 화면에서 이름을 볼 수 있음).

정정: "지워지지 않는다"는 틀림. CI의 로그와 증거는 실행기가 지우지 않을 뿐이고 GitHub의 보관 기간(기본 90일, 의견 하나가 문서로 확인)이 지나면 없어진다. 의견은 모두 첫 네 질문에 (a), 이 질문에 (b).
