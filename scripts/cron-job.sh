#!/bin/zsh
# Runs one worker job from cron, without Redis:  scripts/cron-job.sh detect
# Installed in crontab for registrations (see docs/04-setup-and-deployment.md).
# Every run reads the official sites live; output goes to logs/cron.log.
set -u
ROOT="${0:A:h:h}"
cd "$ROOT" || exit 1
export PATH="/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin"
mkdir -p logs
JOB="${1:?job name}"
LOCK="logs/.$JOB.lock"
# Skip if the previous run of this job is still going.
if ! mkdir "$LOCK" 2>/dev/null; then
  echo "$(date '+%F %T') $JOB skipped: previous run still going" >> logs/cron.log; exit 0
fi
trap 'rmdir "$LOCK"' EXIT
set -a; source ./.env.local; set +a
echo "$(date '+%F %T') $JOB start" >> logs/cron.log
npx tsx workers/index.ts --once "$JOB" >> logs/cron.log 2>&1
echo "$(date '+%F %T') $JOB end (exit $?)" >> logs/cron.log
