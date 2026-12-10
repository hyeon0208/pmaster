# Remote state for dev. Create the bucket once by hand; the agent never applies.
bucket       = "app-tfstate"
key          = "dev/terraform.tfstate"
region       = "ap-northeast-2"
use_lockfile = true
