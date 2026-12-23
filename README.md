# Volunteer Management System — Docker & Kubernetes Infrastructure

Production-oriented, scalable containerized infrastructure for the **Volunteer Management System** (User / Volunteer Portal).

> **Scope Note**: The application includes separate User / Volunteer and Admin Manager portals. Admin Manager access is provisioned server-side; public registration cannot assign administrator roles. The only supported account roles are `volunteer` and `admin_manager`.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS 4, Nginx (`nginxinc/nginx-unprivileged:1.27-alpine`)
- **Backend**: Laravel 12, PHP 8.3+, Laravel Sanctum, REST API, Nginx + PHP-FPM (non-root `www-data`)
- **Database**: MySQL 8.0
- **Infrastructure**: Docker, Docker Compose, Kubernetes (Namespace, Deployments, ClusterIP/Headless Services, StatefulSet, PVC, Secrets, ConfigMaps, RBAC, NetworkPolicies, Ingress, HPA), Prometheus & Grafana (optional)

---

## Project Structure

```text
├── backend/                     # Laravel 12 API + Migrations + StorageService
│   ├── docker/                  # Non-root Nginx, PHP-FPM, and entrypoint configs
│   ├── Dockerfile               # Multi-stage (base, development, vendor, production)
│   └── .dockerignore
├── frontend/                    # React + TypeScript + Vite + Tailwind CSS
│   ├── docker/nginx.conf        # Unprivileged Nginx SPA & static caching config
│   ├── Dockerfile               # Multi-stage (development, builder, production)
│   └── .dockerignore
├── kubernetes/                  # Kubernetes manifests & Kustomize overlays
│   ├── environments/{dev,staging,production}/
│   ├── monitoring/              # Optional Prometheus & Grafana manifests
│   ├── scripts/                 # Backup, restore, and local secret scripts
│   └── *.yaml                   # Core manifests for `kubectl apply -f kubernetes/`
├── .github/workflows/ci-cd.yml  # CI/CD pipeline (tests, Docker Hub build/push, rolling deploy)
├── docs/
│   ├── KUBERNETES_DEPLOYMENT.md
│   └── BACKUP_AND_RESTORE.md
├── docker-compose.yml           # Local development stack
└── docker-compose.prod.yml      # Local production-image verification stack
```

---

## Quick Start — Local Development (Docker Compose)

1. **Copy environment template** (optional if using defaults):
   ```bash
   cp .env.example .env
   ```

2. **Build and start all services** (`frontend`, `backend`, `database`, `phpmyadmin`):
   ```bash
   docker compose up -d --build
   ```

3. **Verify service health**:
   ```bash
   docker compose ps
   ```

4. **Access local endpoints** (default ports configurable in `.env`):
   - **Frontend (React + Vite)**: `http://localhost:5174`
   - **Backend API (Laravel 12)**: `http://localhost:8080/api/health`
   - **Backend Readiness Probe**: `http://localhost:8080/api/health/ready`
   - **Prometheus Metrics**: `http://localhost:8080/api/metrics`
   - **phpMyAdmin**: `http://localhost:8081`
   - **MySQL 8**: `localhost:3307`

5. **Demo Volunteer Account (seeded in local environment only)**:
   - Email: `volunteer@example.com`
   - Password: `Password123!`
6. **Admin Manager Portal**:
   - Open `http://localhost:5174/admin/login`.
   - Provision an account interactively with `docker compose exec backend php artisan vms:create-admin`. The command prompts for a name, email, and password and does not expose a public admin-registration endpoint.
   - Set `ADMIN_MANAGER_PASSWORD` in the environment when using the local-only admin seeder in automated development/test setups. Do not reuse development credentials outside local environments.

---

## Storage Abstraction (Local PV vs Production S3)

Uploaded files (profile pictures, organization logos, opportunity images, and volunteer certificates) are managed through `App\Services\StorageService` (`backend/config/media.php`), never relying on ephemeral container filesystem storage:

- **Local Development / Single-Node K8s**: `MEDIA_DISK=public` backed by a Docker volume or Kubernetes `PersistentVolumeClaim` (`backend-media-pvc`).
- **Staging / Production**: Set `MEDIA_DISK=s3` and provide S3-compatible credentials (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_BUCKET`, `AWS_ENDPOINT`, `AWS_DEFAULT_REGION`) via Kubernetes Secrets.

### Render Free deployment limitations

Render Hobby Free Web Services do not include a persistent disk. Local Laravel `public` storage is ephemeral and uploaded files may be lost when a service restarts or redeploys. The `render.yaml` in this repository deliberately contains no paid disk or paid add-on.

For permanent uploads, configure an external S3-compatible object storage provider and set `MEDIA_DISK=s3` and `FILESYSTEM_DISK=s3`, plus `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_BUCKET`, `AWS_ENDPOINT`, `AWS_DEFAULT_REGION`, `AWS_URL`, and `AWS_USE_PATH_STYLE_ENDPOINT` as required. Cloudflare R2 or another S3-compatible provider can be used; verify its current free-tier limits and pricing. Existing public local files are not deleted or migrated automatically.

Render Free Web Services do not guarantee always-on availability and may sleep/spin down. Render does not establish this application's external MySQL database; an external MySQL provider must be configured manually. Migration should only be enabled after a real database connection has been verified. `RUN_SEEDERS=false` is the default to avoid automatic production seeding.

---

## Security & Scaling Highlights

- **Non-Root Containers**: Backend runs as `www-data` (UID `82`); Frontend runs as `nginx` unprivileged (UID `101`); MySQL runs as `mysql` (UID `999`), compliant with Kubernetes `restricted` Pod Security Standard.
- **No Secrets in Images or Git**: `.dockerignore` and `.gitignore` exclude `.env*`, keys, and `*secret.yaml`. Production secrets live only in Kubernetes Secrets.
- **Autoscaling (HPA)**: Frontend and Backend scale between **2 and 10 replicas** on CPU (70%) and Memory (80%) targets.
- **Database Architecture**: MySQL uses a `StatefulSet` + `Headless Service` + `PersistentVolumeClaim`. For production high availability, use a Managed MySQL service or clustered InnoDB topology (documented in [BACKUP_AND_RESTORE.md](docs/BACKUP_AND_RESTORE.md)).

---

## Kubernetes Deployment & Operations

- Full Kubernetes deployment instructions & commands: [docs/KUBERNETES_DEPLOYMENT.md](docs/KUBERNETES_DEPLOYMENT.md)
- Database backup & restore procedures: [docs/BACKUP_AND_RESTORE.md](docs/BACKUP_AND_RESTORE.md)

---

## GitHub Pages Frontend Deployment

The `Deploy Frontend to GitHub Pages` workflow builds `frontend/` and publishes `frontend/dist`.

1. In the GitHub repository, open **Settings → Pages** and select **GitHub Actions** as the source.
2. Add repository variable `VITE_API_URL` (for example, `https://api.example.com/api`) under **Settings → Secrets and variables → Actions → Variables**. It must use HTTPS.
3. Push to `main` or run the workflow manually.
4. GitHub Pages serves project sites at `/<repository>/`; the workflow and Vite configuration set the matching base path.

GitHub Pages provides static hosting and does not support custom response-header rules such as CSP or `X-Content-Type-Options`. Configure security headers at a CDN/proxy in front of Pages if required. Keep secrets out of `VITE_*` variables because Vite embeds them in public frontend assets.
