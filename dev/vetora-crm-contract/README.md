# Vetora booking and clinic contract check

The harness starts the real Nest app and Vetora Web gateway inside an isolated
Compose project. Reception commands call Nest with scoped employee JWTs.
Public availability and guest requests go through the actual gateway over
HTTP. PostgreSQL migrations and synthetic fixtures stay inside the fresh
project, which exposes no ports on the host.

Run from the repository root with a fresh dedicated project name.

```sh
project=vetora-crm-contract-local
docker compose -p "$project" -f docker-compose.local.yml -f dev/vetora-crm-contract/compose.yml up -d backend
docker compose -p "$project" -f docker-compose.local.yml -f dev/vetora-crm-contract/compose.yml logs --tail=12 backend
```

After the backend logs show `Migrations complete!`, run the check and remove
that dedicated test project.

```sh
docker compose -p "$project" -f docker-compose.local.yml -f dev/vetora-crm-contract/compose.yml exec -T backend node /workspace/dev/vetora-crm-contract/verify.cjs
docker compose -p "$project" -f docker-compose.local.yml -f dev/vetora-crm-contract/compose.yml down -v
```

The check exercises staff authorization, manual slot creation, public
availability, guest hold submission and replay, the clinic queue and
versioned decisions. It also verifies confirmation in the appointment
registry, cancellation and rejection in the original guest receipt, and
release of capacity.
