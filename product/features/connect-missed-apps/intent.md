# 연결할 때 빠지는 앱 고치기 (connect-missed-apps) intent

- 상태: 자율 작업이 쓰고 T-218가 이어받음 (2026-12-27)
- 종류: 버그 (TASKS.md T-218, 앞 작업 T-208)

## 무엇이 잘못됐나

기존 프로젝트를 연결할 때 앱을 모두 찾아 제안하는 기능(`app-folders-connect`)은 #197로 main에 들어갔다. 그 뒤에 온 검토에서 앱이 빠지는 경우가 나왔다.

1. CI의 설치 줄이 화면 앱이 있는지로 정해졌다. 서버 역할만 있는 npm 앱은 설치되지 않고, npm이 아닌 화면 앱만 있으면 없는 `frontend/`를 설치하려다 실패한다.
2. Spring Boot 앱을 빌드 파일의 `org.springframework.boot`, `spring-boot` 글자로만 알아봤다. version catalog나 자체 플러그인을 쓰면 찾지도 묻지도 않는다.
3. 다른 앱 안에 있는 모르는 앱은 묻지 않고, 사람이 고친 답 파일로 돌리면 남은 질문이 사라진다.

## 고침

- 설치 줄과 Java는 목록과 검사에서 정한다.
- `@SpringBootApplication`이나 플러그인을 켠 줄이 있으면 Spring Boot 앱으로 본다.
- 모르는 폴더는 어디에 있든 묻고, 고친 목록이 정한 것만 질문에서 뺀다.

## 범위 밖

- `app-folders-connect`의 완료 기준. 사람이 승인한 것이라 바꾸지 않는다.
- `apps`가 없는 옛 답 파일과 이미 연결한 프로젝트. 전과 같다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- Flutter, React Native 같은 모바일 앱의 `android/`는 묻지 않음: 따로 배포하는 앱이 아니라 그 앱의 일부임. 서버나 웹 옆의 `android/`는 물음
- 급하지 않은 지적(검사 이름이 겹치는 두 폴더, workspace에 들지 않는 앱 등)도 함께 고치되 완료 기준에는 넣지 않음. 테스트로만 지킴

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 없음
