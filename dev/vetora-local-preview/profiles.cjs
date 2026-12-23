const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');
const { uuid, SOURCE } = require('../local/rich-demo-namespace.cjs');
const previewClinics = require('./clinic-fixtures.cjs');
const { supplemental, syntheticDetails, listings, portrait } = require('./catalog-preview.cjs');

const clinicId = uuid('90', 1);
const locationId = uuid('91', 1);
const winterSource = 'VETORA_WINTER_26';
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
  IMAGING: 'diagnostic',
  DENTIST: 'dental',
  PREVENTIVE: 'vaccination',
};

const winterFocuses = {
  therapy: [
    'ведёт первичные приёмы кошек с изменениями аппетита и поведения',
    'разбирает повторяющиеся нарушения пищеварения у собак',
    'наблюдает возрастных собак с хроническими заболеваниями',
    'составляет планы обследования для кошек при снижении веса',
    'наблюдает восстановление питомцев после острых заболеваний',
    'ведёт повторные приёмы с оценкой динамики анализов',
    'помогает разобраться в причинах утомляемости у активных собак',
    'проводит первичный осмотр щенков после переезда в новый дом',
    'контролирует состояние пожилых кошек при хронических заболеваниях почек',
    'проводит плановые осмотры взрослых животных с изменением массы тела',
  ],
  surgery: [
    'консультирует по хирургии мягких тканей и подготовке к плановым вмешательствам',
    'оценивает новообразования кожи и обсуждает объём обследования перед операцией',
    'ведёт контрольные осмотры и следит за заживлением послеоперационных ран',
    'разбирает показания к плановому удалению доброкачественных образований',
    'консультирует владельцев по восстановлению подвижности после операций',
    'оценивает хирургические риски у возрастных собак и кошек',
    'проводит плановые осмотры перед стерилизацией',
    'принимает животных с хромотой для оценки показаний к хирургическому лечению',
    'проводит повторный осмотр после удаления швов и оценивает восстановление',
    'консультирует по срокам планового вмешательства при обнаружении грыжи',
  ],
  dermatology: [
    'уточняет причины стойкого зуда у собак и кошек',
    'ведёт пациентов с повторяющимися воспалениями ушей',
    'составляет план обследования при выпадении шерсти у кошек',
    'оценивает сезонные кожные реакции и отслеживает динамику симптомов',
    'консультирует по обследованию при подозрении на пищевую аллергию',
    'наблюдает животных с хроническим воспалением кожи между пальцами',
    'разбирает причины перхоти и изменения качества шерсти',
    'проводит повторные осмотры после лечения кожных инфекций',
    'оценивает повторяющиеся высыпания у короткошёрстных собак',
    'наблюдает животных с чувствительной кожей при смене рациона',
  ],
  cardiology: [
    'оценивает сердечные шумы на плановых консультациях',
    'наблюдает кошек с ранее выявленными изменениями миокарда',
    'подбирает план контрольных обследований при хронических заболеваниях сердца',
    'консультирует по кардиологической подготовке перед анестезией',
    'разбирает причины снижения переносимости прогулок у собак',
    'проводит контрольные осмотры собак с заболеваниями клапанов',
    'оценивает показатели сердца у возрастных животных на повторных приёмах',
    'сопоставляет результаты обследований с изменениями дыхания и активности',
    'оценивает результаты ЭКГ на консультациях по нарушениям ритма',
    'планирует контрольные осмотры при изменении схемы кардиологического лечения',
  ],
  diagnostic: [
    'проводит УЗИ органов брюшной полости кошек',
    'оценивает изменения печени и желчного пузыря на УЗИ',
    'выполняет контрольные УЗИ после ранее выявленных изменений',
    'исследует мочевыделительную систему при плановом обследовании',
    'проводит ультразвуковую диагностику желудочно-кишечного тракта',
    'сопоставляет результаты УЗИ с предыдущими исследованиями',
    'проводит УЗИ мягких тканей при плановом уточнении диагноза',
    'объясняет владельцам результаты ультразвукового исследования и следующие шаги',
    'уточняет результаты пальпации брюшной полости с помощью УЗИ',
    'проводит контрольные исследования мочевого пузыря после курса лечения',
  ],
  dental: [
    'оценивает состояние зубов и дёсен у кошек',
    'консультирует по подготовке к профессиональной чистке зубов у собак',
    'проводит плановые осмотры при признаках воспаления дёсен',
    'проверяет порядок смены молочных зубов у щенков',
    'наблюдает за восстановлением после стоматологических процедур',
    'консультирует по выбору средств для домашнего ухода за зубами',
    'составляет план обследования при повреждении зубов',
    'ведёт повторные осмотры животных с болезнями тканей вокруг зуба',
  ],
  vaccination: [
    'составляет индивидуальные графики прививок щенков',
    'проверяет историю вакцинации взрослых животных перед ревакцинацией',
    'проводит профилактические осмотры котят перед первыми прививками',
    'консультирует владельцев животных с неполной историей вакцинации',
    'планирует вакцинацию домашних кошек с учётом возраста и состояния здоровья',
    'проводит предвакцинальные осмотры домашних собак',
    'подбирает график плановой вакцинации для животных, взятых из приюта',
    'проверяет готовность к вакцинации после перенесённого заболевания',
  ],
};

