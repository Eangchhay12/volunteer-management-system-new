param(
    [string]$Namespace = "volunteer-management",
    [string]$DbPassword = "vms_k8s_dev_password",
    [string]$RootPassword = "vms_k8s_dev_root_password",
    [string]$AppKey = "base64:2fl+Ktvkfl+Fuz4Qp/A75G2RTiWVA/ZoKZvp6fiiM10="
)

$ErrorActionPreference = "Stop"

kubectl apply -f "$PSScriptRoot\..\namespace.yaml"

kubectl create secret generic mysql-secret -n $Namespace `
  --from-literal=MYSQL_DATABASE=volunteer_management `
  --from-literal=MYSQL_USER=vms_user `
  --from-literal=MYSQL_PASSWORD=$DbPassword `
  --from-literal=MYSQL_ROOT_PASSWORD=$RootPassword `
  --dry-run=client -o yaml | kubectl apply -f -

kubectl create secret generic backend-secret -n $Namespace `
  --from-literal=APP_KEY=$AppKey `
  --from-literal=DB_USERNAME=vms_user `
  --from-literal=DB_PASSWORD=$DbPassword `
  --from-literal=AWS_ACCESS_KEY_ID="" `
  --from-literal=AWS_SECRET_ACCESS_KEY="" `
  --from-literal=AWS_BUCKET="" `
  --from-literal=AWS_ENDPOINT="" `
  --dry-run=client -o yaml | kubectl apply -f -

Write-Host "Local Kubernetes secrets applied in namespace '$Namespace'."
