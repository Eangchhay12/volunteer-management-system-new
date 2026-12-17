# Kubernetes Deployment Guide

## 1. Prerequisites

- `kubectl` configured for your target cluster
- Nginx Ingress Controller (required for external routing via `kubernetes/ingress.yaml`)
- `metrics-server` (required for Horizontal Pod Autoscaler CPU/memory metrics)
- Container images pushed to Docker Hub (or loaded locally for dev testing)

---

## 2. Secrets Provisioning (Required Before Deploying)

Real credentials are **never** committed to Git. Create the required Secrets in the `volunteer-management` namespace first:

```bash
kubectl apply -f kubernetes/namespace.yaml

kubectl create secret generic mysql-secret -n volunteer-management \
  --from-literal=MYSQL_DATABASE=volunteer_management \
  --from-literal=MYSQL_USER=vms_user \
  --from-literal=MYSQL_PASSWORD='REPLACE_WITH_STRONG_PASSWORD' \
  --from-literal=MYSQL_ROOT_PASSWORD='REPLACE_WITH_STRONG_ROOT_PASSWORD'

kubectl create secret generic backend-secret -n volunteer-management \
  --from-literal=APP_KEY='base64:REPLACE_WITH_LARAVEL_APP_KEY' \
  --from-literal=DB_USERNAME=vms_user \
  --from-literal=DB_PASSWORD='REPLACE_WITH_STRONG_PASSWORD' \
  --from-literal=AWS_ACCESS_KEY_ID='' \
  --from-literal=AWS_SECRET_ACCESS_KEY='' \
  --from-literal=AWS_BUCKET='' \
  --from-literal=AWS_ENDPOINT=''
```

For quick local development secret setup, helper scripts are available:
- PowerShell: `.\kubernetes\scripts\create-local-secrets.ps1`
- Bash: `./kubernetes/scripts/create-local-secrets.sh`

---

## 3. Core Deployment Commands

Check cluster connectivity:
```bash
kubectl cluster-info
```

Create namespace:
```bash
kubectl apply -f kubernetes/namespace.yaml
```

Deploy configuration:
```bash
kubectl apply -f kubernetes/
```

Check Pods:
```bash
kubectl get pods -n volunteer-management
```

Check Services:
```bash
kubectl get services -n volunteer-management
```

Check Deployments:
```bash
kubectl get deployments -n volunteer-management
```

Check HPA:
```bash
kubectl get hpa -n volunteer-management
```

View backend logs:
```bash
kubectl logs -f deployment/backend -n volunteer-management
```

---

## 4. Environment Overlays (Kustomize)

- **Development (Local K8s)**:
  ```bash
  kubectl kustomize --load-restrictor=LoadRestrictionsNone kubernetes/environments/dev | kubectl apply -f -
  ```
- **Staging**:
  ```bash
  kubectl kustomize --load-restrictor=LoadRestrictionsNone kubernetes/environments/staging | kubectl apply -f -
  ```
- **Production**:
  ```bash
  kubectl kustomize --load-restrictor=LoadRestrictionsNone kubernetes/environments/production | kubectl apply -f -
  ```

---

## 5. Optional Monitoring (Prometheus & Grafana)

Monitoring is optional for initial local deployments. To enable Prometheus scraping (`/api/metrics`) and Grafana dashboards:

```bash
kubectl create secret generic grafana-secret -n volunteer-management \
  --from-literal=GF_SECURITY_ADMIN_PASSWORD='REPLACE_WITH_STRONG_PASSWORD'

kubectl apply -f kubernetes/monitoring/
```

Port-forward Grafana locally:
```bash
kubectl port-forward svc/grafana-service -n volunteer-management 3000:3000
```

---

## 6. Rolling Updates & Rollback

Update image tags cleanly with zero downtime (`maxUnavailable: 0`):
```bash
kubectl set image deployment/backend backend=your-dockerhub-user/vms-backend:1.0.1 -n volunteer-management
kubectl rollout status deployment/backend -n volunteer-management
```

Rollback to the previous working revision:
```bash
kubectl rollout undo deployment/backend -n volunteer-management
kubectl rollout history deployment/backend -n volunteer-management
```
