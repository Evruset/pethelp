import { randomUUID } from 'node:crypto';
import { Pool, PoolClient } from 'pg';
import { DatabaseService } from '../src/database/database.service';
import { PublicCatalogService } from '../src/public-catalog/public-catalog.service';
import { recordDoctorPublicationConsent } from '../src/public-catalog/doctor-publication-consent';

const migration = require('../migrations/node-pg/1719840000000_add_doctor_publication_consents.js');

function isolatedDatabase() {
  const url = new URL(process.env.DATABASE_URL ?? '');
  if (process.env.NODE_ENV !== 'test' ||
      process.env.VETORA_HOME_SERVER_TEST_MARKER !== 'VETORA_HOME_SERVER_ISOLATED_V1' ||
      url.hostname !== 'postgres' || url.username !== 'vetora_home_test' ||
      !/^\/vetora_home_server_test_[a-f0-9]{16}$/.test(url.pathname)) {
    throw Error('ISOLATED_VETORA_TEST_DATABASE_REQUIRED');
  }
  return url;
}

async function expectCheckViolation(client: PoolClient, statement: string, values: string[] = []) {
  await client.query('SAVEPOINT expected_failure');
  try {
    await expect(client.query(statement, values)).rejects.toMatchObject({ code: '23514' });
  } finally {
    await client.query('ROLLBACK TO SAVEPOINT expected_failure');
    await client.query('RELEASE SAVEPOINT expected_failure');
  }
}

