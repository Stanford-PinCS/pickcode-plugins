# Shared by scripts/deploy.sh and scripts/rollback.sh. Sourced, not run.
#
# Same approach as the lessons site's scripts/deploy-lib.sh: bash 3.2
# compatible (so it can be tried on macOS), and anything filesystem-subtle
# goes through node, which behaves the same on every platform.

say() { printf '\n\033[1m==> %s\033[0m  \033[2m%s\033[0m\n' "$*" "$(date +%H:%M:%S)"; }
info() { printf '    %s\n' "$*"; }
warn() { printf '\033[33m    ! %s\033[0m\n' "$*" >&2; }
die() {
  printf '\n\033[31mStopped: %s\033[0m\n' "$*" >&2
  exit 1
}

# APP_DIR is the main checkout. The preview server runs from it (its
# vite.config.ts and node_modules), serving whatever .deploy/current points at.
resolve_paths() {
  local here common
  here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)
  common=$(cd "$here" && cd "$(git rev-parse --git-common-dir)" && pwd -P)
  APP_DIR=$(dirname "$common")
  DEPLOY_DIR="$APP_DIR/.deploy"
  RELEASES_DIR="$DEPLOY_DIR/releases"
  CURRENT="$DEPLOY_DIR/current"
  SERVED="$CURRENT/dist/site"
  mkdir -p "$RELEASES_DIR"
}

# Settings, from the environment first and then APP_DIR/.deploy.env (see
# .deploy.env.example). Only known keys are read.
load_config() {
  local file="$APP_DIR/.deploy.env" line key value
  if [ -f "$file" ]; then
    while IFS= read -r line || [ -n "$line" ]; do
      case "$line" in '' | '#'*) continue ;; esac
      key=${line%%=*}
      value=${line#*=}
      value=${value%\"}
      value=${value#\"}
      case "$key" in
        PLUGINS_APP | PLUGINS_PORT | SMOKE_PORT | KEEP_RELEASES | PUBLIC_URL) ;;
        *)
          warn "ignoring unknown setting $key in .deploy.env"
          continue
          ;;
      esac
      eval "[ -n \"\${$key+x}\" ]" || printf -v "$key" '%s' "$value"
    done <"$file"
  fi
  : "${PLUGINS_APP:=plugins}" "${PLUGINS_PORT:=5173}" "${SMOKE_PORT:=5183}"
  : "${KEEP_RELEASES:=5}" "${PUBLIC_URL:=}"
  # `npm run build:plugins` builds for this base path (vite.config.ts).
  BASE=/pickcode-plugins
}

ensure_tools() {
  if ! command -v pm2 >/dev/null 2>&1 && [ -f "$APP_DIR/setup-backend.sh" ]; then
    set +u
    # shellcheck disable=SC1091
    . "$APP_DIR/setup-backend.sh" >/dev/null
    set -u
  fi
  local tool
  for tool in git node npm curl pm2; do
    command -v "$tool" >/dev/null 2>&1 || die "$tool isn't on PATH. Run 'source setup-backend.sh' first."
  done
}

acquire_lock() {
  LOCK="$DEPLOY_DIR/lock"
  if ! mkdir "$LOCK" 2>/dev/null; then
    local pid
    pid=$(cat "$LOCK/pid" 2>/dev/null || true)
    if [ -n "$pid" ] && ps -p "$pid" >/dev/null 2>&1; then
      die "another deploy or rollback is running (started by $(cat "$LOCK/who" 2>/dev/null || echo someone)). Wait for it to finish."
    fi
    warn "clearing a lock left by an interrupted run"
    rm -rf "$LOCK"
    mkdir "$LOCK" || die "couldn't take the deploy lock at $LOCK"
  fi
  echo "$$" >"$LOCK/pid"
  echo "${USER:-unknown} at $(date '+%Y-%m-%d %H:%M:%S')" >"$LOCK/who"
}

release_lock() {
  if [ -n "${LOCK:-}" ] && [ "$(cat "$LOCK/pid" 2>/dev/null)" = "$$" ]; then rm -rf "$LOCK"; fi
}

