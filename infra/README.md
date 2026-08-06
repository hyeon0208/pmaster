# Infrastructure

Terraform은 `modules/`와 `environments/<environment>/` 구조를 사용한다. 공급자, runtime, state backend, 데이터베이스 책임이 `PLAN.md`에서 승인된 후 해당 구성만 생성한다.

민감 값은 `terraform.tfvars.example`에 키 이름만 두고 실제 값은 GitHub Environment Secret 또는 안전한 실행 환경에서 전달한다.
