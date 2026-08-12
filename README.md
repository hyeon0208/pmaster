# project-temp

새 서비스의 공통 시작점이다. 이 저장소를 직접 서비스로 사용하지 말고, `new-full-project` 스킬로 복제해 초기화한다.

## Template Version

초기 템플릿이다. 서비스 저장소를 생성할 때 사용한 Git tag 또는 commit을 이 문서에 기록한다.

## Layout

* `frontend/`: 승인된 프론트엔드 프로필
* `backend/`: Kotlin Spring Boot API
* `design/`: 화면 디자인과 구현 메모가 있는 Pencil 파일
* `docs/`: ADR과 구현 레퍼런스
* `infra/`: 승인된 공급자용 Terraform
* `.github/`: CI와 배포 워크플로

## Validation

```sh
cd frontend && npm install && npm run check
cd ../backend && ./gradlew test
```

Terraform은 공급자와 환경이 결정된 뒤 해당 환경 디렉터리에서 검증한다.

백엔드 JVM 버전은 `PLAN.md`에서 서비스별로 승인한다. 템플릿 기본값은 Java 25이며, `backend/build.gradle.kts`, `backend/Dockerfile`, GitHub Actions가 같은 값으로 유지돼야 한다.

## Environment Configuration

Spring Boot 공통 설정은 `backend/src/main/resources/application.yml`에 두고, 환경별 설정은 `application-local.yml`, `application-dev.yml`, `application-prod.yml`로 분리한다. 테스트는 `src/test/resources/application-test.yml`의 `test` 프로필을 사용한다.

루트 `.env.example`은 배포 환경 또는 로컬 실행 도구·IDE에서 주입할 외부 입력값의 계약이다. Spring Boot가 이 파일을 자동으로 읽지는 않으며, 실제 `.env`는 Git에 추가하지 않는다.