# Repoints the `current` link in one rename (see the lessons site's
# deploy-lib.sh for why not `ln -sfn`).
switch_link() {
  node -e '
    const fs = require("fs");
    const [target, link] = process.argv.slice(1);
    const tmp = `${link}.tmp-${process.pid}`;
    try { fs.unlinkSync(tmp); } catch {}
    fs.symlinkSync(target, tmp);
    fs.renameSync(tmp, link);
  ' "$1" "$2"
}

current_release() {
  if [ -L "$CURRENT" ]; then readlink "$CURRENT"; fi
}

# Lists the files a release's own build put in dist/site/assets, before any
# older ones are copied in, so only those are ever passed on.
record_own_assets() { # record_own_assets <release>
  node -e '
    const fs = require("fs"), path = require("path");
    const root = path.join(process.argv[1], "dist/site/assets");
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(path.join(d, e.name)) : [path.relative(root, path.join(d, e.name))]);
    console.log(fs.existsSync(root) ? walk(root).join("\n") : "");
  ' "$1" >"$1/.own-assets"
}

# Copies release $1's own assets into release $2, never overwriting a file.
# (Copying everything instead would pass along every older build's files
# too, so each release would grow with every deploy.)
copy_own_assets() { # copy_own_assets <from-release> <to-release>
  node -e '
    const fs = require("fs"), path = require("path");
    const [from, to] = process.argv.slice(1).map((r) => path.join(r, "dist/site/assets"));
    if (!fs.existsSync(from)) process.exit(0);
    let list;
    try { list = fs.readFileSync(path.join(process.argv[1], ".own-assets"), "utf8").split("\n").filter(Boolean); }
    catch { fs.cpSync(from, to, { recursive: true, force: false, errorOnExist: false }); process.exit(0); }
    for (const f of list) {
      const src = path.join(from, f), dst = path.join(to, f);
      if (fs.existsSync(dst) || !fs.existsSync(src)) continue;
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(src, dst);
    }
  ' "$1" "$2"
}

# The release to go back to from release $1: the one that was live before
# it (recorded at deploy time), else the newest earlier deployed one that
# wasn't rolled back from.
previous_release() { # previous_release <release>
  local prev d
  prev=$(cat "$1/.previous" 2>/dev/null || true)
  if [ -n "$prev" ] && [ -f "$RELEASES_DIR/$prev/.deployed" ] && [ ! -f "$RELEASES_DIR/$prev/.rolled-back" ]; then
    echo "$RELEASES_DIR/$prev"
    return
  fi
  for d in $(ls -1 "$RELEASES_DIR" | sort -r); do
    if [ "$d" \< "$(basename "$1")" ] && [ -f "$RELEASES_DIR/$d/.deployed" ] && [ ! -f "$RELEASES_DIR/$d/.rolled-back" ]; then
      echo "$RELEASES_DIR/$d"
      return
    fi
  done
}

# Stops before anything is built when the disk holding the releases has
# less than $1 MB free.
check_space() { # check_space <needed-mb>
  local free mount
  free=$(df -Pk "$RELEASES_DIR" 2>/dev/null | awk 'NR == 2 { print int($4 / 1024) }')
  mount=$(df -Pk "$RELEASES_DIR" 2>/dev/null | awk 'NR == 2 { print $6 }')
  if [ -z "$free" ]; then
    warn "couldn't tell how much disk space is free; carrying on"
    return 0
  fi
  [ "$free" -ge "$1" ] ||
    die "only ${free} MB free on $mount, and a deploy needs about $1 MB. Free some space first (./scripts/rollback.sh --list shows the kept releases; KEEP_RELEASES in .deploy.env keeps fewer)."
  info "${free} MB free on $mount (a deploy needs about $1 MB)"
}

http_code() {
  curl -s -o /dev/null -m "${2:-20}" -w '%{http_code}' "$1" 2>/dev/null || true
}

