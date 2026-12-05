# Production Cloud Run Deployment Runbook (Cloud Shell)

This runbook documents the exact, repeatable process for deploying `origin/main` of Color Kitchen to live production (`https://www.color-kitchen.com`) from Google Cloud Shell without breaking the multi-container Cloud Run service.

## Production Service Topology

The live `color-kitchen` Cloud Run service in project `gen-lang-client-0453791496` (region `us-east1`) runs **three containers**:

| Container | Role | Port | Notes |
| --- | --- | --- | --- |
| `nginx-container` | Public ingress proxy | `8080` | Managed ingress container; forwards requests to `localhost:3000`. Does **not** carry database env vars. |
| `app-container` | Color Kitchen Node.js app | `3000` | Built from the repo root `Dockerfile`. Carries `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, and `COLOR_KITCHEN_ORIGIN`. |
| `cloud-sql-proxy` | Cloud SQL Auth Proxy sidecar | `9801` (health) | Exposes `/app/cloudsql/gen-lang-client-0453791496:us-east1:ai-studio-5c9c23da/.s.PGSQL.5432`. |

### Pitfalls to Avoid

1. **Never run `gcloud run deploy color-kitchen --source .`** — on a multi-container service, `gcloud run deploy` targets the first (ingress) container (`nginx-container`) rather than `app-container`. That overwrites `nginx-container` with the Node.js image, which fails startup on port `8080` and crashes with `Error: Set Cloud SQL variables...`.
2. **Never run builds from your Cloud Shell home directory (`~`)** — always build from a clean checkout directory that contains `Dockerfile`, `package.json`, `package-lock.json`, `src/`, and `catalog/`.
3. **Never deploy unmerged local edits** — always merge via PR into `origin/main` first and wait for the GitHub Actions `Verify` workflow to pass.

---

## Step 1: Pre-Flight Prerequisite Checks

Run this check block in Cloud Shell before building or deploying to confirm your project, tools, service containers, and database state are ready:

```bash
set -euo pipefail

PROJECT_ID="gen-lang-client-0453791496"
REGION="us-east1"
SERVICE="color-kitchen"

# 1. Confirm required CLI tools and active gcloud authentication
for cmd in git gcloud jq curl; do
  command -v "$cmd" >/dev/null || { echo "Missing required tool: $cmd"; exit 1; }
done
gcloud auth list --filter=status:ACTIVE --format='value(account)' | grep -q . || {
  echo "No active gcloud account. Run: gcloud auth login"; exit 1;
}

# 2. Pin active GCP project and verify Artifact Registry target exists
gcloud config set project "$PROJECT_ID" >/dev/null
echo "Project: $(gcloud config get-value project 2>/dev/null)"
gcloud artifacts repositories describe cloud-run-source-deploy \
  --project="$PROJECT_ID" \
  --location="$REGION" \
  --format='value(name)' >/dev/null

# 3. Verify live service exists, is healthy, and has all 3 expected containers
READY_REV=$(gcloud run services describe "$SERVICE" \
  --project="$PROJECT_ID" \
  --region="$REGION" \
  --format='value(status.latestReadyRevisionName)')
test -n "$READY_REV" || { echo "No healthy revision found for $SERVICE"; exit 1; }
echo "Current healthy revision: $READY_REV"

gcloud run revisions describe "$READY_REV" \
  --project="$PROJECT_ID" \
  --region="$REGION" \
  --format='table(spec.containers[].name,spec.containers[].image)'

# 4. Guard against nginx-container template drift from any earlier failed deploy
READY_NGINX=$(gcloud run revisions describe "$READY_REV" \
  --project="$PROJECT_ID" \
  --region="$REGION" \
  --format=json | jq -r '.spec.containers[] | select(.name=="nginx-container") | .image')
TEMPLATE_NGINX=$(gcloud run services describe "$SERVICE" \
  --project="$PROJECT_ID" \
  --region="$REGION" \
  --format=json | jq -r '.spec.template.spec.containers[] | select(.name=="nginx-container") | .image')

if [ "$READY_NGINX" != "$TEMPLATE_NGINX" ]; then
  echo "WARNING: Service template nginx-container differs from healthy revision $READY_REV!"
  echo "  Healthy : $READY_NGINX"
  echo "  Template: $TEMPLATE_NGINX"
  echo "Use the Step 4 recovery command (passing both --container=nginx-container and --container=app-container)."
  exit 1
fi

# 5. Confirm app-container has required production env var names (does not print secret values)
gcloud run revisions describe "$READY_REV" \
  --project="$PROJECT_ID" \
  --region="$REGION" \
  --format=json | jq -r '
    .spec.containers[]
    | select(.name=="app-container")
    | "app-container env keys: " + ([.env[].name] | sort | join(", "))
  '
```

Verify that:
- `Current healthy revision` is non-empty (save this revision name in case you ever want to roll back).
- The container table lists `nginx-container`, `app-container`, and `cloud-sql-proxy`.
- The drift check passes with no `WARNING` (confirming `nginx-container` in the service template matches the healthy ingress image).
- `app-container` lists `COLOR_KITCHEN_ORIGIN` and your database variables (`SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, or `DATABASE_URL`).

