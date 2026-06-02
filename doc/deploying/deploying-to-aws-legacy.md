# Legacy AWS deploy (TerriaJS 7 / `master` branch)

This documents the historical Terria deployment used by the National Map era stacks. **TerriaMap `main` (TerriaJS 8+) does not include `deploy/aws/stack` or `yarn deploy`.**

Use [deploying-to-aws.md](./deploying-to-aws.md) for the current one-command Docker + CloudFormation path.

---

## Prerequisites

### awscli

```sh
pip install awscli
```

### AWS credentials

Profile name must match `awsProfile` in `package.json` (on `master`), e.g.:

```
[profile terria]
aws_access_key_id=YOUR_ACCESS_KEY
aws_secret_access_key=YOUR_SECRET_ACCESS_KEY
```

## package.json config (master branch)

- `awsProfile`, `awsS3PackagesPath`, `awsRegion`, `awsEc2InstanceType`, `awsEc2ImageId`, `awsKeyName`
- `awsS3ServerConfigOverridePath`, `awsS3ClientConfigOverridePath`

## Deploy (master only)

Tag the release, push the tag, then:

```
yarn deploy
```

Scripts: `deploy` → `deploy-without-reinstall` → `deploy-current` (S3 package + CloudFormation via `deploy/aws/stack`).

Stack resources: ELB, Auto Scaling Group, Launch Configuration, Route 53.

See the `master` branch copy of this file in git history for full detail.