#!/usr/bin/env bash
set -euo pipefail
umask 077
set -C
if [[ ! ${1:-} =~ ^https://[a-z0-9.-]+(,https://[a-z0-9.-]+)*$ ]]; then
  echo "Expected comma-separated HTTPS origins" >&2
  exit 2
fi
{
  printf 'CORS_ALLOWED_ORIGINS=%s\n' "$1"
  for name in POSTGRES_PASSWORD MIGRATION_PASSWORD APP_PASSWORD JWT_SECRET AUTH_OTP_PEPPER \
              AUTH_OTP_ANTI_FRAUD_PEPPER OWNER_PET_IDEMPOTENCY_HMAC_KEY WORKER_SERVICE_TOKEN; do
    secret=$(openssl rand -hex 32)
    printf '%s=%s\n' "$name" "$secret"
  done
} > vm.env
touch allow-install
