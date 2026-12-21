// Transfer the preserved local fixture into a freshly migrated, isolated preview.
const assert = require('node:assert/strict');
const { Client } = require('/workspace/backend/node_modules/pg');

const url = new URL(process.env.DATABASE_URL);
assert.equal(process.env.NODE_ENV, 'development');
assert.equal(process.env.WORKERS_ENABLED, 'false');
assert.equal(url.hostname, 'postgres');
assert.equal(url.pathname, '/vetora_preview_live');
assert.equal(url.username, 'vethelp');
const clone = new URL(url);
clone.pathname = '/vethelp';
const source = new Client({ connectionString: clone.href });
const target = new Client({ connectionString: url.href });

const tables = [
  'identity_schema.users', 'identity_schema.owner_identities',
  'clinic_schema.clinics', 'clinic_schema.clinic_locations', 'clinic_schema.clinic_services',
  'catalog_schema.specialties', 'catalog_schema.doctors',
  'clinic_schema.clinic_staff', 'clinic_schema.clinic_resources', 'clinic_schema.employee_location_memberships',
  'clinic_schema.location_working_hours', 'clinic_schema.schedule_periods', 'clinic_schema.appointment_slots',
  'pet_schema.pets',
  'booking_schema.booking_holds', 'booking_schema.appointments',
  'booking_schema.appointment_events',
  'clinic_schema.clinic_patient_consents', 'clinic_schema.clinic_patient_associations',
  'clinic_schema.clinic_patient_association_revisions', 'clinic_schema.clinic_patient_local_profiles',
];

async function columns(db, schema, table) {
  const result = await db.query(`SELECT column_name FROM information_schema.columns
    WHERE table_schema=$1 AND table_name=$2 AND is_generated='NEVER' ORDER BY ordinal_position`, [schema, table]);
  return result.rows.map(row => row.column_name);
}

