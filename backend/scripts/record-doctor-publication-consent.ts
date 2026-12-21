import { readFileSync } from 'node:fs';
import { Pool } from 'pg';
import { recordDoctorPublicationConsent } from '../src/public-catalog/doctor-publication-consent';

async function main() {
  if (!process.env.DATABASE_URL) throw Error('CONSENT_DATABASE_REQUIRED');
  const input: unknown = JSON.parse(readFileSync(0, 'utf8'));
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
  try {
    const result = await recordDoctorPublicationConsent(
      { query: (sql, values = []) => pool.query(sql, [...values]) },
      input,
    );
    console.log(JSON.stringify(result));
  } finally {
    await pool.end();
  }
}

void main().catch((error: unknown) => {
  const code = error instanceof Error && /^(INVALID_CONSENT_|CONSENT_)[A-Z_]+$/.test(error.message)
    ? error.message : 'CONSENT_OPERATION_FAILED';
  console.error(code);
  process.exitCode = 1;
});
