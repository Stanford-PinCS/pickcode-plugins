#!/usr/bin/env bash
#
# Deploys the plugins site without taking it down. Run it on the server from
# the main checkout:
#
#   cd /var/www/html/pickcode-plugins && source setup-backend.sh
#   ./scripts/deploy.sh
#
# The site is static files served by `vite preview`, pointed (once, by
# --first-run) at .deploy/current/dist/site. A deploy builds the new commit
# in its own release folder, checks it, and repoints that link. The preview
# server reads files from disk on every request, so it never restarts.
#
#   1. Checks out the commit into .deploy/releases/<time>-<commit>, installs,
#      and runs `npm run build:plugins` there. A failed build changes nothing.
#   2. Checks the build: the manifest parses and every file it lists exists.
#      Warns about plugins that disappeared since the live release.
#   3. Serves the build privately on SMOKE_PORT and checks it answers.
#   4. Copies the live release's assets/ into the new build, so pages that are
#      already open can still load their (content-hashed) scripts.
#   5. Points .deploy/current at the new release, checks the live server now
#      serves its manifest, and switches back if it doesn't.
#   6. Keeps the newest KEEP_RELEASES releases for scripts/rollback.sh.
#
# Options:
#   --ref <ref>              deploy this commit, tag or branch (default origin/main;
#                          write a branch as origin/<branch>, not <branch>)
#   --first-run              (re)start the pm2 app so it serves .deploy/current;
#                            that one run restarts it (a second or two of downtime)
#   --ignore-local-changes   deploy even though the main checkout has edits
#   --npm-install            use `npm install` instead of `npm ci`
#   --force                  redeploy even if this commit is already live
#   --keep-failed            keep a release folder whose deploy failed
#
# Settings (environment, or APP_DIR/.deploy.env, see .deploy.env.example):
#   PLUGINS_APP (plugins), PLUGINS_PORT (5173), SMOKE_PORT (5183),
#   KEEP_RELEASES (5), PUBLIC_URL

set -euo pipefail

# shellcheck source=scripts/deploy-lib.sh
. "$(dirname "${BASH_SOURCE[0]}")/deploy-lib.sh"

REF=origin/main
FIRST_RUN=0
IGNORE_LOCAL=0
NPM_CMD="ci"
FORCE=0
KEEP_FAILED=0
while [ $# -gt 0 ]; do
  case "$1" in
    --ref)
      REF=${2:?--ref needs a value}
      shift
      ;;
    --first-run) FIRST_RUN=1 ;;
    --ignore-local-changes) IGNORE_LOCAL=1 ;;
    --npm-install) NPM_CMD="install" ;;
    --force) FORCE=1 ;;
    --keep-failed) KEEP_FAILED=1 ;;
    -h | --help)
      sed -n '2,/^set -euo/p' "$0" | sed '$d' | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *) die "unknown option $1 (see --help)" ;;
  esac
  shift
done

# Several people deploy, and the app may run as another account (see
# docs), so everything created here is group-writable.
umask 002

resolve_paths
load_config
ensure_tools
acquire_lock
chmod g+w "$DEPLOY_DIR" "$RELEASES_DIR" 2>/dev/null || true
# New files take the folder's group (Linux needs setgid for that; macOS does it anyway).
chmod g+s "$DEPLOY_DIR" "$RELEASES_DIR" 2>/dev/null || true

MODE=""
PREV=""
REL=""
REL_DONE=0
SMOKE_PID=""
SWITCHED=0
on_exit() {
  local status=$?
  if [ "$status" != 0 ]; then kill_children; fi
  if [ -n "$SMOKE_PID" ]; then kill "$SMOKE_PID" 2>/dev/null || true; fi
  if [ "$SWITCHED" = 1 ] && [ "$REL_DONE" = 0 ] && [ -n "$PREV" ]; then
    warn "interrupted during the switch; putting $(basename "$PREV") back"
    switch_link "$PREV" "$CURRENT"
  fi
  if [ -n "$REL" ] && [ "$REL_DONE" = 0 ] && [ -d "$REL" ]; then
    if [ "$KEEP_FAILED" = 1 ]; then
      warn "kept the failed release for inspection: $REL"
    else
      git -C "$APP_DIR" worktree remove --force "$REL" 2>/dev/null || rm -rf "$REL"
      git -C "$APP_DIR" worktree prune 2>/dev/null || true
    fi
  fi
  release_lock
  exit $status
}
trap on_exit EXIT
trap 'exit 130' INT TERM HUP

