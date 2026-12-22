# ci-speed 진행 기록

T-075: CI와 작업 속도(PR 3).

- 2026-12-22 task: T-075
- 2026-12-22 reviewers: 1 (by hyeonjun)
- 2026-12-22 approved: intent and acceptance (5 items) by hyeonjun
- 2026-12-22 approval: PR 3의 내용을 설명한 뒤 받은 답 "네 PR 3으로 진행해줘", "CI 도 의존성 없는 잡들은 병렬로 실행됏으면 좋겠는데 CI도 너무 느려", 기준 목록을 보여 준 뒤 받은 답 "pr2, pr3는 승인할테니 너가 직접 머지하고 작업 계속 이어가." (머지는 규칙대로 사람이 한다)
- 2026-12-22 review: code 1 reviewers, 5 findings (4 fixed, 1 is a step for a person after the merge), 같은 검토자의 재검토 뒤 CLEAR
- 2026-12-22 self-correct: nothing due
- 2026-12-22 re-review: CLEAR (content:b44bb3b7febc)
- 2026-12-23 re-review: CLEAR (content:3791f5fd1130)
- 2026-12-23 note: 위 줄은 #90 뒤의 main으로 옮긴 다음의 값. git range-diff로 검토받은 패치와 같음을 확인했고(다른 것은 CHANGELOG.md에서 놓인 자리뿐) 검토자를 다시 부르지는 않음
- 2026-12-23 note: CI가 테스트 안의 예시 글자를 건너뛴 테스트로 세어 예시 파일로 옮김. 새 검토자가 이 수정과 위의 옮기기를 확인
- 2026-12-23 re-review: CLEAR (content:ca005aed4e2b)
- 2026-12-22 note: 구현과 검토를 저장소 밖 복사본에서 끝낸 뒤 보호된 파일의 패치를 한 번만 부탁하기로 함