const winterWomen = new Set([
  ...existingWomen, 'Алина', 'Алиса', 'Анастасия', 'Валерия', 'Вера', 'Виктория', 'Дарья',
  'Екатерина', 'Елизавета', 'Ирина', 'Карина', 'Кира', 'Ксения', 'Марина', 'Надежда', 'Наталья',
  'Нина', 'Оксана', 'Ольга', 'Полина', 'Светлана', 'София', 'Татьяна', 'Юлия',
]);

function winterDoctorProfile(row, index, focusIndex) {
  const area = specialtyAreas[row.specialty_code] || 'therapy';
  const focuses = winterFocuses[area];
  const experience = 5 + index % 16;
  const names = row.full_name.split(/\s+/);
  const woman = names.some(name => winterWomen.has(name) || /(?:овна|евна|инична)$/.test(name));
  return {
    specialtyCode: row.specialty_code,
    photo: index,
    experience,
    illustration: portrait(Math.floor(index / 2), woman),
    description: `${row.full_name} ${focuses[focusIndex % focuses.length]}. Стаж работы — ${experience} лет.`,
  };
}

async function doctorProfiles(client) {
  const generated = new Map(supplemental.flatMap(branch => branch.doctors.map(doctor => [doctor.doctorId, doctor])));
  const ids = [...generated.keys()];
  const doctors = await client.query(`
    WITH winter_doctors AS (
      SELECT shift.doctor_id, shift.clinic_location_id
      FROM clinic_schema.doctor_shifts shift
      JOIN clinic_schema.clinic_staff staff
        ON staff.id = shift.staff_id AND staff.clinic_location_id = shift.clinic_location_id
      WHERE staff.source = $3 AND staff.active
      UNION
      SELECT slot.doctor_id, slot.clinic_location_id
      FROM clinic_schema.appointment_slots slot
      JOIN clinic_schema.clinic_staff staff
        ON staff.id = slot.staff_id AND staff.clinic_location_id = slot.clinic_location_id
      WHERE slot.source = $3 AND staff.source = $3 AND staff.active
    )
    SELECT doctor.id, location.id AS location_id, doctor.full_name,
           specialty.name AS specialty, specialty.code AS specialty_code,
           winter.doctor_id IS NOT NULL AS winter
    FROM catalog_schema.doctors doctor
    JOIN catalog_schema.specialties specialty ON specialty.id = doctor.specialty_id
    JOIN clinic_schema.clinic_locations location ON location.id = doctor.clinic_location_id
    JOIN clinic_schema.clinics clinic ON clinic.id = location.clinic_id
    LEFT JOIN winter_doctors winter ON winter.doctor_id = doctor.id AND winter.clinic_location_id = location.id
    WHERE ((clinic.id::text LIKE $1 AND location.id::text LIKE '91000000-%' AND doctor.id::text LIKE '92500000-%')
       OR doctor.id = ANY($2::uuid[]) OR winter.doctor_id IS NOT NULL)
      AND doctor.active AND location.status = 'ACTIVE' AND clinic.status = 'ACTIVE'
    ORDER BY location.id, doctor.id
  `, [scopePattern, ids, winterSource]);
  const slots = await client.query(`
    SELECT slot.id, slot.doctor_id, location.id AS location_id,
           service.id AS service_id, service.code AS service_code, service.active AS service_active, slot.source = $4 AS winter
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
      OR (slot.source = $4 AND EXISTS (
        SELECT 1 FROM clinic_schema.clinic_staff staff
        WHERE staff.id = slot.staff_id AND staff.clinic_location_id = location.id
          AND staff.source = $4 AND staff.active
      ))
    ORDER BY slot.id
  `, [scopePattern, SOURCE, ids, winterSource]);

  const branches = new Map();
  const byId = new Map();
  const focusCounts = new Map();
  let winterIndex = 0;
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
    if (row.winter) {
      const focusIndex = focusCounts.get(row.specialty_code) ?? 0;
      Object.assign(profile, winterDoctorProfile(row, winterIndex++, focusIndex));
      focusCounts.set(row.specialty_code, focusIndex + 1);
    }
    branches.get(row.location_id).doctors.push(profile);
    byId.set(row.id, profile);
  });

  for (const slot of slots.rows) {
    const profile = byId.get(slot.doctor_id);
    if (!profile) continue;
    const branch = branches.get(slot.location_id);
    branch.slotDoctors[slot.id] = slot.doctor_id;
    if (!slot.service_active && !slot.winter) continue;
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
  const winterStaff = await client.query(`
    WITH winter_locations AS (
      SELECT location.id, location.clinic_id, dense_rank() OVER (ORDER BY location.id) AS branch_index
      FROM clinic_schema.clinic_locations location
      JOIN clinic_schema.clinics clinic ON clinic.id = location.clinic_id AND clinic.status = 'ACTIVE'
      WHERE location.status = 'ACTIVE' AND EXISTS (
        SELECT 1 FROM clinic_schema.clinic_staff staff
        WHERE staff.clinic_location_id = location.id AND staff.source = $1 AND staff.active
      )
    ), members AS (
      SELECT DISTINCT membership.employee_id, location.id AS location_id, location.clinic_id,
             location.branch_index, membership.role
      FROM winter_locations location
      JOIN clinic_schema.employee_location_memberships membership
        ON membership.clinic_location_id = location.id
      LEFT JOIN clinic_schema.clinic_staff staff
        ON staff.clinic_location_id = location.id AND staff.employee_id = membership.employee_id
      WHERE membership.active AND membership.revoked_at IS NULL
        AND (membership.role <> 'CLINIC_VETERINARIAN' OR (staff.source = $1 AND staff.active))
        AND membership.role IN ('CLINIC_ADMIN', 'CLINIC_RECEPTIONIST', 'CLINIC_VETERINARIAN')
    ), ranked AS (
      SELECT *, row_number() OVER (PARTITION BY location_id, role ORDER BY employee_id) AS role_index
      FROM members
    )
    SELECT * FROM ranked
    WHERE role_index <= CASE WHEN role = 'CLINIC_VETERINARIAN' THEN 5 ELSE 1 END
    ORDER BY branch_index, role, role_index
  `, [winterSource]);

  const membershipKey = (role, location, employee) => JSON.stringify([role, location, employee]);
  const existing = new Set(employees.flatMap(profile => profile.tokenRoles.flatMap(role =>
    profile.locationIds.map(location => membershipKey(role, location, profile.employeeId)))));
  const suffixes = { CLINIC_ADMIN: 'admin', CLINIC_RECEPTIONIST: 'reception' };
  for (const row of winterStaff.rows) {
    const membership = membershipKey(row.role, row.location_id, row.employee_id);
    if (existing.has(membership)) continue;
    existing.add(membership);
    const suffix = suffixes[row.role] ?? `vet-${row.role_index}`;
    employees.push({
      key: `winter-${row.branch_index}-${suffix}`,
      employeeId: row.employee_id,
      tokenRoles: [row.role],
      clinicIds: [row.clinic_id],
      locationIds: [row.location_id],
      expectedAccess: true,
    });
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
