# Deploy TerriaMap to AWS (one command)

TerriaMap runs as a **single Docker container** (`terriajs-server` on port 3001). The simplest AWS path is:

1. Build the image (TerriaJS is bundled automatically).
2. Push to **Amazon ECR**.
3. Launch one **EC2** instance via CloudFormation.

No database. No separate static host or proxy functions.

## Prerequisites

- [AWS CLI v2](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) with credentials (`aws sts get-caller-identity`)
- [Docker](https://docs.docker.com/get-docker/)
- Node 20+ and Yarn 1.x (for the Docker build context), **or** run from a machine that already ran `yarn setup`

Optional: `export AWS_PROFILE=your-profile` and `export AWS_REGION=ap-southeast-2` (default region).

## One-step deploy

From the repository root:

```bash
chmod +x deploy/aws/one-click-deploy.sh
./deploy/aws/one-click-deploy.sh
```

Or via npm/yarn:

```bash
yarn deploy:aws
```

When the stack finishes, the script prints a **Map URL** (`http://<public-ip>/`). Allow **2–3 minutes** after `CREATE_COMPLETE` for the instance to pull the image and start the container.

### Teardown

```bash
aws cloudformation delete-stack --stack-name terriamap
```

Also delete the ECR repository if you no longer need it.

## What gets created

| Resource | Purpose |
|----------|---------|
| ECR repository `terriamap` | Stores your Docker image |
| CloudFormation stack `terriamap` | EC2 + security group (port 80) + IAM (ECR pull) |
| EC2 instance | Runs `docker run -p 80:3001 <image>` |

Template: [deploy/aws/cloudformation/terriamap-ec2.yaml](../../deploy/aws/cloudformation/terriamap-ec2.yaml)

## Customization

| Variable | Default | Meaning |
|----------|---------|---------|
| `AWS_PROFILE` | `default` | AWS CLI profile |
| `AWS_REGION` | `ap-southeast-2` | Region for ECR and stack |
| `STACK_NAME` | `terriamap` | CloudFormation stack name |
| `ECR_REPO` | `terriamap` | ECR repository name |
| `IMAGE_TAG` | `latest` | Docker tag |
| `KEY_NAME` | _(empty)_ | Optional EC2 SSH key pair |

For HTTPS, custom domains, or autoscaling, use [deploy/helm](../../deploy/helm) or [deploy/kubernetes](../../deploy/kubernetes) instead of this demo stack.

## Legacy Terria v7 deploy (tag + Auto Scaling + Route 53)

The old `yarn deploy` flow (S3 tarball, Auto Scaling Group, ELB, date-based git tags) lives on the **`master`** branch and targeted TerriaJS 7. It is **not** maintained on `main`. See [deploying-to-aws-legacy.md](./deploying-to-aws-legacy.md) if you still need that process.

## Other AWS options

| Approach | When to use |
|----------|-------------|
| **Docker + ECS/Fargate or EKS** | Production, HA, private VPC |
| **[deploy/helm](../../deploy/helm)** | Kubernetes on AWS |
| **Netlify / Vercel** | Static + serverless proxy ([deploy/DEPLOY.md](../../deploy/DEPLOY.md)) — good for demos, not full `terriajs-server` |

---

_This document should stay in sync with TerriaJS docs when copied to the terriajs repository._