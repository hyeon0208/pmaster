---
description: Read when you wonder how pmaster's CI decides which machine runs which test file, how to bring scripts/test/file-times.json up to date, or why auto-handover-work-2.test.mjs only imports another test file.
---
# 0057 CI는 테스트 파일을 걸린 시간으로 나누고, 긴 파일 하나는 둘이 나눠 돌린다

- 날짜: 2026-12-29
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/ci-by-time/` (TASKS.md T-238)
- 0055의 "Node의 `--test-shard`로 테스트 파일을 나눠 돌린다"를 바꾼다. 0055의 나머지는 그대로다

## 맥락

네 대가 모두 끝나야 판정 작업이 시작하므로 가장 늦은 대가 기다리는 시간을 정한다. `--test-shard`는 이름순으로 나눠 네 대가 195초, 321초, 205초, 586초였다(2026-12-28, PR #219). 파일 하나는 한 대에서만 돌아, 가장 긴 파일(CI에서 337초)보다 짧아질 수도 없었다. 이 작업은 `auto-handover-work.test.mjs`를 나눈다. 개발 컴퓨터에서는 이것만 유난히 길지 않다: 나누지 않고 함께 돌리면 `auto-merged-early` 379초, `auto-handover-work` 369초, `auto-resume-record` 365초로 비슷하다.

## 선택지

| 무엇 | 고른 것 | 고르지 않은 것 |
|---|---|---|
| 걸린 시간을 아는 곳 | 저장소의 표 `scripts/test/file-times.json` | 파일 크기로 짐작(이 테스트들은 대부분 프로세스를 기다려 크기와 맞지 않음), CI의 앞 실행에서 가져오기(`.github/`와 권한을 바꿔야 함) |
| 긴 파일 | 테스트는 그대로 두고, 둘째 파일이 불러 절반을 맡음 | 테스트를 다른 파일로 옮기기(파일마다 테스트와 assertion 수를 세는 검사가 지운 것으로 봄), 그 검사를 느슨하게 하기 |

## 결정

`suite-part.mjs`가 폴더의 테스트 파일을 긴 것부터, 그때까지 맡은 시간이 가장 적은 대에 준다. 표는 고르게 하는 데만 쓴다: 파일 목록은 늘 폴더에서 얻고, 표에 없거나 값이 이상한 파일은 평균으로 친다. 표가 낡아도 빠지는 테스트는 없다.

`auto-handover-work.test.mjs`의 테스트는 `side-by-side.mjs`의 `testInTwo`로 적는다. `suite-part.mjs`가 돌릴 때만 그 파일과 `auto-handover-work-2.test.mjs`가 절반씩 돌리고, 다른 때는 앞의 파일이 모두 돌린다. 앞의 파일은 시작할 때 둘째 파일을 실제로 띄워 누구의 테스트를 돌리는지 묻고, 자기 것이 아니면 실패한다. 다른 때 둘째 파일에는 앞의 파일이 모두 돌린다고 말하는 테스트 하나만 있다.

결과를 믿는 조건은 더 엄격해진다.

- 테스트가 하나도 없는 파일은 통과한 기록으로 치지 않는다(Node는 그런 파일도 통과로 적는다).
- `side-by-side.mjs`를 바꾼 변경은 판정 작업이 직접 돌린다. CI에서 어느 절반이 도는지를 이 파일이 정하기 때문이다.
- 완료 기준이 앞의 파일을 부르면 두 파일의 기록을 함께 본다. 어느 한쪽에라도 돌았다는 테스트가 없으면 그 기준을 직접 돌린다.

## 표를 새로 고치는 법

각 대는 파일마다 걸린 초를 `part-<번호>.times.json`에 남기고, 그것은 `suite-part-<번호>`로 올라간다. 네 개를 합친 것이 새 표다.

```bash
gh run download <실행 번호> --pattern 'suite-part-*' --dir <빈 폴더>
jq -S -s add <빈 폴더>/*/part-*.times.json > scripts/test/file-times.json
```

## 결과

- 처음 표는 CI가 아니라 개발 컴퓨터의 시간이다: 53개는 CI처럼 셋씩 함께 돌려 잰 것이고(2026-12-29), 나머지는 2026-12-23의 기록을 두 번 다 잰 파일 넷의 비율로 맞춘 어림이다. 실제로 얼마나 빨라지는지는 머지된 뒤의 CI에서 재고 표를 바꾼다(T-239).
- 이득은 대부분 시간대로 나누는 데서 온다. 개발 컴퓨터의 표로 셈하면 파일 하나를 나눈 것만으로는 가장 늦은 대가 빨라지지 않는다: 비슷하게 긴 파일 둘이 남아 있다. 그 둘도 나눌지는 CI의 시간을 보고 정한다(T-239).
- `side-by-side.mjs`를 바꾼 PR은 판정 작업이 다시 모두 돌려 오래 걸린다.
- 다른 파일이 가장 길어지면 같은 방법으로 나눈다: `testInTwo`로 바꾸고 `<이름>-2.test.mjs`를 만든다.
