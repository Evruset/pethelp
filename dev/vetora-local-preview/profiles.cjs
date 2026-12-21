const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');
const { uuid, SOURCE } = require('../local/rich-demo-namespace.cjs');
const previewClinics = require('./clinic-fixtures.cjs');
const { supplemental, syntheticDetails, listings, portrait } = require('./catalog-preview.cjs');

const clinicId = uuid('90', 1);
const locationId = uuid('91', 1);
const scopePattern = '90000000-0000-4000-8000-%';
const existingWomen = new Set(['Анна', 'Мария', 'Софья', 'Елена']);
const serviceAreas = {
  GENERAL_VISIT: 'therapy',
  REPEAT_VISIT: 'therapy',
  VACCINATION: 'vaccination',
  DERMATOLOGY: 'dermatology',
  CARDIOLOGY: 'cardiology',
  SURGERY: 'surgery',
  DIAGNOSTICS: 'diagnostic',
  ULTRASOUND: 'diagnostic',
  DENTISTRY: 'dental',
};
const specialtyAreas = {
  THERAPIST: 'therapy',
  SURGEON: 'surgery',
  DERMATOLOGIST: 'dermatology',
  CARDIOLOGIST: 'cardiology',
  GASTROENTEROLOGIST: 'therapy',
};

async function doctorProfiles(client) {
  const generated = new Map(supplemental.flatMap(branch => branch.doctors.map(doctor => [doctor.doctorId, doctor])));
  const ids = [...generated.keys()];
  const doctors = await client.query(`
    SELECT doctor.id, location.id AS location_id, doctor.full_name,
           specialty.name AS specialty, specialty.code AS specialty_code
    FROM catalog_schema.doctors doctor
    JOIN catalog_schema.specialties specialty ON specialty.id = doctor.specialty_id
    JOIN clinic_schema.clinic_locations location ON location.id = doctor.clinic_location_id
    JOIN clinic_schema.clinics clinic ON clinic.id = location.clinic_id
    WHERE ((clinic.id::text LIKE $1 AND location.id::text LIKE '91000000-%' AND doctor.id::text LIKE '92500000-%')
       OR doctor.id = ANY($2::uuid[]))
      AND doctor.active AND location.status = 'ACTIVE' AND clinic.status = 'ACTIVE'
    ORDER BY location.id, doctor.id
  `, [scopePattern, ids]);
  const slots = await client.query(`
    SELECT slot.id, slot.doctor_id, location.id AS location_id,
           service.id AS service_id, service.code AS service_code, service.active AS service_active
    FROM clinic_schema.appointment_slots slot
    JOIN catalog_schema.doctors doctor ON doctor.id = slot.doctor_id
    JOIN clinic_schema.clinic_locations location
      ON location.id = slot.clinic_location_id AND location.id = doctor.clinic_location_id
    JOIN clinic_schema.clinics clinic ON clinic.id = location.clinic_id
    JOIN clinic_schema.clinic_services service
      ON service.id = slot.service_id AND service.clinic_location_id = location.id
    WHERE (clinic.id::text LIKE $1 AND slot.id::text LIKE '96000000-%'
      AND slot.source = $2 AND service.id::text LIKE '92000000-%')
      OR (doctor.id = ANY($3::uuid[]) AND slot.source = 'LOCAL_VETORA_PHYSICIANS')
    ORDER BY slot.id
  `, [scopePattern, SOURCE, ids]);

  const branches = new Map();
  const byId = new Map();
  doctors.rows.forEach((row, index) => {
    if (!branches.has(row.location_id)) {
      branches.set(row.location_id, { locationId: row.location_id, doctors: [], slotDoctors: {}, serviceAreas: {} });
    }
    const profile = {
      doctorId: row.id,
      name: row.full_name,
      specialty: row.specialty,
      areas: [specialtyAreas[row.specialty_code] || 'therapy'],
      serviceIds: [],
      photo: index,
      experience: 5 + index,
      fictional: true,
      illustration: portrait(Math.floor(index / 2), existingWomen.has(row.full_name.split(' ')[0])),
      description: 'Вымышленный профиль для проверки выбора врача и записи в клинику.',
      ...generated.get(row.id),
    };
    branches.get(row.location_id).doctors.push(profile);
    byId.set(row.id, profile);
  });

  for (const slot of slots.rows) {
    const profile = byId.get(slot.doctor_id);
    if (!profile) continue;
    const branch = branches.get(slot.location_id);
    branch.slotDoctors[slot.id] = slot.doctor_id;
    if (!slot.service_active) continue;
    if (!profile.serviceIds.includes(slot.service_id)) profile.serviceIds.push(slot.service_id);
    const area = serviceAreas[slot.service_code];
    if (area) branch.serviceAreas[slot.service_id] = area;
    if (area && !profile.areas.includes(area)) profile.areas.push(area);
  }
  return [...branches.values()];
}

