#!/usr/bin/env bash
# Deploy KedaiCerita to Cloudflare Workers without GitHub Actions, then verify production.
#
# Usage:
#   CLOUDFLARE_API_TOKEN=... scripts/deploy-production.sh
#   scripts/deploy-production.sh --dry-run     # build the bundle only, no credentials needed
#   scripts/deploy-production.sh --smoke-only  # verify the live deployment, no deploy
#   scripts/deploy-production.sh --skip-smoke  # deploy without the production checks
#
# The smoke suite here covers release assets, the client portal, the drawing session and the
# service worker shell. The exhaustive production matrix still lives in .github/workflows/main.yml.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"

base="${DEPLOY_BASE_URL:-https://kedaicerita.kevintimotiussimarmata.workers.dev}"
wrangler_version="${DEPLOY_WRANGLER_VERSION:-4.171.0}"
dry_run=0
smoke_only=0
skip_smoke=0

usage() {
  sed -n '2,11p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
}

for arg in "$@"; do
  case "$arg" in
    --dry-run) dry_run=1 ;;
    --smoke-only) smoke_only=1 ;;
    --skip-smoke) skip_smoke=1 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $arg" >&2; usage >&2; exit 2 ;;
  esac
done

die() { echo "ERROR: $*" >&2; exit 1; }
note() { echo "==> $*"; }

toml_value() {
  sed -n "s/^$1 = \"\(.*\)\"$/\1/p" wrangler.toml | head -1
}

wrangler() {
  if [ -x node_modules/.bin/wrangler ]; then
    node_modules/.bin/wrangler "$@"
  else
    npx --yes "wrangler@${wrangler_version}" "$@"
  fi
}

cache_bust() {
  case "$1" in
    *\?*) printf '%s&_deploy=%s-%s' "$1" "$2" "$RANDOM" ;;
    *) printf '%s?_deploy=%s-%s' "$1" "$2" "$RANDOM" ;;
  esac
}

# Retries because Cloudflare edge nodes can serve the previous build for a few seconds.
wait_for_markers() {
  local url="$1" label="$2"; shift 2
  local body="" marker missing attempt
  for attempt in $(seq 1 30); do
    body="$(curl --fail --silent --show-error --location --max-time 20 "$(cache_bust "$url" "$attempt")" || true)"
    missing=0
    for marker in "$@"; do
      grep -Fq -- "$marker" <<<"$body" || missing=1
    done
    if [ "$missing" -eq 0 ]; then
      printf '%s' "$body"
      return 0
    fi
    sleep 2
  done
  die "${label}: expected markers not served after 30 attempts: $*"
}

wait_for_api_version() {
  local expected="$1" body="" attempt
  for attempt in $(seq 1 30); do
    body="$(curl --silent --show-error --location --max-time 10 "$(cache_bust "${base}/api/version" "$attempt")" || true)"
    if grep -Fq -- "\"version\":\"${expected}\"" <<<"$body"; then
      printf '%s' "$body"
      return 0
    fi
    sleep 2
  done
  die "production did not report version ${expected}; last response: ${body}"
}

expect_status() {
  local url="$1" expected="$2" label="$3" actual
  actual="$(curl --silent --show-error --location --max-time 15 -o /dev/null -w '%{http_code}' "$url" || true)"
  [ "$actual" = "$expected" ] || die "${label}: expected HTTP ${expected}, got ${actual}"
  echo "OK   ${label} -> ${actual}"
}

app_version="$(toml_value APP_VERSION)"
account_id="${CLOUDFLARE_ACCOUNT_ID:-$(toml_value account_id)}"

if [ "$dry_run" -eq 1 ]; then
  note "Building the Worker bundle (no credentials used)"
  wrangler deploy --dry-run --outdir "${TMPDIR:-/tmp}/kedaicerita-dry-run"
  echo "OK   bundle builds for deployment"
  exit 0
fi

if [ "$smoke_only" -eq 0 ]; then
  [ -n "$app_version" ] || die "APP_VERSION is missing from wrangler.toml"
  [ -n "$account_id" ] || die "CLOUDFLARE_ACCOUNT_ID is missing; export it or add it to wrangler.toml"

  # Deploy only committed, pushed code. A shared working tree can hold unfinished
  # provider work, and `wrangler deploy` would ship it.
  if [ "${DEPLOY_ALLOW_DIRTY:-0}" != "1" ]; then
    dirty="$(git -C "$root" status --porcelain 2>/dev/null || true)"
    if [ -n "$dirty" ]; then
      die "Working tree has uncommitted changes; commit them first or set DEPLOY_ALLOW_DIRTY=1. Dirty: $(printf '%s\n' "$dirty" | awk '{print $2}' | paste -sd, -)"
    fi
    branch="$(git -C "$root" rev-parse --abbrev-ref HEAD 2>/dev/null || echo unknown)"
    [ "$branch" = "main" ] || die "Deploy from main, not '${branch}'; switch branch or set DEPLOY_ALLOW_DIRTY=1."
    head_sha="$(git -C "$root" rev-parse HEAD)"
    remote_sha="$(git -C "$root" rev-parse origin/main 2>/dev/null || echo "")"
    if [ -n "$remote_sha" ] && [ "$head_sha" != "$remote_sha" ]; then
      die "HEAD ${head_sha:0:7} differs from origin/main ${remote_sha:0:7}; push or fetch first, or set DEPLOY_ALLOW_DIRTY=1."
    fi
  fi

  token="$(printf '%s' "${CLOUDFLARE_API_TOKEN:-}" | tr -d '\r\n' \
    | sed -E 's/^[[:space:]]*Bearer[[:space:]]+//I; s/^[[:space:]]+//; s/[[:space:]]+$//')"
  [ -n "$token" ] || die "CLOUDFLARE_API_TOKEN is required and must not be empty. Export it in this shell or store it as a secret named exactly CLOUDFLARE_API_TOKEN; the account id comes from wrangler.toml. Use --dry-run to only build the bundle, or --smoke-only to check the live site."

  export CLOUDFLARE_API_TOKEN="$token"
  export CLOUDFLARE_ACCOUNT_ID="$account_id"

  note "Checking the Cloudflare token"
  github_env="$(mktemp)"
  if ! preflight="$(GITHUB_ENV="$github_env" CF_API_TOKEN="$token" CF_ACCOUNT_ID="$account_id" \
      bash .github/scripts/verify-cloudflare-token.sh 2>&1)"; then
    # The shared preflight prints an ::add-mask:: line containing the token; never echo it.
    printf '%s\n' "$preflight" | grep -v '^::add-mask::' >&2 || true
    rm -f "$github_env"
    die "Cloudflare token verification failed"
  fi
  rm -f "$github_env"
  echo "OK   token is active for account ${account_id}"

  note "Deploying to ${base}"
  wrangler deploy
  echo "OK   wrangler deploy finished"