describe('public doctor consent with real PostgreSQL, rolled back after verification', () => {
  afterEach(() => jest.restoreAllMocks());

  it('binds exact verified affiliation, denies unapproved disclosure and preserves revocation history', async () => {
    const url = isolatedDatabase();
    const pool = new Pool({ connectionString: url.toString(), max: 1 });
    const client = await pool.connect();
    try {
      const { rows: [identity] } = await client.query(`
        SELECT current_database() AS name, current_user AS actor, pg_get_userbyid(datdba) AS owner,
          shobj_description(oid, 'pg_database') AS marker
        FROM pg_database WHERE datname = current_database()
      `);
      expect(identity).toEqual({ name: url.pathname.slice(1), actor: 'vetora_home_test', owner: 'vetora_home_test',
        marker: 'VETORA_HOME_SERVER_ISOLATED_V1' });
      await client.query('BEGIN');
      await client.query("SET LOCAL lock_timeout = '1s'");
      let ddl = '';
      migration.up({ sql: (statement: string) => { ddl = statement; } });
      await client.query(ddl);

      const clinicId = randomUUID(), locationId = randomUUID(), staffId = randomUUID(), userId = randomUUID();
      const linkId = randomUUID(), linkedDoctorId = randomUUID(), serviceId = randomUUID();
      await client.query('INSERT INTO identity_schema.users (id) VALUES ($1)', [userId]);
      await client.query("INSERT INTO clinic_schema.clinics (id, legal_name, public_name) VALUES ($1, 'Consent QA', 'Consent QA')", [clinicId]);
      await client.query("INSERT INTO clinic_schema.clinic_locations (id, clinic_id, address) VALUES ($1, $2, 'Isolated QA')", [locationId, clinicId]);
      await client.query("INSERT INTO clinic_schema.clinic_staff (id, clinic_location_id, code, display_name) VALUES ($1, $2, 'CONSENT-QA', 'Synthetic Doctor')", [staffId, locationId]);
      await client.query(`INSERT INTO catalog_schema.doctors (id, clinic_location_id, full_name, specialty_id)
        SELECT $1, $2, 'Synthetic Doctor', id FROM catalog_schema.specialties WHERE code = 'THERAPIST'`, [linkedDoctorId, locationId]);
      await client.query(`INSERT INTO clinic_schema.employee_location_memberships (employee_id, clinic_location_id, role)
        VALUES ($1, $2, 'CLINIC_VETERINARIAN')`, [userId, locationId]);
      await client.query(`INSERT INTO clinical_schema.doctor_identity_links
        (id, user_id, doctor_id, staff_id, location_id, verified_by, verification_source)
        VALUES ($1, $2, $3, $4, $5, $2, 'SYNTHETIC_FIXTURE')`, [linkId, userId, linkedDoctorId, staffId, locationId]);
      await client.query(`INSERT INTO clinic_schema.clinic_services (id, clinic_location_id, code, display_name, duration_minutes, price_amount, currency)
        VALUES ($1, $2, 'CONSENT-QA', 'Synthetic consultation', 30, 1000, 'RUB')`, [serviceId, locationId]);
      await client.query(`INSERT INTO clinic_schema.appointment_slots (clinic_location_id, service_id, staff_id, starts_at, ends_at)
        VALUES ($1, $2, $3, clock_timestamp() + interval '1 day', clock_timestamp() + interval '1 day 30 minutes')`, [locationId, serviceId, staffId]);

      const database: Pick<DatabaseService, 'query'> = { query: (text, values = []) => client.query(text, [...values]) };
      const catalog = new PublicCatalogService(database as DatabaseService);
      const booking = { locationId, doctorId: staffId, from: new Date(), to: new Date(Date.now() + 2 * 86400000),
        limit: 20, petContextApplied: false };
      const list = () => catalog.listDoctors({ clinicId, locationId, limit: 20 });
      const policyVersion = 'isolated-QA-v1';
      jest.replaceProperty(process, 'env', { ...process.env, PUBLIC_DOCTOR_CONSENT_POLICY_VERSION: policyVersion });
      const grant = { kind: 'grant', identityLinkId: linkId, locationId, clinicId, policyVersion,
        evidenceRef: randomUUID(), consentedAt: new Date().toISOString() };
      expect(await catalog.readDoctor(staffId)).toBeUndefined();
      expect((await catalog.readBookingSelection(booking))?.slots).toEqual([]);
      await expect(recordDoctorPublicationConsent(database, grant)).rejects.toThrow('CONSENT_GRANT_NOT_RECORDED');
      await client.query("UPDATE clinical_schema.doctor_identity_links SET verification_source = 'VERIFIED_STAFFING' WHERE id = $1", [linkId]);
      await expect(recordDoctorPublicationConsent(database, { ...grant, clinicId: randomUUID() })).rejects.toThrow('CONSENT_GRANT_NOT_RECORDED');
      await expect(recordDoctorPublicationConsent(database, { ...grant, policyVersion: 'other-policy' })).rejects.toThrow('CONSENT_POLICY_MISMATCH');
      const recorded = await recordDoctorPublicationConsent(database, grant);
      await expect(recordDoctorPublicationConsent(database, { ...grant, evidenceRef: randomUUID() })).rejects.toThrow('CONSENT_GRANT_NOT_RECORDED');
      expect((await list()).doctors.map(doctor => doctor.id)).toEqual([staffId]);
      expect((await catalog.readDoctor(staffId))?.displayName).toBe('Synthetic Doctor');
      expect((await catalog.readBookingSelection(booking))?.slots).toHaveLength(1);

      delete process.env.PUBLIC_DOCTOR_CONSENT_POLICY_VERSION;
      expect((await list()).doctors).toEqual([]);
      expect(await catalog.readDoctor(staffId)).toBeUndefined();
      expect(await catalog.readBookingSelection(booking)).toBeUndefined();
      process.env.PUBLIC_DOCTOR_CONSENT_POLICY_VERSION = 'other-policy';
      expect((await list()).doctors).toEqual([]);
      expect(await catalog.readDoctor(staffId)).toBeUndefined();
      process.env.PUBLIC_DOCTOR_CONSENT_POLICY_VERSION = policyVersion;
      await client.query('UPDATE clinical_schema.doctor_identity_links SET active = false WHERE id = $1', [linkId]);
      expect(await catalog.readDoctor(staffId)).toBeUndefined();
      await client.query('UPDATE clinical_schema.doctor_identity_links SET active = true WHERE id = $1', [linkId]);
      await client.query(`UPDATE clinic_schema.employee_location_memberships SET active = false, revoked_at = clock_timestamp()
        WHERE employee_id = $1 AND clinic_location_id = $2`, [userId, locationId]);
      expect(await catalog.readDoctor(staffId)).toBeUndefined();

      delete process.env.PUBLIC_DOCTOR_CONSENT_POLICY_VERSION;
      const revoke = { kind: 'revoke', consentId: recorded.consentId, evidenceRef: randomUUID(), reason: 'CORRECTION' };
      expect(await recordDoctorPublicationConsent(database, revoke)).toEqual({ consentId: recorded.consentId, status: 'REVOKED' });
      await expect(recordDoctorPublicationConsent(database, revoke)).rejects.toThrow('CONSENT_REVOCATION_NOT_RECORDED');
      await expectCheckViolation(client, 'DELETE FROM clinic_schema.doctor_publication_consents WHERE id = $1', [recorded.consentId]);
      await expectCheckViolation(client, 'UPDATE clinic_schema.doctor_publication_consents SET revoked_at = NULL WHERE id = $1', [recorded.consentId]);
      await expectCheckViolation(client, 'TRUNCATE clinic_schema.doctor_publication_consents');
      await client.query(`UPDATE clinic_schema.employee_location_memberships SET active = true, revoked_at = NULL
        WHERE employee_id = $1 AND clinic_location_id = $2`, [userId, locationId]);
      process.env.PUBLIC_DOCTOR_CONSENT_POLICY_VERSION = policyVersion;
      expect((await list()).doctors).toEqual([]);
      expect(await catalog.readDoctor(staffId)).toBeUndefined();
      expect((await catalog.readBookingSelection(booking))?.slots).toEqual([]);
      await expect(recordDoctorPublicationConsent(database, grant)).rejects.toThrow('CONSENT_GRANT_NOT_RECORDED');
      await expect(recordDoctorPublicationConsent(database, { ...grant, evidenceRef: randomUUID() }))
        .rejects.toThrow('CONSENT_GRANT_NOT_RECORDED');
      await client.query('SELECT pg_sleep(0.01)');
      await recordDoctorPublicationConsent(database, {
        ...grant, consentedAt: new Date().toISOString(), evidenceRef: randomUUID(),
      });
      expect((await list()).doctors.map(doctor => doctor.id)).toEqual([staffId]);
      const { rows } = await client.query('SELECT revoked_at, revocation_reason FROM clinic_schema.doctor_publication_consents WHERE staff_id = $1 ORDER BY recorded_at', [staffId]);
      expect(rows).toEqual([{ revoked_at: expect.any(Date), revocation_reason: 'CORRECTION' },
        { revoked_at: null, revocation_reason: null }]);
    } finally {
      await client.query('ROLLBACK');
      client.release();
      await pool.end();
    }
  });
});
