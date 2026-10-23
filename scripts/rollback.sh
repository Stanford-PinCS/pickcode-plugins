#!/usr/bin/env bash
#
# Puts an earlier plugins release back live, without downtime: repoints
# .deploy/current, which the preview server reads on every request.
#
#   ./scripts/rollback.sh            back to the release that was live before this one
#   ./scripts/rollback.sh --list     show the kept releases
#   ./scripts/rollback.sh --to <release-folder-name>

set -euo pipefail

# shellcheck source=scripts/deploy-lib.sh
. "$(dirname "${BASH_SOURCE[0]}")/deploy-lib.sh"

TARGET_NAME=""
LIST=0
while [ $# -gt 0 ]; do
  case "$1" in
    --to)
      TARGET_NAME=${2:?--to needs a release name}
      shift
      ;;
    --list) LIST=1 ;;
    -h | --help)
      sed -n '2,/^set -euo/p' "$0" | sed '$d' | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *) die "unknown option $1 (see --help)" ;;
  esac
  shift
done

resolve_paths
load_config

LIVE=$(current_release)
LIVE_NAME=$(basename "${LIVE:-none}")

if [ "$LIST" = 1 ]; then
  for d in $(ls -1 "$RELEASES_DIR" | sort -r); do
    path="$RELEASES_DIR/$d"
    [ -d "$path" ] || continue
    if [ "$path" = "$LIVE" ]; then mark="live    "; elif [ -f "$path/.rolled-back" ]; then mark="rolled back from"; elif [ -f "$path/.deployed" ]; then mark="kept    "; else mark="unfinished"; fi
    commit=$(cat "$path/.release-commit" 2>/dev/null || echo "?")
    printf '  %s  %s  %s\n' "$mark" "$d" "$(git -C "$APP_DIR" log -1 --format=%s "$commit" 2>/dev/null || true)"
  done
  exit 0
fi

umask 002
ensure_tools
acquire_lock
SWITCHED=0
on_exit() {
  local status=$?
  # Interrupted between the switch and its check: put the live one back.
  if [ "$SWITCHED" = 1 ]; then
    warn "interrupted; putting $LIVE_NAME back"
    switch_link "$LIVE" "$CURRENT"
  fi
  release_lock
  exit $status
}
trap on_exit EXIT
trap 'exit 130' INT TERM HUP

[ -n "$LIVE" ] || die "nothing is live through .deploy/current yet, so there's nothing to roll back from."

if [ -n "$TARGET_NAME" ]; then
  TARGET="$RELEASES_DIR/$TARGET_NAME"
  [ -d "$TARGET" ] || die "there's no release named $TARGET_NAME (see --list)."
else
  TARGET=$(previous_release "$LIVE")
  [ -n "$TARGET" ] || die "there's no earlier release to go back to (see --list)."
fi
TARGET_NAME=$(basename "$TARGET")
[ "$TARGET" != "$LIVE" ] || die "$TARGET_NAME is already live."
check_build "$TARGET/dist/site" >/dev/null || die "$TARGET_NAME's build is incomplete, so it can't go live."

case "$(pm2_app_args)" in
  *"--outDir $SERVED"*) ;;
  *) die "pm2 app '$PLUGINS_APP' isn't serving .deploy/current, so switching the link wouldn't change anything. Deploy once with ./scripts/deploy.sh --first-run." ;;
esac

say "Rolling back from $LIVE_NAME to $TARGET_NAME"
# Pages opened on the live release ask for its (content-hashed) scripts;
# the older build doesn't have them unless they're copied in.
copy_own_assets "$LIVE" "$TARGET"
switch_link "$TARGET" "$CURRENT"
SWITCHED=1
if ! serves_manifest_of "http://127.0.0.1:$PLUGINS_PORT" "$TARGET/dist/site"; then
  SWITCHED=0
  switch_link "$LIVE" "$CURRENT"
  die "the live server didn't serve $TARGET_NAME, so $LIVE_NAME is live again. Check 'pm2 logs $PLUGINS_APP'."
fi
SWITCHED=0
# So a later plain rollback doesn't come back to the release just left.
touch "$LIVE/.rolled-back"
rm -f "$TARGET/.rolled-back"
log_history "rollback $LIVE_NAME -> $TARGET_NAME"

say "Done: $TARGET_NAME is live"
