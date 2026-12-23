---
description: Read when you wonder why autonomous work judges commits in a repository of its own, why the checks and reviewers have no git worktree, why a shallow or partial clone cannot be used, or want to change where the runner reads a commit.
---
# 0023 자율 작업은 커밋을 따로 만든 저장소에서 판정한다

- 날짜: 2026-12-24
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/shared-git-state/` (TASKS.md T-087)

## 맥락

리더, 고정 검사, 검토자의 폴더는 모두 사람의 저장소에 붙은 git worktree라 `.git` 하나를 함께 썼다. 그 폴더의 상태에 따라 git이 보여 주는 내용이 달라질 수 있는데 push는 커밋을 그대로 올린다. 검사한 것과 머지되는 것이 달라질 수 있었다. T-051은 알려진 표시 둘을 막았지만 다른 것이 남았다. 작업을 동시에 돌리면(T-106) 한 리더의 앞뒤 비교로는 다른 리더가 바꾼 것을 가릴 수도 없다.

이 저장소는 공개이므로 자세한 방법은 적지 않는다. 무엇을 지키는지는 `scripts/test/shared-git-state.test.mjs`가 확인한다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 판정하는 쪽이 자기 저장소에서 읽음 | 아직 모르는 상태도 닿지 않음. 고정 검사와 검토가 바꾼 것도 사람에게 닿지 않음 | 폴더가 사람의 저장소를 몰라 의존성·guard·서버 이름을 따로 알려야 함. 이력이 온전하지 않은 저장소에서는 못 씀 |
| 표시를 하나씩 더 막음 | 적게 바꿈 | 막을 때마다 다음 것이 남음. 동시에 돌리면 비교가 맞지 않음 |
| 리더에게 따로 복제한 저장소를 줌 | 사람의 저장소가 깨끗함 | 고정 검사와 검토자도 리더의 코드를 돌리므로 그것만으로는 모자람 |

## 결정

- 실행기는 main과 그 회차의 커밋을 자기 저장소로 받아 와 확인하고, 판정에 쓰는 것을 모두 거기서 읽는다. 최종 점검도 같다.
- 고정 검사와 검토자는 저마다 자기 `.git`이 있는 폴더에서 돈다. 객체는 그 저장소에서 빌려 읽는다.
- 회차마다, 고정 검사 뒤, 머지 판정 직전에 새로 만든다.
- 만들지 못하면 그 작업을 보류한다. 함께 쓰는 `.git`으로 대신하지 않는다. `scripts/pmx-auto check`가 미리 한 번 만들어 본다.
- origin에서 main을 받지 못하면 이 컴퓨터의 main으로 대신하지 않고 보류한다.
- 리더 세션 앞뒤의 비교는 남긴다. 바뀐 상태는 사람의 폴더에도 남으므로 멈추고 알려야 한다.
- 리더, 리베이스, push는 지금처럼 사람의 저장소에서 한다.

## 이유

의견 셋이 첫째 선택지로 일치했다. 이 저장소에서 한 번 만드는 데 0.2초, 3.6MB가 들어 회차마다 여러 번 만들어도 된다. 객체까지 폴더마다 복사하면 큰 저장소에서 검토자 수만큼 늘어나므로 빌려 읽는다.

잃는 것: 이력이 잘렸거나 일부만 받은 저장소에서는 자율 작업을 쓸 수 없고, 검토자 세션에 사람이 쌓은 Claude 기억이 들어가지 않는다. 남은 한계는 `docs/topics/autonomous-work.md`의 "알려진 한계"에 있다.
