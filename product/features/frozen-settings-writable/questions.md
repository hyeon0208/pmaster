# T-113에서 정할 것

자율 작업의 고정 검사(`scripts/lib/auto/main.mjs`의 `frozenChecks`)는 검사할 커밋의 폴더에 고정 `workflow.config.json`(읽기 전용 0444)을 `cpSync`로 덮는다. 권한까지 복사돼, 그 파일을 고치는 테스트가 고정 검사에서만 EACCES로 실패한다. 기획은 `product/features/frozen-settings-writable/intent.md`.

## 1. 어떻게 쓸 수 있게 하나

- (a, 추천) 있던 것을 `rmSync`로 지우고 고정 설정의 내용만 `writeFileSync`로 새로 씀. 브랜치가 그 자리에 둔 링크를 따라가지 않음(지금의 `cpSync`도 링크를 바꿔치기함).
- (b) `cpSync`를 두고 뒤에 `chmodSync`로 소유자 쓰기를 더함.
- (c) `writeFileSync`만 씀. 링크면 폴더 밖의 파일을 덮어쓰므로 추천하지 않음.

## 2. 쓸 수 있게 하면 잃는 것이 있나

검사할 폴더는 브랜치의 코드가 도는 곳이고 폴더 자체에 쓸 수 있어, 지금도 읽기 전용 파일을 지우고 새로 만들거나 권한을 바꿀 수 있다. 그래서 지키던 것이 없다고 보고 `CHANGELOG.md`에 `WEAKER`로 적지 않으려 한다. 맞나?