---

## Step 2: Clean Checkout, Build, and Deploy `app-container`

Run this block in Cloud Shell to pull a clean copy of `origin/main`, verify `Dockerfile` and build inputs are in place, build the container image in Cloud Build, and update **only** `app-container`:

```bash
set -euo pipefail

PROJECT_ID="gen-lang-client-0453791496"
REGION="us-east1"
SERVICE="color-kitchen"
DEPLOY_DIR="$HOME/color-kitchen-deploy"

# 1. Fresh shallow checkout of origin/main
rm -rf "$DEPLOY_DIR"
git clone --depth=1 --branch main https://github.com/xmyqyl4x/color-kitchen.git "$DEPLOY_DIR"

# 2. Verify required build files and directories are present in the checkout
for required_file in Dockerfile package.json package-lock.json tsconfig.json firebase-applet-config.json catalog/favicon.ico; do
  test -f "$DEPLOY_DIR/$required_file" || { echo "Missing required file: $required_file"; exit 1; }
done
for required_dir in src catalog db; do
  test -d "$DEPLOY_DIR/$required_dir" || { echo "Missing required directory: $required_dir"; exit 1; }
done

REV=$(git -C "$DEPLOY_DIR" rev-parse --short HEAD)
IMAGE="${REGION}-docker.pkg.dev/${PROJECT_ID}/cloud-run-source-deploy/${SERVICE}:${REV}"
echo "Deploying commit $REV -> $IMAGE"

# 3. Build and push the Dockerfile image via Cloud Build
gcloud builds submit "$DEPLOY_DIR" \
  --project="$PROJECT_ID" \
  --region="$REGION" \
  --tag="$IMAGE"

# 4. Update ONLY app-container on the existing Cloud Run service
gcloud run services update "$SERVICE" \
  --project="$PROJECT_ID" \
  --region="$REGION" \
  --container=app-container \
  --image="$IMAGE"
```

> **Database migrations:** Only required if the release includes new SQL files in `db/migrations/` or schema changes in `src/db/schema.ts`. See [Cloud SQL Setup Runbook](cloudsql-setup.md) before routing traffic when schema changes are present.

---

## Step 3: Post-Deployment Verification

Run these checks immediately after `gcloud run services update` completes:

```bash
set -euo pipefail

ORIGIN="https://www.color-kitchen.com"

# 1. Confirm new revision is serving 100% of traffic
gcloud run services describe color-kitchen \
  --project=gen-lang-client-0453791496 \
  --region=us-east1 \
  --format='table(status.latestReadyRevisionName,status.traffic[].revisionName,status.traffic[].percent)'

# 2. Verify core localized pages, Gradient Studio, SEO endpoints, API, and favicons return HTTP 200
for path in \
  /en \
  /ar \
  /en/gradient-studio \
  /favicon.ico \
  /apple-touch-icon.png \
  /assets/favicon.svg \
  /assets/favicon-32x32.png \
  /robots.txt \
  /sitemap.xml \
  "/api/v1/catalog/palette/forest-study?locale=en"
do
  code=$(curl -sS -o /dev/null -w '%{http_code}' "${ORIGIN}${path}")
  printf "%-50s HTTP %s\n" "$path" "$code"
  test "$code" = "200"
done
```

---

## Step 4: Rollback and Recovery

### Fast Traffic Rollback to Previous Healthy Revision

```bash
gcloud run services update-traffic color-kitchen \
  --project=gen-lang-client-0453791496 \
  --region=us-east1 \
  --to-revisions="<PREVIOUS_HEALTHY_REVISION>=100"
```

### Inspecting a Failed Revision's Startup Logs

```bash
gcloud logging read \
  'resource.type="cloud_run_revision" AND resource.labels.service_name="color-kitchen" AND resource.labels.revision_name="<FAILED_REVISION_NAME>"' \
  --project=gen-lang-client-0453791496 \
  --limit=30 \
  --format='value(textPayload)'
```

### Recovering If `nginx-container` Was Accidentally Overwritten

If a previous command accidentally overwrote `nginx-container` in the service template, restore `nginx-container` from `status.latestReadyRevisionName` while updating `app-container`:

```bash
READY_REV=$(gcloud run services describe color-kitchen --project=gen-lang-client-0453791496 --region=us-east1 --format='value(status.latestReadyRevisionName)')
NGINX_IMAGE=$(gcloud run revisions describe "$READY_REV" --project=gen-lang-client-0453791496 --region=us-east1 --format=json | jq -r '.spec.containers[] | select(.name=="nginx-container") | .image')

gcloud run services update color-kitchen \
  --project=gen-lang-client-0453791496 \
  --region=us-east1 \
  --container=nginx-container \
  --image="$NGINX_IMAGE" \
  --container=app-container \
  --image="$IMAGE"
```
