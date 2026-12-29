## Review (plan) 2026-12-29 14:37 wiki-in-services

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/git-config.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

### 버그 관점

- **계획에서 수정:** 기존 파일 보존 기준이 충돌합니다. 수정된 파일을 “묻는다”고 하면서도 “그 자리에 남긴다”고 합니다. 미리보기와 승인 전에는 유지하고, 승인 후 선택에 따른 결과를 명시하세요. `docs/configuration.md`가 사용자 문서인지 pmaster 문서인지 식별하는 기준도 필요합니다.
- **사람의 결정 필요:** 수정된 기존 파일과 새 위치에 이미 수정된 파일이 동시에 있으면 어느 내용을 사용할까요? 선택지는 기존 파일 유지, 새 파일 유지, 수동 병합입니다. **수동 병합을 권장**합니다. 승인 없이 어느 쪽도 덮어쓰지 않아야 합니다.
- **계획에서 수정:** 첫 페이지의 “승인한 것만”을 검증하려면 일부 승인·전체 거절·기존 위키 페이지와 이름 충돌 시 동작을 명시하세요. “아무것도 쓰지 않음”이 미리보기 파일까지 포함하는지도 구분해야 합니다.
- **계획에서 수정:** 첫 기획 승인과 제품 정책 작업 승인 중 언제 `overview.md`가 생기는지 기준을 통일하세요. 사람의 확인이 필요한 실제 답변·페이지 품질도 자동 테스트 통과와 별도로 완료 판정에 포함해야 합니다.

### 새 출발 관점

- **사람의 결정 필요:** 네 문서를 프로젝트마다 복사하는 대신 중앙 사용법으로 링크하는 대안이 있습니다. 복사는 오프라인 접근과 버전 고정에 유리하고, 링크는 번역·업데이트·충돌 관리가 단순합니다. **프로젝트별 오프라인 사용이 필수가 아니라면 중앙 링크를 권장**합니다.

### 구조·운영 관점

- **계획에서 수정:** 문서 언어 변경 시 기존 복사본과 사용자 수정본을 어떻게 처리하는지 정하세요. 반복 업데이트의 결과가 안정적인지, 중단 후 재실행해도 파일을 잃지 않는지도 검증 기준에 넣으세요.
- **계획에서 수정:** 경로와 파일명이 외부 링크·자동화에 쓰일 수 있으므로 “되돌리기 어려운 결정 없음”은 재검토해야 합니다. 이전 경로의 호환 여부와 변경 안내를 명시하세요. 로그 수준·알림·성능은 제시된 범위에서 중요한 추가 요구가 보이지 않습니다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 intent와 acceptance 기준만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 수정된 파일을 "묻는다"와 "남긴다"가 섞임 (bugs-1) | 고침 | 고르기 전에는 그대로, `new`를 고르면 지워진다고 적음 |
| 예전 자리와 새 자리를 둘 다 고친 경우 (bugs-1) | 고침 | 둘 다 그대로 둠. 합치는 것은 사람이 함 |
| `docs/configuration.md`가 누구 것인지 (bugs-1) | 고침 | 설치 기록의 지문으로 가린다고 적음 |
| 일부 승인, 거절, 이름 충돌 (bugs-1) | 그대로 둠 | `pmx-wiki`의 승인 규칙이 이미 정함(거절한 것만 빼고 씀, 같은 주제는 있는 페이지를 고침) |
| `overview.md`가 언제 생기는지 (bugs-1) | 고침 | 제품 정책을 승인한 때 |
| 문서 언어를 바꾼 경우, 다시 돌린 경우 (bugs-1) | 그대로 둠 | 업데이트가 이미 옆 작업 폴더에 쓰고, 고치지 않은 파일만 바꿈 |
| 경로가 바깥에서 쓰일 수 있어 되돌리기 어려움 (bugs-1) | 그대로 둠 | 자리는 다시 옮길 수 있음. 업데이트 `Notes`와 CHANGELOG가 알림 |
| 첫 페이지에 비밀과 개인정보 기준이 없음 (security-2) | 고침 | `first-pages`에 더함 |
| 이미 있는 `docs/pmaster/`, 링크인 폴더 (security-2) | 고침 | `connected`, `update-moves-usage`에 더함 |
| 이미 연결한 서비스가 첫 페이지 기능을 모름 (security-2) | 고침 | 업데이트 `Notes` |
| `PLAN.md`가 없는 파일을 가리킴 (security-2) | 고침 | 틀의 경로를 바꾸고 `Notes`로 알림 |
| 자기 문서 프로젝트의 지침이 다름 (security-2) | 고침 | `two-places`를 나눠 적음 |
| 문구 검사에 그침, 사람이 보는 단계 (security-2) | 고침 | 만든 프로젝트의 파일에서 확인하고, 못 본 것은 `확인 못 함`으로 남김 |
| 업데이트의 경우가 부족함 (security-2) | 고침 | 언어, 연결, 기록 없음을 더함 |
| 이름이 맞는 테스트가 없어도 통과 (security-2) | 고침 | 첫 커밋에 여섯 항목의 실패하는 테스트를 모두 넣음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 프로젝트마다 복사하지 않고 중앙 사용법으로 링크 | keep | 고른 언어로 프로젝트에 넣는 것은 사람이 승인함. 링크하면 프로젝트가 가진 버전과 설명이 달라짐 |

