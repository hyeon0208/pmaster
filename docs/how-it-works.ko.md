# 동작 방식
<!-- updated: 2026-12-04 -->

언어: [English](how-it-works.md) | 한국어 | [中文](how-it-works.zh.md)

> 기능이 완성될 때마다 채운다.

## 흐름

프로젝트는 `scripts/pmx-init` 또는 `/pmx-start`로 시작한다(이미 있는 프로젝트는 `scripts/pmx-init --adopt`로 연결하고, 그 `checks`가 기본 백엔드·프론트 검사를 대신한다). 답은 `pmx-init.answers.json`과 `workflow.config.json`에 남는다. 기능마다 `pmx-plan`으로 기획하고(사람이 intent와 수용 기준 승인), `pmx-run`이 `SKILLS.md`에서 단계 스킬을 골라 구현한다.

## 검사와 verify

## agent와 판정자

자가 교정: `scripts/verify`가 실패마다 메인 checkout의 `.pmaster/mistakes.jsonl`에 작업과 실패 시그니처당 한 줄을 적는다(red 단계, detached HEAD, CI에서는 적지 않음. INCONCLUSIVE·flaky는 실수로 적지 않고 STOP은 적음). 같은 시그니처가 서로 다른 작업 `selfCorrect.threshold`개에서 실패하거나 사람이 계속 지킬 규칙을 말하면, `pmx-correct` 스킬(pmx-run 6절, 기능 커밋과 judge 뒤)이 검사나 안내 한 줄로 바꾼다. 새 검사는 `scripts/prove-check`로 증명한다(기준에서 통과, 재현만으로 통과, 둘을 합치면 실패). 보호 경로 변경은 사람이 `! git apply`로 적용하는 패치로 남고, agent가 적용하려 하면 guard가 막는다. 변경은 별도 `chore(correct)` 커밋으로 들어가고 judge가 다시 본다.

## 설정

[configuration.md](configuration.md)를 본다.