# ---------------------------------------------------------------------------
say "Checking the setup"

info "app: $PLUGINS_APP on port $PLUGINS_PORT, checkout: $APP_DIR"

local_edits=$(git -C "$APP_DIR" status --porcelain --untracked-files=no)
if [ -n "$local_edits" ] && [ "$IGNORE_LOCAL" = 0 ]; then
  printf '%s\n' "$local_edits" | sed 's/^/      /' >&2
  die "the main checkout has edits to tracked files (above). They won't be in the release, which is built from $REF. Commit them, or pass --ignore-local-changes."
fi

PREV=$(current_release)
ARGS=$(pm2_app_args)
case "$ARGS" in
  *"--outDir $SERVED"*)
    [ -n "$PREV" ] || die "pm2 serves $SERVED, but .deploy/current is missing. Run with --first-run."
    MODE=switch
    info "serving $(basename "$PREV")"
    ;;
  *)
    [ "$FIRST_RUN" = 1 ] || die "pm2 app '$PLUGINS_APP' isn't serving .deploy/current yet${ARGS:+ (it runs: $ARGS)}. Run this once with --first-run; that one run restarts it (a second or two of downtime)."
    MODE=first-run
    warn "first run: '$PLUGINS_APP' is restarted at the switch to serve .deploy/current."
    ;;
esac

