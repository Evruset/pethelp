const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');
const clinics = require('./clinic-fixtures.cjs');
const { uuid, SOURCE } = require('../local/rich-demo-namespace.cjs');

const services = {
  GENERAL_VISIT: ['Первичный приём терапевта', 30, 1500],
  VACCINATION: ['Вакцинация', 20, 2100],
  ULTRASOUND: ['УЗИ брюшной полости', 40, 2800],
  DENTISTRY: ['Консультация ветеринарного стоматолога', 30, 2300],
};
const slotSource = 'LOCAL_VETORA_CLINIC_FIXTURES';

async function insertClinic(client, fixture, inserted) {
  const { clinicId, locationId, employeeId, name, address, extraService, serviceIds } = fixture;
  const clinic = await client.query(`
    INSERT INTO clinic_schema.clinics(id, legal_name, public_name, timezone, booking_contract_profile)
    VALUES($1, $2, $3, 'Europe/Moscow', 'MVP_V1_MANUAL') ON CONFLICT (id) DO NOTHING
  `, [clinicId, 'Тестовая клиника «' + name + '»', name]);
  inserted.clinics += clinic.rowCount;
  const location = await client.query(`
    INSERT INTO clinic_schema.clinic_locations(id, clinic_id, address)
    VALUES($1, $2, $3) ON CONFLICT (id) DO NOTHING
  `, [locationId, clinicId, address]);
  inserted.branches += location.rowCount;

  const owned = await client.query(`
    SELECT clinic.id FROM clinic_schema.clinics clinic
    JOIN clinic_schema.clinic_locations location ON location.clinic_id = clinic.id
    WHERE clinic.id = $1 AND location.id = $2 AND clinic.legal_name = $3
  `, [clinicId, locationId, 'Тестовая клиника «' + name + '»']);
  assert.equal(owned.rowCount, 1, 'Unexpected preview clinic or branch identity');

  await client.query('INSERT INTO identity_schema.users(id) VALUES($1) ON CONFLICT (id) DO NOTHING', [employeeId]);
  const membership = await client.query(`
    INSERT INTO clinic_schema.employee_location_memberships(employee_id, clinic_location_id, role)
    VALUES($1, $2, 'CLINIC_ADMIN') ON CONFLICT (employee_id, clinic_location_id) DO NOTHING
  `, [employeeId, locationId]);
  inserted.memberships += membership.rowCount;

  for (const [index, code] of ['GENERAL_VISIT', extraService].entries()) {
    const [displayName, duration, price] = services[code];
    const serviceId = serviceIds[index];
    const service = await client.query(`
      INSERT INTO clinic_schema.clinic_services
        (id, clinic_location_id, code, display_name, duration_minutes, price_amount, currency, supported_species)
      VALUES($1, $2, $3, $4, $5, $6, 'RUB', ARRAY['DOG','CAT']) ON CONFLICT (id) DO NOTHING
    `, [serviceId, locationId, code, displayName, duration, price]);
    inserted.services += service.rowCount;

    const windows = await client.query(`
      WITH upcoming AS (
        SELECT (transaction_timestamp() AT TIME ZONE 'Europe/Moscow')::date + day AS date
        FROM generate_series(1, 7) AS days(day)
      )
      INSERT INTO clinic_schema.appointment_slots
        (clinic_location_id, service_id, starts_at, ends_at, source, external_slot_id)
      SELECT service.clinic_location_id, service.id,
             (upcoming.date + times.start) AT TIME ZONE 'Europe/Moscow',
             (upcoming.date + times.start) AT TIME ZONE 'Europe/Moscow' + make_interval(mins => service.duration_minutes),
             $5, service.id::text || '/' || upcoming.date::text || '/' || times.start::text
      FROM clinic_schema.clinic_services service CROSS JOIN upcoming
      CROSS JOIN unnest($4::time[]) AS times(start)
      WHERE service.id = $1 AND service.clinic_location_id = $2 AND service.code = $3 AND service.active
      ON CONFLICT (source, external_slot_id) DO NOTHING
    `, [serviceId, locationId, code, index === 0 ? ['10:00', '14:00'] : ['12:00', '16:00'], slotSource]);
    inserted.slots += windows.rowCount;
  }
}

async function main() {
  const url = new URL(process.env.DATABASE_URL);
  assert.equal(process.env.NODE_ENV, 'development');
  assert.equal(process.env.WORKERS_ENABLED, 'false');
  assert.ok(['postgres:', 'postgresql:'].includes(url.protocol));
  assert.equal(url.hostname, 'postgres');
  assert.equal(url.username, 'vethelp');
  assert.equal(url.pathname, '/vetora_preview_live');

  const requireBackend = createRequire(resolve(__dirname, '../../backend/package.json'));
  const { Client } = requireBackend('pg');
  const client = new Client({ connectionString: url.href });
  await client.connect();
  try {
    await client.query('BEGIN');
    const marker = await client.query(`
      SELECT current_database() AS database, current_user AS username, EXISTS (
        SELECT 1 FROM clinic_schema.clinics clinic
        JOIN clinic_schema.clinic_locations location ON location.clinic_id = clinic.id
        JOIN clinic_schema.appointment_slots slot ON slot.clinic_location_id = location.id
        WHERE clinic.id = $1 AND location.id = $2 AND slot.source = $3
      ) AS restored
    `, [uuid('90', 1), uuid('91', 1), SOURCE]);
    assert.deepEqual(marker.rows, [{ database: 'vetora_preview_live', username: 'vethelp', restored: true }]);

    const inserted = { clinics: 0, branches: 0, services: 0, slots: 0, memberships: 0 };
    for (const clinic of clinics) await insertClinic(client, clinic, inserted);
    await client.query('COMMIT');
    console.log(JSON.stringify({ inserted }));
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
