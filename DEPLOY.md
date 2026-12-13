# Deploying the task manager

Production runs from `docker-compose.yaml` with `Dockerfile.prod`: the Next.js app
(`nextjs_prod`, port 8083 on the host) and PostgreSQL (`db`). Settings live in `.env`
next to the compose file on the server and never go to GitHub.

## Automatic deploys (GitHub Actions)

`.github/workflows/ci.yml` runs on every pull request and every push to `main`
(pushes that only change `*.md` or `.github/dependabot.yml` are skipped):

| Job | Pull request | Push to main |
|---|---|---|
| Dependency review (blocks new deps with known high/critical vulnerabilities) | ✓ | |
| Checks: `npm ci`, `tsc --noEmit`, `npm run lint` | ✓ | ✓ |
| Image: builds `Dockerfile.prod` | build only | build + push `ghcr.io/speedle-phd/taskmanager:<commit>` and `:main` |
| Deploy over SSH | | ✓ |

The deploy logs in to the server as the user `deploy`, whose key for this app may
only run `deploy/deploy.sh`. The script:

1. checks the commit is on `main` and that `/docker/taskmanager` has no changed files,
2. backs up the database to `/docker/taskmanager-backups` (`pg_dump -Fc`, keeps the newest 14),
3. checks out that commit in `/docker/taskmanager` (compose file and the script),
4. pulls that commit's image and starts it, waiting up to 5 minutes for "healthy"
   (health check: `GET /api/v1/test`),
5. on failure starts the previous version again (the job turns red),
6. keeps the images of the current and the previous version, removes older ones.

The deployed commit is in `/docker/taskmanager-backups/deployed-commit`. PostgreSQL is
never pulled or upgraded by a deploy, and the deploy runs no migrations (see
"Database schema").

Dependabot (`.github/dependabot.yml`) opens weekly PRs for npm packages, the Node base
image and the GitHub Actions. **Merging one deploys it.** Nothing merges automatically.

### One-time setup

Same server and `deploy` user as Hearth. Every command below runs as `deploy`
(`sudo -u deploy -H …`), never as root: root-owned files in `.git` break the next deploy.

**1. Find the current compose project name.** It decides which database volume is
used. In `/docker/taskmanager` the default project name is `taskmanager`; if the app runs
elsewhere today under another name, a new folder would start an **empty** database.

```bash
docker inspect taskmanager_postgres --format '{{index .Config.Labels "com.docker.compose.project"}}'
docker volume ls | grep pgdata
```

**2. Clone to `/docker/taskmanager`** and move the settings over:

```bash
sudo mkdir -p /docker/taskmanager /docker/taskmanager-backups
sudo chown deploy:deploy /docker/taskmanager /docker/taskmanager-backups
sudo -u deploy -H git clone https://github.com/Speedle-phd/nextjs_taskmanager.git /docker/taskmanager
sudo cp <old folder>/.env /docker/taskmanager/.env
sudo chown deploy:deploy /docker/taskmanager/.env && sudo chmod 600 /docker/taskmanager/.env
# Only if step 1 printed something other than "taskmanager":
echo 'COMPOSE_PROJECT_NAME=<name from step 1>' | sudo -u deploy tee -a /docker/taskmanager/.env
```

If the app already runs from `/docker/taskmanager` as a git clone, only fix the owner
(`sudo chown -R deploy:deploy /docker/taskmanager`) and check `git status` is clean.

**3. Switch over** (only when the folder changed): stop the old stack without deleting
volumes, then start from the new folder and check the data is there.

```bash
cd <old folder> && sudo docker compose down          # no -v: that would delete the database
sudo -u deploy -H bash -c 'cd /docker/taskmanager && docker compose up -d --build --wait'
```

**4. The CI key.** On your PC: `ssh-keygen -t ed25519 -f taskmanager_deploy -C github-actions-taskmanager -N ""`.
Add a line to `/home/deploy/.ssh/authorized_keys` (each key line has its own command,
so Hearth's key is unaffected):

```
command="/bin/bash /docker/taskmanager/deploy/deploy.sh",restrict ssh-ed25519 AAAA… github-actions-taskmanager
```

**5. GitHub secrets** (repo → Settings → Secrets and variables → Actions):
`SSH_HOST` (server address), `SSH_PRIVATE_KEY` (the whole `taskmanager_deploy` file),
`SSH_KNOWN_HOSTS` (`<host> ` + the contents of `/etc/ssh/ssh_host_ed25519_key.pub` on the
server; the same value as Hearth's). Then delete the private key from your PC.

**6. First push.** Checks and the image run; the deploy job **fails once** because the
server checkout doesn't contain `deploy/deploy.sh` yet. Then:

```bash
sudo -u deploy -H bash -c 'cd /docker/taskmanager && git pull'
```

and on GitHub: the run → "Re-run failed jobs". Make the package public once
(github.com/Speedle-phd → Packages → taskmanager → Package settings → Change visibility)
so the server pulls without logging in.

### By hand on the server

```bash
sudo -u deploy -H bash -c 'cd /docker/taskmanager && bash deploy/deploy.sh <full commit id>'   # deploy or roll back to a commit of main
sudo -u deploy -H bash -c 'cd /docker/taskmanager && docker compose ps'
cat /docker/taskmanager-backups/deployed-commit
```

`/docker/taskmanager` is on a detached commit after a deploy, so `git pull` alone no
longer applies. A failed deploy can be repeated on GitHub: the run → "Re-run failed jobs".

### Backups

`/docker/taskmanager-backups/taskmanager-<time>-<commit>.dump`, made before every deploy.
They are on the same machine as the database: copy them off the server regularly.
Restoring replaces the data; stop the app first:

```bash
cd /docker/taskmanager && docker compose stop nextjs_prod
docker compose exec -T db pg_restore -U postgres -d postgres --clean --if-exists < /docker/taskmanager-backups/<file>.dump
docker compose start nextjs_prod
```

## Database schema

The database schema was applied with `drizzle-kit push` (`npm run db:push`). The
migration files in `src/drizzle` only cover the first table, so the deploy does **not**
run `drizzle-kit migrate`. After a deploy that changes `src/drizzle/schema`, apply the
new schema from the running container (it has drizzle-kit, the schema and `DATABASE_URL`):

```bash
sudo -u deploy -H bash -c 'cd /docker/taskmanager && docker compose exec nextjs_prod npx drizzle-kit push'
```

Until then the new code runs against the old schema, so keep changes backward compatible
(new columns nullable or with defaults). Rolling back the code does not roll back the
schema; restoring a backup does.