async function staffProfiles(client) {
  const roles = [
    { key: 'admin', employeeId: uuid('93', 3), role: 'CLINIC_ADMIN' },
    { key: 'reception', employeeId: uuid('93', 1), role: 'CLINIC_RECEPTIONIST' },
    { key: 'vet', employeeId: uuid('93', 5), role: 'CLINIC_VETERINARIAN' },
  ];
  const active = await client.query(`
    SELECT membership.employee_id, membership.role
    FROM clinic_schema.employee_location_memberships membership
    JOIN clinic_schema.clinic_locations location
      ON location.id = membership.clinic_location_id AND location.status = 'ACTIVE'
    JOIN clinic_schema.clinics clinic ON clinic.id = location.clinic_id AND clinic.status = 'ACTIVE'
    WHERE clinic.id = $1::uuid AND location.id = $2::uuid
      AND membership.employee_id = ANY($3::uuid[])
      AND membership.active AND membership.revoked_at IS NULL
  `, [clinicId, locationId, roles.map(({ employeeId }) => employeeId)]);
  const byEmployee = new Map(active.rows.map(row => [row.employee_id, row.role]));
  const employees = roles.map(({ key, employeeId, role }) => {
    assert.equal(byEmployee.get(employeeId), role, 'Required preview staff role is unavailable');
    return { key, employeeId, tokenRoles: [role], clinicIds: [clinicId], locationIds: [locationId], expectedAccess: true };
  });
  const branchLocation = uuid('91', 2);
  const branch = await client.query(`SELECT m.employee_id FROM clinic_schema.employee_location_memberships m
    JOIN clinic_schema.clinic_locations l ON l.id=m.clinic_location_id
    WHERE l.clinic_id=$1 AND l.id=$2 AND l.status='ACTIVE' AND m.employee_id::text LIKE '93000000-%'
      AND m.role='CLINIC_ADMIN' AND m.active AND m.revoked_at IS NULL ORDER BY m.employee_id LIMIT 1`, [clinicId, branchLocation]);
  if (branch.rows.length) employees.push({ key: 'branch-admin', employeeId: branch.rows[0].employee_id,
    tokenRoles: ['CLINIC_ADMIN'], clinicIds: [clinicId], locationIds: [branchLocation], expectedAccess: true });
  const additional = await client.query(`
    SELECT m.employee_id, m.clinic_location_id, l.clinic_id
    FROM clinic_schema.employee_location_memberships m
    JOIN clinic_schema.clinic_locations l ON l.id = m.clinic_location_id AND l.status = 'ACTIVE'
    JOIN clinic_schema.clinics c ON c.id = l.clinic_id AND c.status = 'ACTIVE'
    WHERE m.employee_id = ANY($1::uuid[]) AND m.active AND m.revoked_at IS NULL AND m.role = 'CLINIC_ADMIN'
  `, [previewClinics.map(fixture => fixture.employeeId)]);
  for (const fixture of previewClinics) {
    const scopes = additional.rows.filter(row => row.employee_id === fixture.employeeId);
    if (scopes.length !== 1 || scopes[0].clinic_id !== fixture.clinicId || scopes[0].clinic_location_id !== fixture.locationId) continue;
    employees.push({ key: fixture.key, employeeId: fixture.employeeId, tokenRoles: ['CLINIC_ADMIN'],
      clinicIds: [fixture.clinicId], locationIds: [fixture.locationId], expectedAccess: true });
  }
  return { employees };
}

async function main() {
  const mode = process.argv[2];
  assert.ok(['doctors', 'staff', 'catalog'].includes(mode), 'Specify doctors, staff or catalog');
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
    await client.query('BEGIN READ ONLY');
    const identity = await client.query('SELECT current_database() AS database, current_user AS username');
    assert.deepEqual(identity.rows, [{ database: 'vetora_preview_live', username: 'vethelp' }]);
    let profiles;
    if (mode === 'staff') profiles = await staffProfiles(client);
    else {
      const branches = await doctorProfiles(client);
      profiles = mode === 'catalog' ? { branches, details: syntheticDetails, listings } : branches;
    }
    await client.query('COMMIT');
    process.stdout.write(JSON.stringify(profiles) + '\n');
  } finally {
    await client.end();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
