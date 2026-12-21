const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');
const { stableId, supplemental, specialtyProfiles } = require('./catalog-preview.cjs');

const slotSource = 'LOCAL_VETORA_PHYSICIANS';
const riverServices = [
  ['GENERAL_VISIT', 'Первичный приём терапевта', 30, 1500],
  ['VACCINATION', 'Вакцинация', 20, 2100],
];

async function seedDoctor(client, locationId, doctor, time) {
  const rows = await client.query(`
    SELECT service.id AS service_id, specialty.id AS specialty_id
    FROM clinic_schema.clinic_services service
    CROSS JOIN catalog_schema.specialties specialty
    WHERE service.clinic_location_id = $1 AND service.code = $2 AND service.active
      AND specialty.code = $3
  `, [locationId, doctor.serviceCode, doctor.specialtyCode]);
  assert.equal(rows.rowCount, 1, 'Expected one exact test service and specialty');
  const { service_id, specialty_id } = rows.rows[0];
  const inserted = await client.query(`
    INSERT INTO catalog_schema.doctors(id, clinic_location_id, full_name, specialty_id, public_booking_enabled)
    VALUES($1, $2, $3, $4, false) ON CONFLICT (id) DO NOTHING
  `, [doctor.doctorId, locationId, doctor.name, specialty_id]);
  const slots = await client.query(`
    WITH upcoming AS (
      SELECT (transaction_timestamp() AT TIME ZONE 'Europe/Moscow')::date + day AS date
      FROM generate_series(1, 7) AS days(day)
    )
    INSERT INTO clinic_schema.appointment_slots
      (clinic_location_id, service_id, starts_at, ends_at, source, external_slot_id, doctor_id, specialty_id)
    SELECT service.clinic_location_id, service.id, starts.start_time,
      starts.start_time + make_interval(mins => service.duration_minutes),
      $4, doctor.id::text || '/' || upcoming.date::text || '/' || $5::time::text, doctor.id, doctor.specialty_id
    FROM clinic_schema.clinic_services service
    JOIN catalog_schema.doctors doctor ON doctor.clinic_location_id = service.clinic_location_id
    CROSS JOIN upcoming
    CROSS JOIN LATERAL (SELECT ((upcoming.date + $5::time) AT TIME ZONE 'Europe/Moscow') AS start_time) AS starts
    WHERE doctor.id = $1 AND doctor.clinic_location_id = $2 AND service.id = $3 AND doctor.active
    ON CONFLICT (source, external_slot_id) DO NOTHING
  `, [doctor.doctorId, locationId, service_id, slotSource, time]);
  return { doctors: inserted.rowCount, slots: slots.rowCount };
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
    const identity = await client.query(`
      SELECT current_database() AS database, current_user AS username,
        (SELECT count(*)::int FROM clinic_schema.clinic_locations
         WHERE id = ANY($1::uuid[]) AND status = 'ACTIVE') AS locations
    `, [supplemental.map(branch => branch.locationId)]);
    assert.deepEqual(identity.rows, [{ database: 'vetora_preview_live', username: 'vethelp', locations: supplemental.length }]);

    for (const code of ['PREVENTIVE', 'IMAGING', 'DENTIST']) {
      await client.query(`
        INSERT INTO catalog_schema.specialties(id, code, name)
        VALUES($1, $2, $3) ON CONFLICT (code) DO NOTHING
      `, [stableId('synthetic-specialty/' + code), code, specialtyProfiles[code][0]]);
    }
    const river = supplemental.find(branch => branch.key === 'river');
    const counters = { services: 0, doctors: 0, slots: 0 };
    for (const [code, name, duration, price] of riverServices) {
      const inserted = await client.query(`
        INSERT INTO clinic_schema.clinic_services
          (id, clinic_location_id, code, display_name, duration_minutes, price_amount, currency, supported_species)
        VALUES($1, $2, $3, $4, $5, $6, 'RUB', ARRAY['DOG','CAT'])
        ON CONFLICT (clinic_location_id, code) DO NOTHING
      `, [stableId('river/service/' + code), river.locationId, code, name, duration, price]);
      counters.services += inserted.rowCount;
    }
    for (const branch of supplemental) {
      for (const [index, doctor] of branch.doctors.entries()) {
        const result = await seedDoctor(client, branch.locationId, doctor, index ? '13:00' : '09:00');
        counters.doctors += result.doctors;
        counters.slots += result.slots;
      }
    }
    await client.query('COMMIT');
    console.log(JSON.stringify(counters));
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
