#!/usr/bin/env bash
# Deploys one commit of main on the server (DEPLOY.md, "Automatic deploys").
#
# Started by GitHub Actions over SSH as the `deploy` user. Its key may run nothing else
# (/home/deploy/.ssh/authorized_keys):
#   command="/bin/bash /docker/taskmanager/deploy/deploy.sh",restrict ssh-ed25519 AAAA… github-actions-taskmanager
# The commit id arrives in SSH_ORIGINAL_COMMAND. By hand, as deploy, in /docker/taskmanager:
#   bash deploy/deploy.sh <full commit id>
#
# 1. check the commit is on main      2. back up the database
# 3. check out that commit (compose file and this script)
# 4. pull its image, start it, wait until healthy
# 5. on failure start the previous version again
# 6. keep the images of the current and previous version, remove older ones
#
# Database migrations run in the new container before the app starts (DEPLOY.md, "Database schema").
# If one fails, the container is not healthy and step 5 follows.
#
# Everything is inside main(), called on the last line: bash has read the whole function
# before step 3 replaces this file with the new commit's version.
set -Eeuo pipefail

APP_DIR=/docker/taskmanager
BACKUP_DIR=/docker/taskmanager-backups
STATE_FILE="$BACKUP_DIR/deployed-commit"
KEEP_BACKUPS=14
IMAGE=ghcr.io/speedle-phd/taskmanager
SERVICES=(nextjs_prod) # db is never pulled or upgraded by a deploy
WAIT_SECONDS=300

log() { printf '%s  %s\n' "$(date -u +%H:%M:%S)" "$*"; }
fail() {
   log "ERROR: $*"
   exit 1
}
# docker compose with the server's .env (read automatically) and an image tag.
compose() { TASKMANAGER_TAG="$1" docker compose "${@:2}"; }

backup() {
   local file
   file="$BACKUP_DIR/taskmanager-$(date -u +%Y%m%d-%H%M%S)-${1:0:7}.dump"
   log "backing up the database to $file"
   # Custom format: restore with pg_restore (DEPLOY.md, "Backups").
   compose main exec -T db pg_dump -U postgres -Fc postgres >"$file.part"
   mv "$file.part" "$file"
   # Keep the newest ones.
   find "$BACKUP_DIR" -maxdepth 1 -name 'taskmanager-*.dump' -printf '%T@ %p\n' | sort -rn | tail -n +$((KEEP_BACKUPS + 1)) | cut -d' ' -f2- | xargs -r rm --
}

# Plain `docker compose up -d` (no TASKMANAGER_TAG) then starts the deployed version, not a newer `main`.
retag() { docker tag "$IMAGE:$1" "$IMAGE:main"; }

cleanup() {
   local ref
   { docker images --format '{{.Repository}}:{{.Tag}}' | grep "^$IMAGE:" || true; } | while read -r ref; do
      case "${ref##*:}" in
         "$1" | "$2" | main) ;;
         *) docker image rm "$ref" >/dev/null || true ;;
      esac
   done
   # Only this app's dangling layers (CI sets the source label), never other apps' images on the host.
   # A failed cleanup must not fail a deploy that already succeeded.
   docker image prune -f --filter "label=org.opencontainers.image.source=https://github.com/Speedle-phd/nextjs_taskmanager" >/dev/null ||
      log "image cleanup failed (the deploy itself succeeded)"
}

rollback() {
   local previous="$1" head="$2"
   if [[ -n "$previous" ]]; then
      log "rolling back to ${previous:0:7}"
      git -c advice.detachedHead=false checkout --quiet --detach "$previous"
      if compose "$previous" up -d --no-build --wait --wait-timeout "$WAIT_SECONDS"; then
         retag "$previous"
         log "back on ${previous:0:7}"
      else
         log "the previous version isn't healthy either: look at 'docker compose ps' and the logs on the server"
      fi
   else
      # First automatic deploy: nothing pulled before, so build the old commit on the server as before.
      log "first deploy: going back to ${head:0:7}, built on the server"
      git -c advice.detachedHead=false checkout --quiet --detach "$head"
      compose main up -d --build --wait --wait-timeout "$WAIT_SECONDS" || log "that isn't healthy either: look at 'docker compose ps' on the server"
   fi
}

main() {
   local sha="${SSH_ORIGINAL_COMMAND:-${1:-}}"
   [[ "$sha" =~ ^[0-9a-f]{40}$ ]] || fail "expected a full commit id, got '${sha:0:60}'"

   mkdir -p "$BACKUP_DIR"
   exec 9>"$BACKUP_DIR/.deploy.lock"
   flock -n 9 || fail "another deploy is running"

   cd "$APP_DIR"
   [[ -f .env ]] || fail "$APP_DIR/.env is missing"
   [[ -z "$(git status --porcelain --untracked-files=no)" ]] ||
      fail "changed files in $APP_DIR (see 'git status'); undo or commit them first"

   log "fetching main"
   git fetch --quiet origin main
   git merge-base --is-ancestor "$sha" FETCH_HEAD || fail "${sha:0:7} is not on main"

   local previous="" head
   [[ -f "$STATE_FILE" ]] && previous="$(<"$STATE_FILE")"
   head="$(git rev-parse HEAD)"

   backup "$sha"

   log "checking out ${sha:0:7}"
   git -c advice.detachedHead=false checkout --quiet --detach "$sha"

   log "pulling the image"
   compose "$sha" pull --quiet "${SERVICES[@]}"

   log "starting ${sha:0:7} (waiting up to ${WAIT_SECONDS}s for healthy)"
   if compose "$sha" up -d --no-build --wait --wait-timeout "$WAIT_SECONDS"; then
      echo "$sha" >"$STATE_FILE"
      retag "$sha"
      cleanup "$sha" "${previous:-none}"
      compose "$sha" ps
      log "deployed ${sha:0:7}"
   else
      log "not healthy:"
      compose "$sha" ps || true
      compose "$sha" logs --tail 40 "${SERVICES[@]}" || true
      rollback "$previous" "$head"
      fail "deploy of ${sha:0:7} failed"
   fi
}

main "$@"
exit
