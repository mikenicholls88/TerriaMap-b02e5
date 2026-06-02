#!/usr/bin/env bash
#
# One-step TerriaMap deploy to AWS (Docker → ECR → CloudFormation EC2).
#
# Prerequisites:
#   - AWS CLI v2 configured (aws sts get-caller-identity works)
#   - Docker running
#   - yarn + deploy/bootstrap.sh deps OR pre-built docker context from this repo
#
# Usage:
#   ./deploy/aws/one-click-deploy.sh
#   AWS_PROFILE=myprofile AWS_REGION=ap-southeast-2 ./deploy/aws/one-click-deploy.sh
#
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

AWS_PROFILE="${AWS_PROFILE:-default}"
AWS_REGION="${AWS_REGION:-ap-southeast-2}"
STACK_NAME="${STACK_NAME:-terriamap}"
ECR_REPO="${ECR_REPO:-terriamap}"
IMAGE_TAG="${IMAGE_TAG:-latest}"

export AWS_PROFILE AWS_REGION

echo "==> Checking AWS credentials..."
ACCOUNT_ID="$(aws sts get-caller-identity --query Account --output text)"
echo "    Account: ${ACCOUNT_ID}  Region: ${AWS_REGION}"

ECR_URI="${ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
IMAGE_URI="${ECR_URI}/${ECR_REPO}:${IMAGE_TAG}"

echo "==> Ensuring ECR repository ${ECR_REPO}..."
aws ecr describe-repositories --repository-names "${ECR_REPO}" >/dev/null 2>&1 ||
  aws ecr create-repository --repository-name "${ECR_REPO}" >/dev/null

echo "==> Logging in to ECR..."
aws ecr get-login-password --region "${AWS_REGION}" |
  docker login --username AWS --password-stdin "${ECR_URI}"

echo "==> Building TerriaMap Docker image (bundles TerriaJS; may take several minutes)..."
if [[ ! -f "${ROOT}/terriajs/package.json" && ! -L "${ROOT}/terriajs" ]]; then
  bash "${ROOT}/deploy/bootstrap.sh"
fi

node deploy/docker/create-docker-context.js \
  --build \
  --push \
  --repository="${ECR_URI}/" \
  --name "${ECR_REPO}" \
  --tag "${IMAGE_TAG}"

echo "==> Resolving default VPC and a public subnet..."
VPC_ID="$(aws ec2 describe-vpcs --filters Name=isDefault,Values=true --query 'Vpcs[0].VpcId' --output text)"
if [[ "${VPC_ID}" == "None" || -z "${VPC_ID}" ]]; then
  echo "ERROR: No default VPC. Set VPC_ID and SUBNET_ID env vars and extend this script."
  exit 1
fi
SUBNET_ID="$(aws ec2 describe-subnets \
  --filters "Name=vpc-id,Values=${VPC_ID}" "Name=map-public-ip-on-launch,Values=true" \
  --query 'Subnets[0].SubnetId' --output text)"

echo "    VPC: ${VPC_ID}  Subnet: ${SUBNET_ID}"

KEY_PARAM=()
if [[ -n "${KEY_NAME:-}" ]]; then
  KEY_PARAM=(KeyName="${KEY_NAME}")
fi

echo "==> Deploying CloudFormation stack ${STACK_NAME}..."
aws cloudformation deploy \
  --stack-name "${STACK_NAME}" \
  --template-file deploy/aws/cloudformation/terriamap-ec2.yaml \
  --parameter-overrides \
  ImageUri="${IMAGE_URI}" \
  VpcId="${VPC_ID}" \
  SubnetId="${SUBNET_ID}" \
  "${KEY_PARAM[@]}" \
  --capabilities CAPABILITY_IAM \
  --no-fail-on-empty-changeset

MAP_URL="$(aws cloudformation describe-stacks \
  --stack-name "${STACK_NAME}" \
  --query "Stacks[0].Outputs[?OutputKey=='MapUrl'].OutputValue" \
  --output text)"

echo ""
echo "Deploy complete."
echo "  Map URL:  ${MAP_URL}"
echo "  Stack:    ${STACK_NAME}"
echo "  Image:    ${IMAGE_URI}"
echo ""
echo "Wait 2–3 minutes for Docker pull on first boot, then open the Map URL."
echo "Teardown: aws cloudformation delete-stack --stack-name ${STACK_NAME}"