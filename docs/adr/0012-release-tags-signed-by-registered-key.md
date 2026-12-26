---
description: Read when you wonder why pmx-update checks a release tag's signature only once a key is registered, where the trusted keys live, or want to change the signing policy.
---
# 0012 릴리스 태그는 프로젝트에 등록된 열쇠의 서명이어야 한다

- 날짜: 2026-12-18
- Status: accepted — 자율 작업이 정하고 hyeonjun이 2026-12-23에 확정함(TASKS.md T-036)
- 기능: `product/features/pmx-update-followups/` (TASKS.md T-035 ③)

## 맥락

pmx-update는 원본에서 받은 새 릴리스의 코드를 미리보기 때부터 프로젝트에서 돌린다. 저장소나 태그가 바뀌면 그 코드가 그대로 돈다. 지금 릴리스(v1.0.0)는 서명이 없고, 열쇠는 정비하는 사람만 만들 수 있다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 설치된 릴리스의 열쇠 목록, 열쇠가 있으면 요구 | 새 릴리스가 자기를 보증하지 않음, 지금 업데이트를 막지 않음 | 열쇠가 든 릴리스를 설치한 다음부터만 들음, 열쇠를 모두 잃으면 새 클론이 필요 |
| 지금부터 서명 없으면 거절 | 처음부터 강함 | 서명된 릴리스가 없어 모든 업데이트가 막힘 |
| 서명 상태만 보임 | 막히는 일 없음 | 경고를 넘기면 그대로 돎 |

## 결정

시작기(`scripts/lib/update/run.mjs`)가 릴리스의 코드를 돌리기 전에 자기 옆 `allowed_signers`로 확인한다(`signature.mjs`). 열쇠가 없으면 `signature: not checked`를 보이고 진행한다. 열쇠가 있으면 그 열쇠의 ssh 서명이고 태그 안 이름이 태그 이름과 같을 때만 진행하고, 확인할 수 없는 것도 거절한다. OpenPGP·X.509 서명은 사용자의 열쇠고리로 판단되므로 받지 않는다. 목록의 줄이 빠지거나 더해지는 업데이트는 WEAKER다. 원본이 어디든 같다(포크는 자기 열쇠를 넣는다).

## 결과

- 사람이 pmx-update가 든 첫 릴리스를 태그하기 전에 열쇠와 예비 열쇠를 등록해야 첫 설치본부터 보호된다(TASKS.md). 순서는 `docs/wiki/operations/release-signing.md`.
- 테스트는 자기 열쇠를 만들고, 테스트용 릴리스의 목록은 비운다. 실제 열쇠를 등록해도 깨지지 않는다.