async function main() {
  await source.connect();
  await target.connect();
  await source.query('BEGIN READ ONLY');
  await target.query('BEGIN');
  try {
    // Permit the two rich fixture clinics and the known base seed, including
    // only its documented bootstrap owner and receptionist outside the namespaces.
    const marker = (await source.query(`
      SELECT
        (SELECT count(*)::int FROM clinic_schema.appointment_slots WHERE source='LOCAL_RICH_DEMO_V1') AS fixture_slots,
        (SELECT count(*)::int FROM clinic_schema.clinics WHERE
          id NOT IN ('90000000-0000-4000-8000-000000000001','90000000-0000-4000-8000-000000000002')
          AND NOT (id='8cf37d90-547a-462e-a55a-a54dd328ca07' AND public_name='VetHelp Pilot' AND legal_name='VetHelp Pilot LLC')) AS foreign_clinics,
        (SELECT count(*)::int FROM identity_schema.users WHERE id::text !~ '^(92500000|93000000|94000000)-'
          AND id NOT IN ('11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333')) AS foreign_users,
        (SELECT count(*)::int FROM identity_schema.owner_identities
          WHERE user_id<>'11111111-1111-4111-8111-111111111111' OR phone_e164<>'+79991234567') AS foreign_contacts,
        (SELECT count(*)::int FROM pet_schema.pets WHERE id::text NOT LIKE '95000000-%'
          AND NOT (id='22222222-2222-4222-8222-222222222222' AND owner_id='11111111-1111-4111-8111-111111111111')) AS foreign_pets
    `)).rows[0];
    assert.ok(marker.fixture_slots > 0, 'Expected the preserved local Vetora fixture');
    assert.equal(marker.foreign_clinics + marker.foreign_users + marker.foreign_contacts + marker.foreign_pets, 0,
      'Source contains rows outside the known local fixture');
    if (process.argv.includes('--check-source')) {
      await target.query('ROLLBACK');
      console.log('Verified known local source and fixture identities');
      return;
    }
    const clean = await target.query('SELECT count(*)::int AS total FROM clinic_schema.clinics');
    assert.equal(clean.rows[0].total, 0, 'Target must be empty');
    const specialtyIds = new Map();
    for (const table of tables) {
      const [schema, name] = table.split('.');
      const from = await columns(source, schema, name);
      if (!from.length) continue;
      const into = await columns(target, schema, name);
      assert.ok(into.length, 'Missing target table: ' + table);
      const fields = from.filter(key => into.includes(key)).map(key => '"' + key + '"').join(',');
      const { rows: [result] } = await source.query(`SELECT coalesce(jsonb_agg(to_jsonb(t)), '[]') AS items FROM ${table} t`);
      if (!result.items.length) continue;
      for (const row of result.items) {
        if (row.specialty_id && specialtyIds.has(row.specialty_id)) row.specialty_id = specialtyIds.get(row.specialty_id);
      }
      const conflict = table === 'catalog_schema.specialties' ? ' ON CONFLICT (code) DO NOTHING' : '';
      const inserted = await target.query(`INSERT INTO ${table}(${fields}) SELECT ${fields}
        FROM jsonb_populate_recordset(NULL::${table},$1::jsonb)${conflict}`, [JSON.stringify(result.items)]);
      if (table === 'catalog_schema.specialties') {
        const byCode = new Map((await target.query('SELECT id,code FROM catalog_schema.specialties')).rows.map(row => [row.code, row.id]));
        for (const row of result.items) specialtyIds.set(row.id, byCode.get(row.code));
      }
      console.log(table, inserted.rowCount);
    }

    await target.query(`
      UPDATE clinic_schema.clinics
      SET public_name=CASE id
        WHEN '90000000-0000-4000-8000-000000000001' THEN 'Ветцентр на Садовой'
        ELSE 'Ветклиника на Речной' END,
        booking_contract_profile='MVP_V1_MANUAL'
      WHERE id IN ('90000000-0000-4000-8000-000000000001','90000000-0000-4000-8000-000000000002');

      INSERT INTO identity_schema.owner_identities(user_id,phone_e164)
      SELECT owner_id,'+7000'||lpad(row_number() OVER(ORDER BY owner_id)::text,7,'0')
      FROM (SELECT DISTINCT owner_id FROM pet_schema.pets WHERE owner_id::text LIKE '94000000-%') owners
      ON CONFLICT DO NOTHING;

      WITH history AS (
        UPDATE booking_schema.appointments a SET status='COMPLETED'
        FROM clinic_schema.appointment_slots s
        WHERE a.slot_id=s.id AND a.id::text LIKE '98000000-%'
          AND a.status='CONFIRMED' AND s.ends_at<clock_timestamp()
        RETURNING a.hold_id
      )
      UPDATE booking_schema.booking_holds h SET state='COMPLETED'
      FROM history WHERE h.id=history.hold_id;

      WITH patients AS (
        SELECT DISTINCT ON (a.clinic_location_id,a.pet_id)
          a.id AS appointment_id,a.pet_id,a.owner_id,a.clinic_location_id AS location_id,l.clinic_id
        FROM booking_schema.appointments a JOIN clinic_schema.clinic_locations l ON l.id=a.clinic_location_id
        WHERE a.id::text LIKE '98000000-%' AND a.owner_id IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM clinic_schema.clinic_patient_associations p
            WHERE p.clinic_location_id=a.clinic_location_id AND p.pet_id=a.pet_id)
        ORDER BY a.clinic_location_id,a.pet_id,a.updated_at DESC,a.id
      ), consents AS (
        INSERT INTO clinic_schema.clinic_patient_consents
          (clinic_id,clinic_location_id,pet_id,subject_owner_id,purpose,consent_version,source,actor_type,granted_at,expires_at)
        SELECT clinic_id,location_id,pet_id,owner_id,'PATIENT_ADMIN_REGISTRY','v1','OWNER','OWNER',now(),now()+interval '365 days'
        FROM patients RETURNING id,clinic_location_id,pet_id
      ), associations AS (
        INSERT INTO clinic_schema.clinic_patient_associations
          (clinic_id,clinic_location_id,pet_id,status,source_type,source_appointment_id,current_consent_id,visibility_policy_version,
            visibility_expires_at,first_qualified_at,last_qualified_at)
        SELECT p.clinic_id,p.location_id,p.pet_id,'ACTIVE','APPOINTMENT',p.appointment_id,c.id,'registry-test-v1',
          now()+interval '365 days',now(),now()
        FROM patients p JOIN consents c ON c.clinic_location_id=p.location_id AND c.pet_id=p.pet_id
        RETURNING *
      )
      INSERT INTO clinic_schema.clinic_patient_association_revisions
        (association_id,association_version,clinic_id,clinic_location_id,pet_id,status,source_type,source_appointment_id,
          current_consent_id,visibility_expires_at,last_qualified_at)
      SELECT id,version,clinic_id,clinic_location_id,pet_id,status,source_type,source_appointment_id,
        current_consent_id,visibility_expires_at,last_qualified_at FROM associations;

      WITH visits AS (
        INSERT INTO clinical_schema.visits
          (appointment_id,booking_hold_id,owner_id,pet_id,clinic_id,location_id,slot_id,completed_by,created_at,completed_at)
        SELECT a.id,a.hold_id,a.owner_id,a.pet_id,l.clinic_id,l.id,s.id,m.employee_id,s.starts_at,s.ends_at
        FROM booking_schema.appointments a
        JOIN clinic_schema.appointment_slots s ON s.id=a.slot_id
        JOIN clinic_schema.clinic_locations l ON l.id=a.clinic_location_id
        JOIN LATERAL (
          SELECT employee_id FROM clinic_schema.employee_location_memberships
          WHERE active AND role='CLINIC_VETERINARIAN' AND clinic_location_id=l.id
          ORDER BY employee_id LIMIT 1
        ) m ON true
        WHERE a.id::text LIKE '98000000-%' AND a.status='COMPLETED' AND s.ends_at<clock_timestamp()
        RETURNING *
      ), results AS (
        INSERT INTO clinical_schema.visit_results
          (visit_id,owner_id,pet_id,clinic_id,location_id,author_id,status,clinical_summary,idempotency_key,created_at,updated_at,published_at)
        SELECT id,owner_id,pet_id,clinic_id,location_id,completed_by,'PUBLISHED',
          'Результат: плановый осмотр завершён.' || chr(10) || 'Назначения: вести дневник наблюдений и записаться на контрольный приём.',
          gen_random_uuid(),completed_at,completed_at,completed_at
        FROM visits RETURNING *
      )
      INSERT INTO clinical_schema.diary_entries(owner_id,pet_id,visit_id,source_result_id,occurred_at)
      SELECT owner_id,pet_id,visit_id,id,published_at FROM results;

      INSERT INTO booking_schema.appointment_events(appointment_id,hold_id,event_type,actor_type,actor_id,payload_json)
      SELECT v.appointment_id,v.booking_hold_id,'DEMO_COMPLETED','SYSTEM','LOCAL_RICH_DEMO',
        jsonb_build_object('fixture','VETORA_LOCAL_PREVIEW')
      FROM clinical_schema.visits v
      WHERE NOT EXISTS (SELECT 1 FROM booking_schema.appointment_events e
        WHERE e.appointment_id=v.appointment_id AND e.event_type='DEMO_COMPLETED');
    `);

    const history = await target.query('SELECT count(*)::int AS count FROM clinical_schema.visit_results');
    assert.ok(history.rows[0].count > 0, 'Expected seeded visit history and results');
    console.log('Published fixture results', history.rows[0].count);
    await target.query('COMMIT');
  } catch (error) {
    await target.query('ROLLBACK');
    throw error;
  } finally {
    await source.end();
    await target.end();
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