fi

if [ "$skip_smoke" -eq 1 ]; then
  note "Skipping production checks (--skip-smoke)"
  exit 0
fi

note "Verifying production"
echo "OK   /api/version -> $(wait_for_api_version "$app_version")"

assets=(
  'psych-tools-workflow-htp-v3.js?v=20270102-psychiatry-hub-v2'
  'app-v20261210.js?v=20261231-perbaikan-audit-v4'
  'instruments.js?v=20261231-kategori-klinis-v1'
  'client-records-v20261210.js?v=20261231-kategori-klinis-v1'
  'clinical-workspace-clean.css?v=20261216-clean-shell-v1'
  'kedaicerita-dashboard.css?v=20261227-responsive-layout-v5'
  'kedaicerita-dashboard.js?v=20261227-kc-dashboard-v2'
)
wait_for_markers "${base}/" "release assets on the home page" "${assets[@]}" >/dev/null
echo "OK   home page serves all ${#assets[@]} release assets"

wait_for_markers "${base}/cognitive-lab.html" "Cognitive Lab page" \
  'Cognitive Lab' 'cognitive-lab.css?v=20270102-cognitive-lab-v1' 'cognitive-lab.js?v=20270102-cognitive-lab-v1' >/dev/null
wait_for_markers "${base}/cognitive-lab.js" "Cognitive Lab runtime" 'function buildReactionPlan' >/dev/null
wait_for_markers "${base}/visual-stimulus-lab.html" "Visual Stimulus Laboratory page" \
  'Visual Stimulus Laboratory' 'visual-stimulus-lab.css?v=20270102-visual-experiment-designer-v1' 'visual-stimulus-lab.js?v=20270102-visual-experiment-designer-v1' >/dev/null
wait_for_markers "${base}/visual-stimulus-lab.js" "Visual Stimulus Laboratory runtime" 'function designer()' >/dev/null
wait_for_markers "${base}/psychiatry-laboratory.html" "Psychiatry hub page" \
  "Kedai Psikiatri" "Klinik Psikiatri" "psychiatry-laboratory.css?v=20270102-psychiatry-hub-v2" "psychiatry-engines.js?v=20270102-six-engines-v4" >/dev/null
knowledge_engines_js="$(wait_for_markers "${base}/psychiatry-engines.js?v=20270102-six-engines-v4" "Psychiatry knowledge directory" "WHO-MHGAP-3-2023" "knowledgeSources" "whoIcdSearch")"
echo "OK   Kedai Psikiatri and Klinik Psikiatri hub is served"
echo "OK   psychiatry knowledge directory and WHO source metadata are served"
echo "OK   Cognitive Lab and Visual Stimulus Laboratory pages and runtimes are served"

portal_html="$(wait_for_markers "${base}/client-portal?client=CLI-SMOKE01&access=smoke" "client portal page" \
  'client-portal.js?v=' 'id="message-text" maxlength="2000" aria-describedby="message-status"')"
grep -Eq 'id="message-text"[^>]*required' <<<"$portal_html" \
  && die "client portal textarea still carries the native required attribute"
echo "OK   client portal page serves the current script and message form"

portal_js="$(wait_for_markers "${base}/client-portal.js" "client portal script" 'labelSesi' 'Tulis pesan terlebih dahulu')"
echo "OK   client portal script labels sessions and explains rejected messages"

wait_for_markers "${base}/app-v20261210.js" "counselor app script" 'formatSesiLabel' >/dev/null
echo "OK   counselor app script formats session labels"

wait_for_markers "${base}/sesi-menggambar.html" "drawing session page" 'photo-htp' 'drawing-session-client-v7.js' >/dev/null
echo "OK   drawing session page serves its client"

expect_status "${base}/api/drawing/session?token=invalid" 401 "drawing session rejects invalid token"
expect_status "${base}/api/drawing/results?clientId=DEPLOY-SMOKE" 403 "drawing results stay counselor-only"
expect_status "${base}/api/drawing/permissions" 401 "drawing permissions require a session"

wait_for_markers "${base}/sw-v11.js" "service worker shell" \
  'app-v20261210.js?v=20261231-perbaikan-audit-v4' 'client-portal.js?v=20261231-portal-perangkat-v4' >/dev/null
echo "OK   service worker shell precaches the current assets"

note "Production verified at ${base} (version ${app_version})"
