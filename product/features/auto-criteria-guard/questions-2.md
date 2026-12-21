# auto-criteria-guard 결정 질문 2 (기획 검토에서 나옴)

앞 결정: guard(`scripts/lib/guard.mjs`)가 자율 작업 세션의 Edit·Write·MultiEdit 결과를 승인본(실행기 `run.json`의 저장값 먼저, 없으면 브랜치에서 항목이 읽히는 첫 커밋, main 항목은 main 값)과 JSON 값으로 견주어 다르면 막는다. 실행기 판정(`scripts/lib/auto/main.mjs` criteriaFacts, gate.mjs criteriaReasons)은 그대로 남는다.

## Q7. 실행기 판정과 어긋나지 않게 하는 방법

- (a, 추천) "첫 커밋 승인본"과 `withMain`·`same`·`itemsOf`를 작은 새 모듈(`scripts/lib/auto/criteria.mjs`)로 옮겨 실행기와 guard가 함께 쓰고, guard는 쓰기 결과를 메모리에서 계산해 그 파일 하나만 견준다. 일치는 "여러 쓰기마다 guard가 막는 것 = 그 결과를 커밋했을 때 실행기가 바뀌었다고 하는 것" 테스트로 묶는다.
- (b, 기획 검토자 추천) guard가 쓰기 결과로 임시 git 객체(blob·tree·commit, ref는 안 바꿈)를 만들고 실행기의 `criteriaFacts`·`criteriaReasons`를 그대로 부른다. 어긋날 여지가 구조적으로 없다. 대가: guard가 `auto/main.mjs`(GitHub·교차 검토 모듈까지)를 읽고, `main.mjs`가 이미 guard를 읽어 서로 읽는 구조가 되며, hook이 저장소 `.git/objects`에 객체를 쓴다. acceptance.json 쓰기마다 git 호출이 늘어난다.
- (c) 승인된 파일은 모든 쓰기를 막고 되돌리기는 `git checkout`만 안내(되돌림 허락 없음).

## Q8. guard가 `run.json`의 저장된 승인본을 믿어도 되나

`run.json`은 `~/.pmaster/auto/<저장소>/`에 있고, guard는 이 폴더에 대한 Edit·Write와 읽을 수 있는 Bash 쓰기를 이미 막는다(`node -e` 같은 우회는 못 막음). 바꿔도 실행기는 자기 메모리 값으로 판정하므로 잃는 것은 시간뿐이다.
- (a, 추천) 믿고, 남는 우회는 알려진 한계에 적는다.
- (b) guard는 git 기록만 본다(기준 커밋을 고쳐 쓰면 실행기와 다른 승인본).