if [ "$(http_code "http://127.0.0.1:$SMOKE_PORT/" 3)" != 000 ]; then
  die "something is already listening on SMOKE_PORT $SMOKE_PORT. Set SMOKE_PORT in .deploy.env to a free port."
fi

# ---------------------------------------------------------------------------
say "Fetching $REF"

git -C "$APP_DIR" fetch --quiet --prune origin
SHA=$(git -C "$APP_DIR" rev-parse --verify --quiet "$REF^{commit}") || die "can't find $REF"
SHORT=${SHA:0:7}
info "commit $SHORT: $(git -C "$APP_DIR" log -1 --format=%s "$SHA")"

if [ -n "$PREV" ] && [ "$(cat "$PREV/.release-commit" 2>/dev/null)" = "$SHA" ] && [ "$FORCE" = 0 ] && [ "$MODE" = switch ]; then
  info "$SHORT is already live ($(basename "$PREV")). Nothing to do; --force redeploys it."
  exit 0
fi

REL_NAME="$(date +%Y%m%d-%H%M%S)-$SHORT"
REL="$RELEASES_DIR/$REL_NAME"
git -C "$APP_DIR" worktree add --quiet --detach "$REL" "$SHA"
echo "$SHA" >"$REL/.release-commit"
info "release folder: $REL"

# ---------------------------------------------------------------------------
say "Installing packages (npm $NPM_CMD)"
(cd "$REL" && npm "$NPM_CMD" --no-audit --no-fund --loglevel=error) ||
  die "npm $NPM_CMD failed. The live site wasn't touched."

say "Building"
(cd "$REL" && npm run build:plugins) || die "the build failed. The live site wasn't touched."

say "Checking the build"
COUNT=$(check_build "$REL/dist/site" "${PREV:+$PREV/dist/site}") || die "the build is incomplete (above). The live site wasn't touched."
info "$COUNT plugins, every file the manifest lists is there"

say "Trying it privately on port $SMOKE_PORT"
(cd "$REL" && exec npx vite preview --mode plugins --host 127.0.0.1 --port "$SMOKE_PORT" --strictPort --configLoader runner >"$REL/.smoke.log" 2>&1) &
SMOKE_PID=$!
wait_for_200 "http://127.0.0.1:$SMOKE_PORT$BASE/plugins-manifest.json" 60 || {
  tail -n 20 "$REL/.smoke.log" | sed 's/^/      /' >&2
  die "the build didn't serve (above). The live site wasn't touched."
}
SAMPLE=$(node -e '
  const m = require(process.argv[1]);
  const [name, entry] = Object.entries(m)[0];
  console.log(`/embed/${name} ${entry.BasicJS ? entry.BasicJS.implUrl : ""}`);
' "$REL/dist/site/plugins-manifest.json")
for p in /plugins-manifest.json $SAMPLE; do
  code=$(http_code "http://127.0.0.1:$SMOKE_PORT$BASE$p")
  info "$code  $BASE$p"
  [ "$code" = 200 ] || die "$BASE$p didn't load from the new build. The live site wasn't touched."
done
kill "$SMOKE_PID" 2>/dev/null || true
wait "$SMOKE_PID" 2>/dev/null || true
SMOKE_PID=""

if [ -n "$PREV" ] && [ -d "$PREV/dist/site/assets" ]; then
  copy_missing "$PREV/dist/site/assets" "$REL/dist/site/assets"
  info "copied $(basename "$PREV")'s assets in, for pages that are already open"
fi

# ---------------------------------------------------------------------------
say "Switching to $REL_NAME"

switch_link "$REL" "$CURRENT"
SWITCHED=1
if [ "$MODE" = first-run ]; then
  if [ -n "$ARGS" ]; then pm2 delete "$PLUGINS_APP" >/dev/null; fi
  # Same flags as `npm run preview:plugins`, plus the folder to serve.
  (cd "$APP_DIR" && pm2 start "npx vite preview --mode plugins --host 127.0.0.1 --port $PLUGINS_PORT --strictPort --configLoader runner --outDir $SERVED" --name "$PLUGINS_APP" >/dev/null) ||
    die "pm2 couldn't start the preview server. Check 'pm2 logs $PLUGINS_APP'."
fi

say "Checking the live site"
LIVE_URL="http://127.0.0.1:$PLUGINS_PORT"
wait_for_200 "$LIVE_URL$BASE/plugins-manifest.json" 60 && serves_manifest_of "$LIVE_URL" "$REL/dist/site" &&
  { [ -z "$PUBLIC_URL" ] || [ "$(http_code "$PUBLIC_URL/plugins-manifest.json")" = 200 ]; } || {
  if [ -n "$PREV" ]; then
    SWITCHED=0
    switch_link "$PREV" "$CURRENT"
    die "the live server isn't serving $REL_NAME, so it's back on $(basename "$PREV"). Check 'pm2 logs $PLUGINS_APP'${PUBLIC_URL:+ and Apache}."
  fi
  die "the live server isn't serving $REL_NAME. Check 'pm2 logs $PLUGINS_APP'."
}
info "the live server serves $REL_NAME's manifest"

REL_DONE=1
SWITCHED=0
touch "$REL/.deployed"
log_history "deploy $REL_NAME $SHA"

# ---------------------------------------------------------------------------
say "Cleaning up"

kept=0
for d in $(ls -1 "$RELEASES_DIR" | sort -r); do
  path="$RELEASES_DIR/$d"
  [ -d "$path" ] || continue
  if [ "$path" = "$REL" ] || [ "$path" = "$PREV" ]; then
    kept=$((kept + 1))
    continue
  fi
  if [ -f "$path/.deployed" ] && [ "$kept" -lt "$KEEP_RELEASES" ]; then
    kept=$((kept + 1))
    continue
  fi
  git -C "$APP_DIR" worktree remove --force "$path" 2>/dev/null || rm -rf "$path"
  info "removed $d"
done
git -C "$APP_DIR" worktree prune

# The preview server runs from the main checkout, so bring it up to date (the
# next run then uses this commit's scripts), and say when the server itself
# needs a restart to pick up a change to how it serves.
if [ -z "$(git -C "$APP_DIR" status --porcelain --untracked-files=no)" ] &&
  git -C "$APP_DIR" merge-base --is-ancestor HEAD "$SHA" 2>/dev/null; then
  BEFORE=$(git -C "$APP_DIR" rev-parse HEAD)
  git -C "$APP_DIR" merge --quiet --ff-only "$SHA" 2>/dev/null || true
  if [ -n "$(git -C "$APP_DIR" diff --name-only "$BEFORE" "$SHA" -- vite.config.ts package.json package-lock.json)" ]; then
    warn "vite.config.ts or the packages changed. The preview server keeps its old settings until it's restarted: run 'npm ci && pm2 restart $PLUGINS_APP' here (a second or two of downtime)."
  fi
fi

say "Done: $REL_NAME is live"
if [ -n "$PREV" ]; then info "previous release kept for ./scripts/rollback.sh: $(basename "$PREV")"; fi
