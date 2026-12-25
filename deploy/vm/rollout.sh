#!/usr/bin/env bash
# Run from an unpacked release, under the deployment lock.
set -euo pipefail
umask 077
cd "$(dirname "$0")"
root=$(cd ../.. && pwd)
export RELEASE="${PWD##*/}"
[[ $RELEASE =~ ^[a-z0-9][a-z0-9.-]{0,100}$ ]]
[[ -s $root/vm.env ]] || { echo "Missing vm.env on VM" >&2; exit 1; }
compose() {
  docker compose -p "${COMPOSE_PROJECT_NAME:-vethelpvm}" --env-file "$root/vm.env" -f compose.yml "$@"
}
compose config -q
for service in migrations backend portal web; do
  docker image inspect "vethelp/$service:$RELEASE" >/dev/null
done
# A missing database must not be mistaken for a first install.
project=${COMPOSE_PROJECT_NAME:-vethelpvm}
previous=$(compose ps -aq backend)
if [[ -f $root/allow-install && ! -e $root/current && -z $previous ]]; then
  compose up -d --no-recreate --wait --wait-timeout 120 postgres
else
  database=$(compose ps -q postgres)
  [[ -s $root/current && -n $previous && -n $database ]] || {
    echo "Incomplete installation. Inspect database and document volumes before recovery." >&2
    exit 1
  }
  check_volume() {
    local actual
    actual=$(docker inspect --format "{{range .Mounts}}{{if eq .Destination \"$2\"}}{{.Name}}{{end}}{{end}}" "$1")
    [[ $actual == "${project}_$3" ]] && docker volume inspect "$actual" >/dev/null || {
      echo "Unexpected or missing $3 volume" >&2
      exit 1
    }
  }
  check_volume "$database" /var/lib/postgresql/data pgdata
  check_volume "$previous" /documents documents
  compose exec -T postgres psql -X -U postgres -d vethelp -Atc \
    'SELECT EXISTS (SELECT FROM public.schema_migrations) AND EXISTS (SELECT FROM public.schema_migration_checksums)' | grep -qx t
  mkdir -p "$root/backups"
  backup=$(mktemp -d "$root/backups/$RELEASE.XXXXXX")
  echo "Stopping writes. Backup directory: $backup"
  compose stop web portal backend
  compose exec -T postgres pg_dump -U postgres -d vethelp -Fc > "$backup/database.dump"
  compose exec -T postgres pg_restore -l < "$backup/database.dump" >/dev/null
  docker cp "$previous:/documents/." - > "$backup/documents.tar"
  tar -tf "$backup/documents.tar" >/dev/null
fi
if ! compose run --rm --no-deps -T migrations > migration.log 2>&1; then
  echo 'Migration failed. Inspect the private migration.log on the host.' >&2
  exit 1
fi
compose run --rm --no-deps -T migrations npm run migrate:verify
compose exec -T postgres psql -X -v ON_ERROR_STOP=1 -U postgres -d vethelp < runtime.sql
# Failed readiness or isolation probes must not leave the candidate serving traffic.
trap 'compose stop web portal backend' EXIT
compose up -d --no-deps --wait --wait-timeout 120 backend
compose up -d --no-deps --wait --wait-timeout 120 portal web
bash smoke.sh
printf '%s\n' "$RELEASE" > "$root/current.new"
mv "$root/current.new" "$root/current"
rm -f "$root/allow-install"
trap - EXIT
