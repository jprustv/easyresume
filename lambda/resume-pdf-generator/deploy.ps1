param(
  # Your ECR repository URI, e.g. 123456789012.dkr.ecr.us-east-1.amazonaws.com/resume-pdf-lambda
  [Parameter(Mandatory = $true)]
  [string]$EcrUri,
  [string]$FunctionName = "easy-resume-pdf-generator-lambda",
  [string]$Region = "us-east-1",
  [string]$Profile = "default"
)

$ErrorActionPreference = 'Stop'

Write-Host "Deploying Lambda container image (step-by-step)..."
Write-Host "Parameters: EcrUri=$EcrUri, FunctionName=$FunctionName, Region=$Region, Profile=$Profile"

# Build the Docker image locally
Write-Host "1/5: Building Docker image 'resume-pdf-lambda'..."
docker build -t resume-pdf-lambda .
if ($LASTEXITCODE -ne 0) { Write-Error "docker build failed (exit code: $LASTEXITCODE)"; exit 1 }

# Tag the image for ECR
Write-Host "2/5: Tagging image for ECR: $EcrUri:latest..."
$LocalImage = "resume-pdf-lambda:latest"
$TargetImage = "$($EcrUri):latest"

if ([string]::IsNullOrWhiteSpace($EcrUri)) {
  Write-Error "EcrUri is empty. Pass -EcrUri as a parameter or ensure the default is set."
  exit 1
}

# Verify the local image exists before tagging (use exit code instead of -ErrorAction)
$null = docker image inspect $LocalImage 2>$null
if ($LASTEXITCODE -ne 0) {
  Write-Error "Local image $LocalImage not found. Did the docker build step succeed? (exit code: $LASTEXITCODE)"
  exit 1
}

# Use quoted args to ensure PowerShell expands the variables correctly
docker tag "$LocalImage" "$TargetImage"
if ($LASTEXITCODE -ne 0) { Write-Error "docker tag failed (exit code: $LASTEXITCODE). Params: Local=$LocalImage Target=$TargetImage"; exit 1 }

# Authenticate Docker to the ECR registry
Write-Host "3/5: Logging into ECR ($Region) with profile $Profile..."
$AccountUri = $EcrUri.Split('/')[0]
aws ecr get-login-password --region $Region --profile $Profile | docker login --username AWS --password-stdin $AccountUri
if ($LASTEXITCODE -ne 0) { Write-Error "ECR login failed (exit code: $LASTEXITCODE). Check AWS credentials/profile and ECR permissions."; exit 1 }

# Push the image to ECR
Write-Host "4/5: Pushing image to ECR: $TargetImage..."
docker push $TargetImage
if ($LASTEXITCODE -ne 0) { Write-Error "docker push failed (exit code: $LASTEXITCODE) for $TargetImage"; exit 1 }

# Update the Lambda function to use the new image
Write-Host "5/5: Updating Lambda function '$FunctionName' with new image..."
aws lambda update-function-code --function-name $FunctionName --image-uri $TargetImage --profile $Profile --region $Region
if ($LASTEXITCODE -ne 0) { Write-Error "aws lambda update-function-code failed (exit code: $LASTEXITCODE)"; exit 1 }

Write-Host "Done. Verify Lambda update with: aws lambda get-function --function-name $FunctionName --region $Region --profile $Profile"