wait_for_200() { # wait_for_200 <url> <seconds>
  local deadline=$(($(date +%s) + $2))
  while [ "$(date +%s)" -lt "$deadline" ]; do
    [ "$(http_code "$1" 10)" = 200 ] && return 0
    sleep 1
  done
  return 1
}

# Checks a built dist/site folder: the manifest parses and every file it
# lists exists. Prints the plugin count; with a second folder, also warns
# about plugins that are in that one but not this one.
check_build() {
  node -e '
    const fs = require("fs"), path = require("path");
    const [dir, prevDir] = process.argv.slice(1);
    const read = (d) => JSON.parse(fs.readFileSync(path.join(d, "plugins-manifest.json"), "utf8"));
    if (!fs.existsSync(path.join(dir, "index.html"))) { console.error("index.html is missing"); process.exit(1); }
    let manifest;
    try { manifest = read(dir); } catch (e) { console.error(`plugins-manifest.json is unreadable: ${e.message}`); process.exit(1); }
    const missing = [];
    for (const [plugin, entry] of Object.entries(manifest)) {
      for (const [key, value] of Object.entries(entry)) {
        if (typeof value === "string") { urls(plugin, [value]); continue; }
        // The site always runs the BasicJS implementation, Python included, so
        // the implUrl of other languages is listed but never fetched (and often has no file).
        urls(plugin, Object.entries(value || {})
          .filter(([k, v]) => typeof v === "string" && (k !== "implUrl" || key === "BasicJS"))
          .map(([, v]) => v));
      }
    }
    function urls(plugin, list) {
      for (const url of list) if (!fs.existsSync(path.join(dir, url))) missing.push(`${plugin}: ${url}`);
    }
    if (missing.length) { console.error("files the manifest lists are missing:\n  " + missing.join("\n  ")); process.exit(1); }
    console.log(Object.keys(manifest).length);
    if (prevDir && fs.existsSync(path.join(prevDir, "plugins-manifest.json"))) {
      const gone = Object.keys(read(prevDir)).filter((p) => !(p in manifest));
      if (gone.length) console.error(`no longer in the manifest: ${gone.join(", ")}`);
    }
  ' "$@"
}

# The manifest served on $1 matches the one in folder $2.
serves_manifest_of() {
  local served
  served=$(curl -s -m 20 "$1$BASE/plugins-manifest.json" 2>/dev/null) || return 1
  [ "$served" = "$(cat "$2/plugins-manifest.json")" ]
}

# What the pm2 app runs, or nothing when there isn't one: with no argument
# "<script> <args>"; with "cwd" the folder it runs in; with "cmd" the command
# to give `pm2 start` to start it again (pm2 runs `pm2 start "npm run x"` as
# `bash -c "npm run x"`).
pm2_app_args() { # pm2_app_args [cwd|cmd]
  pm2 jlist 2>/dev/null | node -e '
    let d = ""; process.stdin.on("data", (c) => (d += c)).on("end", () => {
      // pm2 can print a notice (e.g. "[PM2] Spawning daemon") before the JSON.
      let list = [];
      for (const line of d.split("\n").reverse()) {
        if (!line.trim().startsWith("[")) continue;
        try { list = JSON.parse(line); break; } catch {}
      }
      const app = list.find((p) => p.name === process.argv[1]);
      if (!app) return;
      const e = app.pm2_env;
      const args = [].concat(e.args || []);
      if (process.argv[2] === "cwd") return console.log(e.pm_cwd);
      if (process.argv[2] === "cmd" && /(^|\/)(ba)?sh$/.test(e.pm_exec_path) && args[0] === "-c") return console.log(args[1]);
      console.log([e.pm_exec_path, ...args].join(" "));
    });' "$PLUGINS_APP" "${1:-}"
}

kill_children() {
  local parent=${1:-$$} child
  for child in $(ps -axo pid=,ppid= | awk -v p="$parent" '$2 == p { print $1 }'); do
    kill_children "$child"
    kill "$child" 2>/dev/null || true
  done
}

log_history() {
  echo "$(date '+%Y-%m-%d %H:%M:%S') ${USER:-unknown} $*" >>"$DEPLOY_DIR/history.log"
}
