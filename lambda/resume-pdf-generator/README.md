# Resume PDF Lambda (Container Image)

This folder contains the AWS Lambda function for generating a single tall-page PDF from HTML using Puppeteer and `@sparticuz/chromium`, packaged as a **Lambda container image**.

The deployment model is:

- You **do not zip** this folder for Lambda.
- You **build a Docker image**, push it to **ECR**, and point a Lambda (package type: `Image`) at that image.

## Setup (local build)

1. From this `lambda/resume-pdf-generator` directory, install dependencies:

```bash
npm install
```

## Quick Deploy (PowerShell script)

If you prefer a single, convenient script that builds, tags, pushes the Docker image and updates the Lambda, use the provided `deploy.ps1` script in this folder.

Prerequisites:

- Docker installed and running
- AWS CLI configured and authenticated (if you use a named profile, the script accepts a `-Profile` parameter)
- Appropriate IAM permissions to push to ECR and to update the Lambda (ECR push, lambda:UpdateFunctionCode)

Defaults used by the script:

- `EcrUri`: required, e.g. `123456789012.dkr.ecr.us-east-1.amazonaws.com/resume-pdf-lambda`
- `FunctionName`: easy-resume-pdf-generator-lambda
- `Region`: us-east-1
- `Profile`: default

Usage (from the `lambda/resume-pdf-generator` folder):

Minimal:
```powershell
./deploy.ps1 -EcrUri "123456789012.dkr.ecr.us-east-1.amazonaws.com/resume-pdf-lambda"
```

Custom parameters (example):
```powershell
./deploy.ps1 -EcrUri "123456789012.dkr.ecr.us-east-1.amazonaws.com/resume-pdf-lambda" -FunctionName "my-lambda" -Region "us-east-1" -Profile "myprofile"
```

The script performs these steps (in order): build Docker image (`docker build`), tag for ECR (`docker tag`), authenticate to ECR, push image (`docker push`), and update the Lambda function (`aws lambda update-function-code`). It prints step-by-step logs and exits early if any step fails.

2. Build the Docker image locally:

```bash
docker build -t resume-pdf-lambda .
```

You can list it with:

```bash
docker images resume-pdf-lambda
```

## Push image to ECR

Assuming (replace with your own values):

- Account ID: `123456789012`
- Region: `us-east-1`
- Repository name: `resume-pdf-lambda`

1. Create the ECR repository (one-time):

```bash
aws ecr create-repository --repository-name resume-pdf-lambda --region us-east-1
```

2. Log in Docker to ECR:

```bash
aws ecr get-login-password --region us-east-1 ^
  | docker login --username AWS --password-stdin 123456789012.dkr.ecr.us-east-1.amazonaws.com
```

2. Tag and push the image (one-liner recommended):

```powershell
docker build -t resume-pdf-lambda .; docker tag resume-pdf-lambda:latest 123456789012.dkr.ecr.us-east-1.amazonaws.com/resume-pdf-lambda:latest; aws ecr get-login-password --region us-east-1 --profile my-aws-profile | docker login --username AWS --password-stdin 123456789012.dkr.ecr.us-east-1.amazonaws.com; docker push 123456789012.dkr.ecr.us-east-1.amazonaws.com/resume-pdf-lambda:latest; aws lambda update-function-code --function-name easy-resume-pdf-generator-lambda --image-uri 123456789012.dkr.ecr.us-east-1.amazonaws.com/resume-pdf-lambda:latest --profile my-aws-profile
```

## Create/Update the Lambda from the image

Create the Lambda (first time):

```bash
aws lambda create-function ^
  --function-name resume-pdf-generator-container ^
  --package-type Image ^
  --code ImageUri=123456789012.dkr.ecr.us-east-1.amazonaws.com/resume-pdf-lambda:latest ^
  --role arn:aws:iam::123456789012:role/<LAMBDA_EXECUTION_ROLE> ^
  --memory-size 1024 ^
  --timeout 60
```

Afterwards, when you change code and rebuild/push the image, update the function:

```bash
aws lambda update-function-code ^
  --function-name resume-pdf-generator-container ^
  --image-uri 123456789012.dkr.ecr.us-east-1.amazonaws.com/resume-pdf-lambda:latest
```

## API Gateway integration

Create an HTTP API that forwards POST requests to the Lambda. The request body should be JSON:

```json
{
  "html": "<div>...your resume HTML...</div>",
  "fileName": "resume_final.pdf"
}
```

The Lambda responds with JSON payload: { fileName, pdfBase64 } where `pdfBase64` is a base64-encoded string containing the PDF bytes.
Return payload looks like:
```json
{ "fileName": "resume.pdf", "pdfBase64": "JVBERi0..." }
```
This avoids API Gateway binary mapping issues. The client should decode `pdfBase64` and convert it to a `Blob` to download.
