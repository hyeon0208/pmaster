# Remote state for prod. Create the bucket once by hand; the agent never applies.
bucket       = "app-tfstate"
key          = "prod/terraform.tfstate"
region       = "ap-northeast-2"
use_lockfile = true
