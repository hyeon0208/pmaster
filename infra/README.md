# Infrastructure

```
infra/
  modules/app/                  # parts: inputs, outputs, and the resources PLAN.md approves
  environments/dev|prod/        # main, variables, outputs, versions, backend.tf: identical in every environment
    terraform.tfvars            # this environment's values (no secrets, tracked)
    backend.hcl                 # this environment's remote state: terraform init -backend-config=backend.hcl
```

환경 차이는 `terraform.tfvars`와 `backend.hcl` 값으로만 둔다. `.tf` 파일을 한 환경에만 고치지 않는다.

공급자, runtime, state backend, 데이터베이스 책임은 `PLAN.md`에서 승인된 후 `modules/app/`에 채운다. 처음 뼈대는 특정 클라우드에 묶이지 않고, state는 S3 방식 backend를 쓴다. 클라우드 이름 폴더는 만들지 않는다.

비밀값은 파일에 두지 않는다. Secret Manager 같은 저장소에 두고 `secret_ids`로 그 이름만 넘긴다. Terragrunt는 넣지 않는다. 필요한 프로젝트가 직접 추가한다.

에이전트는 `terraform apply`를 하지 않는다(`infra-check`: fmt·validate만).
