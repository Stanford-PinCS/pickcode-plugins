# PinCS Pickcode Plugins Deployment Guide

This is a start-to-finish runbook for deploying `pickcode-plugins` to the PinCS production server, including the exact troubleshooting steps we used.

---

## What this guide is for

Use this when you have already merged plugin changes to `main` in:

- `Stanford-PinCS/pickcode-plugins`

and now need those changes live on:

- `https://pincs.stanford.edu/pickcode-plugins/...`

---

## Server locations and process names

- **Plugins repo on server:** `/var/www/html/pickcode-plugins`
- **Lessons app repo on server (separate):** usually `/var/www/html/interactive-lessons` (or environment-specific variant)
- **PM2 process names:**
  - `plugins` -> pickcode plugin host
  - `prod` -> interactive lessons production app
  - `dev` -> interactive lessons dev app

Why this matters: deleting/restarting the wrong PM2 process can take down the lessons app even if plugins are fine.

---

## Deploying

Run on the server (`ssh <SUNet>@pincs.stanford.edu`):

```bash
cd /var/www/html/pickcode-plugins
source setup-backend.sh
./scripts/deploy.sh
```

The plugins site stays up the whole time. The script prints each step, and if
it stops it says why; unless it says otherwise, nothing live was touched.

If a change needs both repos, deploy this one first, then the lessons site.

Don't use the old `pm2 delete plugins` / `git pull` / `npm run build:plugins` /
`pm2 start` steps any more: they take every built-in plugin down for the
whole build, and would move the server back off the setup below.

### What the deploy does

The site is static files, served by `vite preview` (pm2 app `plugins`, port
`5173`) from `.deploy/current/dist/site`. The preview server reads files from
disk on every request, so switching what that link points at is the whole
deploy, with no restart.

1. Checks the commit out into `.deploy/releases/<date>-<time>-<commit>/` (a
   `git worktree`) and runs `npm ci` and `npm run build:plugins` there.
2. Checks the build: `plugins-manifest.json` parses and every file it lists
   exists (implementations, starter/prefix/suffix and solution code,
   instructions). Warns about plugins that disappeared since the live release.
3. Serves the build privately on a spare port and checks it answers, then
   deletes the release's `node_modules` (the live server uses the main
   checkout's, so a release is only its built files).
4. Copies the live release's own `assets/` in, so pages that are already open
   can still load their scripts.
5. Points `.deploy/current` at the new release, checks the live server now
   serves its manifest, and switches back if it doesn't (or if the deploy is
   interrupted).
6. Keeps the newest 5 releases, and fast-forwards the main checkout when the
   deployed commit is on the branch it's on (so a test deploy of another
   branch leaves it alone).

### Rolling back

```bash
./scripts/rollback.sh          # back to the release that was live before this one
./scripts/rollback.sh --list
./scripts/rollback.sh --to <release-name>
```

Instant, no downtime. The release you rolled back from is marked, so a later
plain `rollback.sh` never goes back to it.

### Options and settings

`--ref <ref>` (deploy something other than `origin/main`), `--force`
(redeploy the live commit), `--npm-install` (instead of `npm ci`),
`--ignore-local-changes`, `--keep-failed`; `./scripts/deploy.sh --help` lists
them. Settings go in `.deploy.env` (see `.deploy.env.example`); the defaults
suit production.

### When the preview server itself needs a restart

Only when `vite.config.ts` or the packages change, because the preview server
runs from the main checkout with the settings it started with. The deploy
says so when that happens. Then, in the main checkout:

```bash
npm install && pm2 restart plugins
```

That's a second or two of downtime. (`npm install` updates the packages in
place. `npm ci` would delete them first, under the running server.)

### Setting up the server (once)

The `plugins` app was started the old way, serving `dist/site` in the main
checkout. Move it onto this setup once, at a quiet time:

```bash
cd /var/www/html/pickcode-plugins && source setup-backend.sh
git pull                 # to get these scripts the first time
./scripts/deploy.sh --first-run
```

That run restarts the preview server so it serves `.deploy/current`, which is
a second or two of downtime, and runs `pm2 save` so a reboot starts the new
setup rather than the old one. If it fails after stopping the old app, it
starts the old app again. Later deploys have no downtime.

### Verify

- `curl -I http://127.0.0.1:5173/pickcode-plugins/plugins-manifest.json` on the server
- `https://pincs.stanford.edu/pickcode-plugins/plugins-manifest.json` in a browser
- A plugin's implementation, e.g.
  `https://pincs.stanford.edu/pickcode-plugins/plugins-code/haber-reaction/languages/BasicJS/implementation.js`

---

## Troubleshooting playbook

### 1) `Service Unavailable` at `/pickcode-plugins`

Meaning: Apache route exists but backend may be down or path mismatch.

Check:

```bash
curl -k -I https://127.0.0.1/pickcode-plugins/plugins-manifest.json -H "Host: pincs.stanford.edu"
```

- If this returns `200`, Apache path is working.
- If public URL still fails, check plugin process and Apache conf.

---

### 2) `pm2` process `plugins` keeps restarting / `errored`

Check logs:

```bash
source setup-backend.sh
pm2 logs plugins --lines 80 --nostream
```

Common cause observed: permissions in `node_modules/.vite-temp`.

---

### 3) `EACCES: permission denied ... node_modules/.vite-temp/...`

This exact error caused the crash loop.

The pm2 app now runs with `--configLoader runner`, which doesn't write those
files, so this shouldn't come back. If it does, make the checkout writable by
the whole group rather than one person (several people deploy), then restart:

```bash
cd /var/www/html/pickcode-plugins
source setup-backend.sh
sudo chgrp -R users /var/www/html/pickcode-plugins
sudo chmod -R g+w /var/www/html/pickcode-plugins
pm2 restart plugins
```

Why: Vite preview used to write temporary config files under `node_modules`.

---

### 4) Lesson loads but Run does nothing; console shows 404 for `/assets/index-...`

Likely cause: a build made with `npm run build` instead of `npm run build:plugins`
(the plugins build uses base path `/pickcode-plugins/`). `./scripts/deploy.sh`
always uses the right one; if `dist/site` was built by hand, deploy again.

---

### 5) `curl 127.0.0.1:5173` fails from your laptop

`127.0.0.1` points to your own machine, not server.

Run that curl on server SSH session (`<user>@pincs`) instead.

---

### 6) `pm2: command not found`

Run:

```bash
source setup-backend.sh
```

Then re-run `pm2` command.

---

### 7) `git pull` fails with safe directory / ownership errors

Possible fixes:

```bash
git config --global --add safe.directory /var/www/html/pickcode-plugins
sudo chown -R <your_user>:users /var/www/html/pickcode-plugins
```

Then retry `git pull`.

---

## Verification checklist before you call it done

- [ ] `pm2 status` shows `plugins` as `online` and stable (not rapidly increasing restarts).
- [ ] `https://pincs.stanford.edu/pickcode-plugins/plugins-manifest.json` loads.
- [ ] New plugin key appears in manifest (e.g., `haber-reaction`).
- [ ] Plugin implementation URL loads.
- [ ] Lesson-maker Pickcode block points at correct plugin id.
- [ ] Running lesson executes expected plugin behavior.

---

## Important distinction

- **PinCS deployment** (`pincs.stanford.edu/pickcode-plugins`) is controlled by this server workflow.
- **Pickcode's own production environment** (`pickcode.io`) is a separate release process owned by the Pickcode team.
