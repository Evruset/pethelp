#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
: "${RELEASE:?release tag required}"
docker build -f deploy/vm/backend.Dockerfile --target migrations -t "vethelp/migrations:$RELEASE" backend
docker build -f deploy/vm/backend.Dockerfile -t "vethelp/backend:$RELEASE" backend
docker build -f deploy/vm/portal.Dockerfile -t "vethelp/portal:$RELEASE" apps/clinic-portal
docker build -f deploy/vm/web.Dockerfile -t "vethelp/web:$RELEASE" apps/vetora-web
