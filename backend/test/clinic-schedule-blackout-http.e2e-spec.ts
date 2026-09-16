import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { Role } from '../src/auth/auth.types';
import { BookingErrorFilter } from '../src/common/booking-error.filter';
import { config } from '../src/config';
import { DatabaseService } from '../src/database/database.service';
import { NestRoot } from '../src/nest-root-full';

jest.setTimeout(90_000);
const legacyOnly = process.env.MVP_SCOPE_PROFILE?.trim() === 'PILOT_V1' ? it.skip : it;

describe('Location blackout HTTP contract (real PostgreSQL)', () => {
  let app: INestApplication;
  let database: DatabaseService;
  let jwt: JwtService;

  beforeAll(async () => {
    if (!new URL(config.databaseUrl).pathname.startsWith('/vethelp_g21_')) {
      throw new Error('Blackout HTTP tests require a disposable vethelp_g21_* database');
    }
    app = await NestFactory.create(NestRoot, { logger: false });
    app.useGlobalFilters(new BookingErrorFilter());
    await app.init();
    database = app.get(DatabaseService);
    jwt = app.get(JwtService);
  });

  afterAll(async () => app?.close());

  async function fixture() {
    const clinicId = randomUUID(), locationId = randomUUID(), serviceId = randomUUID();
    const receptionist = randomUUID(), admin = randomUUID(), owner = randomUUID(), petId = randomUUID();
    await database.query('INSERT INTO identity_schema.users(id) VALUES($1),($2),($3)', [receptionist, admin, owner]);
    await database.query(`INSERT INTO clinic_schema.clinics(id, legal_name, public_name, timezone) VALUES($1, 'Blackout Clinic', 'Blackout Clinic', 'Europe/Moscow')`, [clinicId]);
    await database.query(`INSERT INTO clinic_schema.clinic_locations(id, clinic_id, address) VALUES($1, $2, 'Clinic address')`, [locationId, clinicId]);
    await database.query(`INSERT INTO clinic_schema.employee_location_memberships(employee_id, clinic_location_id, role)
      VALUES($1, $3, 'CLINIC_RECEPTIONIST'), ($2, $3, 'CLINIC_ADMIN')`, [receptionist, admin, locationId]);
    await database.query(`INSERT INTO clinic_schema.clinic_services(id, clinic_location_id, code, display_name, duration_minutes) VALUES($1, $2, 'EXAM', 'Exam', 30)`, [serviceId, locationId]);
    await database.query(`INSERT INTO pet_schema.pets(id, owner_id, name, species) VALUES($1, $2, 'Test pet', 'CAT')`, [petId, owner]);

    const { starts_at: startsAt } = (await database.query<{ starts_at: Date }>(
      `SELECT (date_trunc('day', clock_timestamp() AT TIME ZONE 'Europe/Moscow') + interval '2 days 12 hours')
        AT TIME ZONE 'Europe/Moscow' AS starts_at`,
    )).rows[0];
    const time = (minutes: number) => new Date(startsAt.getTime() + minutes * 60_000).toISOString();
    const slot = (start: number, end: number) => ({ serviceId, startsAt: time(start), endsAt: time(end), capacity: 1 });
    const blackout = { periodType: 'BLACKOUT', startsAt: time(0), endsAt: time(60) };
    const sign = (claims: object) => jwt.signAsync(claims, { secret: config.jwtSecret, issuer: config.jwtIssuer, audience: config.jwtAudience });
    const clinicToken = await sign({ sub: receptionist, roles: [Role.CLINIC_RECEPTIONIST], clinicIds: [clinicId], locationIds: [locationId] });
    const adminToken = await sign({ sub: admin, roles: [Role.CLINIC_ADMIN], clinicIds: [clinicId], locationIds: [locationId] });
    const ownerToken = await sign({ sub: owner, roles: [Role.OWNER] });
    const server = () => request(app.getHttpServer());

    return {
      clinicId, locationId, serviceId, slot, blackout, receptionist, sign,
      command(path: string, key = randomUUID()) {
        return server().post(`/v1/clinic/${clinicId}/locations/${locationId}/schedule/${path}`)
          .set('Authorization', `Bearer ${clinicToken}`).set('Idempotency-Key', key);
      },
      adminCommand(path: string, key = randomUUID()) {
        return server().post(`/v1/clinic/${clinicId}/locations/${locationId}/schedule/${path}`)
          .set('Authorization', `Bearer ${adminToken}`).set('Idempotency-Key', key);
      },
      preview(body: object) {
        return server().post(`/v1/clinic/${clinicId}/locations/${locationId}/staff-scheduling/preview`)
          .set('Authorization', `Bearer ${adminToken}`).send(body);
      },
      setPhysicianHours(staffId: string, expectedVersion: number, days: object[] | undefined, adjustments?: object) {
        return server().post(`/v1/clinic/${clinicId}/locations/${locationId}/staff-scheduling`)
          .set('Authorization', `Bearer ${adminToken}`).set('Idempotency-Key', randomUUID())
          .send({ action: 'SET_HOURS', staffId, expectedVersion, days, adjustments });
      },
      hours(opensAt: string, closesAt: string) {
        const openDay = startsAt.getUTCDay();
        return Array.from({ length: 7 }, (_, weekday) => weekday === openDay
          ? { weekday, active: true, opensAt, closesAt }
          : { weekday, active: false, opensAt: null, closesAt: null });
      },
      async addAssignments() {
        const staff = [randomUUID(), randomUUID()];
        const resources = [randomUUID(), randomUUID()];
        await database.query(`INSERT INTO clinic_schema.clinic_staff(id, clinic_location_id, code, display_name)
          VALUES($1, $3, 'VET1', 'Vet One'), ($2, $3, 'VET2', 'Vet Two')`, [...staff, locationId]);
        await database.query(`INSERT INTO clinic_schema.clinic_resources(id, clinic_location_id, code, display_name)
          VALUES($1, $3, 'ROOM1', 'Room One'), ($2, $3, 'ROOM2', 'Room Two')`, [...resources, locationId]);
        return { staff, resources };
      },
      ownerAvailability() {
        return server().get(`/v1/owner/clinic-catalog/${clinicId}/locations/${locationId}/services/${serviceId}/availability`)
          .set('Authorization', `Bearer ${ownerToken}`);
      },
      publicSlots(path: string) {
        return server().get(`/v1/clinic-locations/${locationId}/${path}`);
      },
      publicClinic() {
        return server().get(`/v1/clinics/${clinicId}`);
      },
      book(slotId: string, expectedSlotVersion: number) {
        return server().post('/v1/booking-holds').set('Authorization', `Bearer ${ownerToken}`)
          .set('Idempotency-Key', randomUUID()).send({ petId, clinicId, locationId, serviceId, slotId, expectedSlotVersion });
      },
      proposeAlternative(holdId: string, newSlotId: string) {
        return server().post(`/v1/clinic/booking-holds/${holdId}/alternative-slot`)
          .set('Authorization', `Bearer ${clinicToken}`).set('Idempotency-Key', randomUUID())
          .set('If-Match', '1').send({ newSlotId });
      },
      async insertHistoricalOpenSlot() {
        const historical = slot(15, 45);
        const result = await database.query<{ id: string }>(`
          INSERT INTO clinic_schema.appointment_slots(clinic_location_id, service_id, starts_at, ends_at, capacity,
            state, status, integration_mode, last_freshness_sync)
          VALUES ($1, $2, $3, $4, 1, 'OPEN', 'AVAILABLE', 'LEVEL_C', clock_timestamp()) RETURNING id
        `, [locationId, serviceId, historical.startsAt, historical.endsAt]);
        return result.rows[0].id;
      },
      async insertPendingHold(slotId: string) {
        return database.withTransaction(async (client) => {
          await client.query(`UPDATE clinic_schema.appointment_slots SET held_count = 1, status = 'LOCKED_BY_HOLD' WHERE id = $1`, [slotId]);
          const result = await client.query<{ id: string }>(`
            INSERT INTO booking_schema.booking_holds(slot_id, owner_id, pet_id, state, expires_at, confirmation_sla_expires_at)
            VALUES ($1, $2, $3, 'MANUAL_CONFIRM_PENDING', clock_timestamp() + interval '16 minutes',
              clock_timestamp() + interval '15 minutes') RETURNING id
          `, [slotId, owner, petId]);
          return result.rows[0].id;
        });
      },
      async storedSlots() {
        return (await database.query<{ id: string; state: string; held_count: number; booked_count: number }>(`
          SELECT id, state, held_count, booked_count FROM clinic_schema.appointment_slots
          WHERE clinic_location_id = $1 ORDER BY starts_at, id
        `, [locationId])).rows;
      },
    };
  }

  it('closes existing free slots and rejects overlapping manual creation and a mixed import atomically', async () => {
    const f = await fixture();
    const before = await f.command('manual-slots').send(f.slot(-30, 15)).expect(201);
    const created = await f.command('periods').send(f.blackout).expect(201);
    const denied = await f.command('manual-slots').send(f.slot(5, 35)).expect(422);
    expect(denied.body).toMatchObject({ code: 'SLOT_UNAVAILABLE' });

    const importKey = randomUUID();
    const failed = await f.command('import', importKey).send({ slots: [f.slot(60, 90), f.slot(45, 75)] }).expect(422);
    expect(failed.body).toMatchObject({ code: 'SLOT_UNAVAILABLE' });
    expect(await f.storedSlots()).toEqual([{ id: before.body.id, state: 'CLOSED', held_count: 0, booked_count: 0 }]);
    expect((await database.query(`SELECT 1 FROM booking_schema.idempotency_records WHERE idempotency_key = $1`, [importKey])).rowCount).toBe(0);
    expect((await f.ownerAvailability().expect(200)).body.slots).toEqual([]);

    await f.command('manual-slots').send(f.slot(-60, 0)).expect(201);
    const adjacent = await f.command('import', importKey).send({ slots: [f.slot(60, 90)] }).expect(201);
    expect(adjacent.body.imported).toBe(1);
    const otherLocation = await fixture();
    await otherLocation.command('manual-slots').send({ ...f.slot(5, 35), serviceId: otherLocation.serviceId }).expect(201);

    await f.command(`periods/${created.body.id}/cancel`).set('If-Match', String(created.body.version)).expect(200);
    const after = await f.command('manual-slots').send(f.slot(5, 35)).expect(201);
    expect((await f.storedSlots()).find((slot) => slot.id === before.body.id)?.state).toBe('CLOSED');
    const available = (await f.ownerAvailability().expect(200)).body.slots;
    expect(available).toHaveLength(3);
    expect(available).toContainEqual(expect.objectContaining({ slotId: after.body.id }));
    await f.book(after.body.id, after.body.version).expect(201);
  });

  it('filters a previously published open slot during blackout and rejects a direct hold', async () => {
    const f = await fixture();
    await f.command('periods').send(f.blackout).expect(201);
    const slotId = await f.insertHistoricalOpenSlot();

    expect((await f.ownerAvailability().expect(200)).body.slots).toEqual([]);
    for (const route of ['availability', 'booking-options']) {
      expect((await f.publicSlots(route).expect(200)).body.slots).toEqual([]);
    }
    expect((await f.publicSlots('slots').expect(200)).body).toEqual([]);
    const clinic = (await f.publicClinic().expect(200)).body;
    expect(clinic.nextAvailableAt).toBeNull();
    expect(clinic.locations).toHaveLength(1);
    expect(clinic.locations[0]).toMatchObject({ availability: { hasOpenSlots: false } });
    const response = await f.book(slotId, 1).expect(422);
    expect(response.body).toMatchObject({ code: 'SLOT_UNAVAILABLE' });
    expect(await f.storedSlots()).toEqual([{ id: slotId, state: 'OPEN', held_count: 0, booked_count: 0 }]);
  });

  legacyOnly('rejects a new alternative reservation on a historical open slot within blackout', async () => {
    const f = await fixture();
    const source = await f.command('manual-slots').send(f.slot(-45, -15)).expect(201);
    const holdId = await f.insertPendingHold(source.body.id);
    await f.command('periods').send(f.blackout).expect(201);
    const targetId = await f.insertHistoricalOpenSlot();

    const proposed = await f.proposeAlternative(holdId, targetId).expect(409);
    expect(proposed.body).toMatchObject({ code: 'SLOT_ALREADY_TAKEN' });
    expect(await f.storedSlots()).toEqual([
      { id: source.body.id, state: 'OPEN', held_count: 1, booked_count: 0 },
      { id: targetId, state: 'OPEN', held_count: 0, booked_count: 0 },
    ]);
  });

  it.each(['manual-slots', 'import'] as const)('serializes blackout creation against %s', async (path) => {
    const f = await fixture();
    const slot = f.slot(5, 35);
    const [period, publication] = await Promise.all([
      f.command('periods').send(f.blackout),
      f.command(path).send(path === 'import' ? { slots: [slot] } : slot),
    ]);
    expect([201, 409]).toContain(period.status);
    expect([201, 409, 422]).toContain(publication.status);
    if (period.status === 409) {
      expect(period.body).toMatchObject({ code: 'SLOT_LOCKED_RETRY' });
      expect(publication.status).toBe(201);
      await f.command('periods').send(f.blackout).expect(201);
    }
    if (publication.status === 409) expect(publication.body).toMatchObject({ code: 'SLOT_LOCKED_RETRY' });
    expect((await f.storedSlots()).map(({ state }) => state)).toEqual(publication.status === 201 ? ['CLOSED'] : []);
    expect((await f.ownerAvailability().expect(200)).body.slots).toEqual([]);
  });

  it('retries a blackout contending for a slot and rejects it when an active reservation commits', async () => {
    const f = await fixture();
    const slot = await f.command('manual-slots').send(f.slot(5, 35)).expect(201);
    const client = await database.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT id FROM clinic_schema.appointment_slots WHERE id = $1 FOR UPDATE', [slot.body.id]);
      const busy = await f.command('periods').send(f.blackout).expect(409);
      expect(busy.body).toMatchObject({ code: 'SLOT_LOCKED_RETRY' });
      expect(busy.headers['retry-after']).toBe('1');
    } finally {
      try { await client.query('ROLLBACK'); } finally { client.release(); }
    }

    await f.book(slot.body.id, slot.body.version).expect(201);
    const occupied = await f.storedSlots();
    expect(occupied).toHaveLength(1);
    expect(occupied[0]).toMatchObject({ id: slot.body.id, state: 'OPEN' });
    expect(occupied[0].held_count + occupied[0].booked_count).toBe(1);
    const blocked = await f.command('periods').send(f.blackout).expect(409);
    expect(blocked.body).toMatchObject({ code: 'SCHEDULE_PERIOD_HAS_ACTIVE_BOOKINGS' });
    expect(await f.storedSlots()).toEqual(occupied);
  });

  it('binds working hours to the authorized location and normalized week for new and old keys', async () => {
    const f = await fixture();
    const other = randomUUID(), key = randomUUID();
    await database.query(`INSERT INTO clinic_schema.clinic_locations(id,clinic_id,address) VALUES($1,$2,'Second')`, [other, f.clinicId]);
    await database.query(`INSERT INTO clinic_schema.employee_location_memberships(employee_id,clinic_location_id,role)
      VALUES($1,$2,'CLINIC_RECEPTIONIST')`, [f.receptionist, other]);
    const token = await f.sign({ sub: f.receptionist, roles: [Role.CLINIC_RECEPTIONIST], clinicIds: [f.clinicId], locationIds: [f.locationId, other] });
    const days = f.hours('10:00', '14:00');
    const first = await f.command('working-hours', key).send({ days }).expect(200);
    for (const historical of [false, true]) {
      if (historical) {
        const cleared = await database.query('UPDATE booking_schema.idempotency_records SET request_fingerprint=NULL WHERE idempotency_key=$1 AND request_fingerprint IS NOT NULL', [key]);
        expect(cleared.rowCount).toBe(1);
      }
      const repeated = await f.command('working-hours', key).send({ days: [...days].reverse() }).expect(200);
      expect(repeated.body).toEqual(first.body);
      const changed = await f.command('working-hours', key).send({ days: f.hours('09:00', '14:00') }).expect(409);
      expect(changed.body.code).toBe('IDEMPOTENCY_PAYLOAD_CONFLICT');
      const wrongLocation = await request(app.getHttpServer()).post(`/v1/clinic/${f.clinicId}/locations/${other}/schedule/working-hours`)
        .set('Authorization', `Bearer ${token}`).set('Idempotency-Key', key).send({ days }).expect(409);
      expect(wrongLocation.body.code).toBe('IDEMPOTENCY_PAYLOAD_CONFLICT');
    }
    expect((await database.query('SELECT weekday FROM clinic_schema.location_working_hours WHERE clinic_location_id=$1', [other])).rowCount).toBe(0);
    expect((await database.query("SELECT id FROM booking_schema.outbox_events WHERE aggregate_id=$1 AND event_type='clinic.schedule.working_hours.updated.v1'", [f.locationId])).rowCount).toBe(1);
    expect((await database.query("SELECT id FROM audit_schema.audit_log WHERE aggregate_id=$1 AND action='clinic.schedule.working_hours.updated'", [f.locationId])).rowCount).toBe(1);
    // A historical response has no location ID. Two matching events cannot prove its target.
    await database.query(`INSERT INTO booking_schema.outbox_events
      (event_type, correlation_id, aggregate_type, aggregate_id, payload_json, created_at)
      SELECT event_type, correlation_id, aggregate_type, $2::uuid,
        jsonb_set(payload_json, '{locationId}', to_jsonb($2::uuid)), created_at
      FROM booking_schema.outbox_events WHERE aggregate_id=$1 AND event_type='clinic.schedule.working_hours.updated.v1'`,
    [f.locationId, other]);
    await f.command('working-hours', key).send({ days }).expect(409);
    await database.query("DELETE FROM booking_schema.outbox_events WHERE aggregate_id=$1 AND event_type='clinic.schedule.working_hours.updated.v1'", [other]);
    await database.query("DELETE FROM booking_schema.outbox_events WHERE aggregate_id=$1 AND event_type='clinic.schedule.working_hours.updated.v1'", [f.locationId]);
    await f.command('working-hours', key).send({ days }).expect(409);
  });

  it('uses clinic-local hours, hides free windows outside them and preserves reservations on a rejected hours change', async () => {
    const f = await fixture();
    const outside = await f.command('manual-slots').send(f.slot(-60, -30)).expect(201);
    const protectedSlot = await f.command('manual-slots').send(f.slot(15, 45)).expect(201);
    await f.command('working-hours').send({ days: f.hours('12:00', '13:00') }).expect(200);

    expect((await f.ownerAvailability().expect(200)).body.slots).toEqual([
      expect.objectContaining({ slotId: protectedSlot.body.id }),
    ]);
    await f.book(outside.body.id, outside.body.version).expect(422);
    await f.command('manual-slots').send(f.slot(-5, 15)).expect(422);
    await f.command('import').send({ slots: [f.slot(45, 61)] }).expect(422);
    const adjacent = await f.command('manual-slots').send(f.slot(45, 60)).expect(201);

    await f.book(protectedSlot.body.id, protectedSlot.body.version).expect(201);
    const reserved = await f.storedSlots();
    const rejected = await f.command('working-hours').send({ days: f.hours('12:30', '12:45') }).expect(409);
    expect(rejected.body).toMatchObject({ code: 'SCHEDULE_PERIOD_HAS_ACTIVE_BOOKINGS' });
    expect(await f.storedSlots()).toEqual(reserved);
    expect((await f.ownerAvailability().expect(200)).body.slots).toEqual([
      expect.objectContaining({ slotId: adjacent.body.id }),
    ]);
  });

  it('intersects configured physician and location hours and restores free slots after an expansion', async () => {
    const f = await fixture();
    const { staff: [vet, colleague] } = await f.addAssignments();
    await f.command('working-hours').send({ days: f.hours('11:00', '13:00') }).expect(200);
    const key = randomUUID();
    const batch = { slots: [{ ...f.slot(0, 30), staffId: vet }] };
    const first = await f.command('import', key).send(batch).expect(201);
    expect((await f.command('import', key).send(batch).expect(201)).body).toEqual(first.body);
    await f.command('import').send({ slots: [{ ...f.slot(0, 30), staffId: colleague }] }).expect(201);
    await f.setPhysicianHours(vet, 1, f.hours('12:15', '14:00')).expect(204);
    expect((await f.ownerAvailability().expect(200)).body.slots).toHaveLength(1);
    await f.book(first.body.slots[0].id, first.body.slots[0].version).expect(422);
    await f.command('manual-slots').send({ ...f.slot(60, 90), staffId: vet }).expect(422);
    await f.command('manual-slots').send({ ...f.slot(-30, 0), staffId: vet }).expect(422);
    await f.setPhysicianHours(vet, 2, f.hours('12:00', '13:00')).expect(204);
    expect((await f.ownerAvailability().expect(200)).body.slots).toHaveLength(2);
    await f.book(first.body.slots[0].id, first.body.slots[0].version).expect(201);
    await f.setPhysicianHours(vet, 3, f.hours('12:00', '12:29')).expect(409);
    const events = await database.query(`
      SELECT aggregate_version FROM booking_schema.outbox_events
      WHERE aggregate_type = 'clinic_location' AND aggregate_id = $1 ORDER BY event_sequence
    `, [f.locationId]);
    expect(events.rows.map((row) => row.aggregate_version)).toEqual([1, 2, 3]);
  });

  it('previews actual windows, enforces date overrides and half-open breaks, and rejects losing an existing hold', async () => {
    const f = await fixture();
    const { staff: [staffId, other] } = await f.addAssignments();
    const date = f.slot(0, 30).startsAt.slice(0, 10);
    const publish = async (minute: number, staff = staffId) =>
      (await f.command('manual-slots').send({ ...f.slot(minute, minute + 30), staffId: staff }).expect(201)).body;
    const before = await publish(-30), blocked = await publish(0), after = await publish(30);
    await publish(60);
    await publish(0, other);
    await f.command('working-hours').send({ days: f.hours('11:30', '13:00') }).expect(200);
    const days = f.hours('15:00', '16:00');
    const special = { date, opensAt: '11:00', closesAt: '14:00', reason: 'Замена' };
    const adjustments = { breakTime: { start: '12:00', end: '12:30' }, exceptions: [special] };
    const preview = (expectedVersion: number, proposal: object) => f.preview({
      staffId, expectedVersion, date, draft: { days, adjustments: proposal },
    });
    const proposed = (await preview(1, adjustments).expect(200)).body;
    expect(proposed.slots).toEqual([before, blocked, after].map((row) => ({
      startsAt: row.startsAt, endsAt: row.endsAt, serviceId: f.serviceId, draft: row !== blocked, published: true,
    })));
    expect((await f.ownerAvailability().expect(200)).body.slots).toHaveLength(4);
    await f.setPhysicianHours(staffId, 1, days, adjustments).expect(204);
    await f.book(blocked.id, blocked.version).expect(422);
    expect((await f.ownerAvailability().expect(200)).body.slots).toHaveLength(3);
    const closed = { breakTime: null, exceptions: [{ ...special, opensAt: null, closesAt: null }] };
    expect((await preview(2, closed).expect(200)).body.slots).toMatchObject([
      { published: true, draft: false }, { published: true, draft: false },
    ]);
    await f.book(before.id, before.version).expect(201);
    expect((await preview(2, closed).expect(200)).body.slots).toHaveLength(1);
    await f.setPhysicianHours(staffId, 2, days, closed).expect(409);
    await f.setPhysicianHours(staffId, 2, days, { ...adjustments, breakTime: { start: '11:45', end: '12:00' } }).expect(409);
    await f.setPhysicianHours(staffId, 2, days, { breakTime: null, exceptions: [] }).expect(409);
    await f.setPhysicianHours(staffId, 2, days).expect(204);
    expect((await f.ownerAvailability().expect(200)).body.slots).toHaveLength(2);
  });

  it('keeps unconfigured weeks open on adjustment-only saves and covers both dates of an overnight window', async () => {
    const f = await fixture();
    const { staff: [staffId] } = await f.addAssignments();
    const publish = async (start: number) =>
      (await f.command('manual-slots').send({ ...f.slot(start, start + 30), staffId }).expect(201)).body;
    const ordinary = await publish(0);
    const occupied = await publish(60);
    const overnight = await publish(705);
    await f.book(occupied.id, occupied.version).expect(201);
    const date = ordinary.startsAt.slice(0, 10);
    const nextDay = f.slot(1440, 1470).startsAt.slice(0, 10);
    const pause = { breakTime: { start: '00:00', end: '00:30' }, exceptions: [] };
    const preview = (expectedVersion: number, adjustments: object) => f.preview({ staffId, expectedVersion, date, draft: { adjustments } });
    expect((await preview(1, pause).expect(200)).body.slots).toMatchObject([
      { startsAt: ordinary.startsAt, published: true, draft: true },
      { startsAt: overnight.startsAt, published: true, draft: false },
    ]);
    await f.setPhysicianHours(staffId, 1, undefined, pause).expect(204);
    expect((await database.query('SELECT 1 FROM clinic_schema.staff_working_hours WHERE staff_id=$1', [staffId])).rowCount).toBe(0);
    expect((await f.ownerAvailability().expect(200)).body.slots).toEqual([expect.objectContaining({ slotId: ordinary.id })]);
    const closed = { breakTime: null, exceptions: [{ date: nextDay, opensAt: null, closesAt: null, reason: 'Нет приёма' }] };
    expect((await preview(2, closed).expect(200)).body.slots).toHaveLength(1);
    await f.setPhysicianHours(staffId, 2, undefined, closed).expect(204);
    await f.book(overnight.id, overnight.version).expect(422);
    await f.setPhysicianHours(staffId, 3, undefined, { breakTime: null, exceptions: [] }).expect(204);
    expect((await f.ownerAvailability().expect(200)).body.slots).toHaveLength(2);
  });

  it('accepts an unrelated day edit when a historical hold was already outside hours', async () => {
    const f = await fixture();
    const days = f.hours('13:00', '15:00');
    await f.command('working-hours').send({ days }).expect(200);
    await f.insertPendingHold(await f.insertHistoricalOpenSlot());
    const historical = await f.storedSlots();
    Object.assign(days.find((day) => !day.active)!, { active: true, opensAt: '08:00', closesAt: '16:00' });
    await f.command('working-hours').send({ days }).expect(200);
    expect(await f.storedSlots()).toEqual(historical);
  });

  it('rejects an interval that goes back before opening during a repeated local hour', async () => {
    const f = await fixture();
    await database.query("UPDATE clinic_schema.clinics SET timezone = 'Europe/Berlin' WHERE id = $1", [f.clinicId]);
    const sunday = new Date(Date.UTC(new Date().getUTCFullYear() + 1, 9, 31));
    sunday.setUTCDate(31 - sunday.getUTCDay());
    const instant = (minutes: number) => new Date(sunday.getTime() + minutes * 60000).toISOString();
    const days = f.hours('02:30', '03:30').map(({ weekday }) => weekday === 0
      ? { weekday, active: true, opensAt: '02:30', closesAt: '03:30' }
      : { weekday, active: false, opensAt: null, closesAt: null });
    await f.command('working-hours').send({ days }).expect(200);
    const publish = (from: number, to: number) => f.command('manual-slots')
      .send({ ...f.slot(0, 30), startsAt: instant(from), endsAt: instant(to) });
    await publish(40, 120).expect(422);
    await publish(40, 55).expect(201);
    await publish(100, 120).expect(201);
    Object.assign(days[0], { opensAt: '01:30', closesAt: '02:30' });
    await f.command('working-hours').send({ days }).expect(200);
    // Both endpoints appear in hours, but the first 02:30–02:59 is outside.
    await publish(10, 75).expect(422);
  });

  it('serializes concurrent publication for the same linked physician across locations', async () => {
    const a = await fixture(), b = await fixture();
    const vetA = (await a.addAssignments()).staff[0], vetB = (await b.addAssignments()).staff[0];
    const employee = randomUUID();
    await database.query('INSERT INTO identity_schema.users(id) VALUES ($1)', [employee]);
    await database.query('UPDATE clinic_schema.clinic_staff SET employee_id = $1 WHERE id IN ($2, $3)', [employee, vetA, vetB]);
    const publish = (f: typeof a, staffId: string, start: number) => f.command('manual-slots')
      .send({ ...f.slot(start, start + 30), staffId });
    const responses = await Promise.all([publish(a, vetA, 0), publish(b, vetB, 0)]);
    expect(responses.filter((response) => response.status === 201)).toHaveLength(1);
    expect([409, 422]).toContain(responses.find((response) => response.status !== 201)?.status);
    const [other, otherVet] = responses[0].status === 201 ? [b, vetB] as const : [a, vetA] as const;
    await publish(other, otherVet, 10).expect(422);
    await publish(other, otherVet, 30).expect(201);
  });

  it('applies the assignment limits to historical doctor-only slots', async () => {
    const f = await fixture();
    const specialty = randomUUID(), doctor = randomUUID();
    await database.query("INSERT INTO catalog_schema.specialties(id, name, code) VALUES ($1, 'Checkup', $2)", [specialty, randomUUID()]);
    await database.query("INSERT INTO catalog_schema.doctors(id, clinic_location_id, full_name, specialty_id) VALUES ($1, $2, 'Vet', $3)", [doctor, f.locationId, specialty]);
    const first = await f.insertHistoricalOpenSlot();
    await database.query('UPDATE clinic_schema.appointment_slots SET doctor_id = $1 WHERE id = $2', [doctor, first]);
    await f.command(`slots/${first}/capacity`).set('If-Match', '1').send({ capacity: 2 }).expect(422);
    expect((await f.ownerAvailability().expect(200)).body.slots).toHaveLength(1);
    const second = await f.insertHistoricalOpenSlot();
    await database.query('UPDATE clinic_schema.appointment_slots SET doctor_id = $1 WHERE id = $2', [doctor, second]);
    expect((await f.ownerAvailability().expect(200)).body.slots).toEqual([]);
  });

  it('enforces one assignment per overlapping interval and blocks only the selected pair of assignments', async () => {
    const f = await fixture();
    const { staff: [vet, otherVet], resources: [room, otherRoom] } = await f.addAssignments();
    const candidate = f.slot(5, 35);
    const first = await f.command('manual-slots').send({ ...candidate, staffId: vet, resourceId: room }).expect(201);
    await f.command('manual-slots').send({ ...candidate, staffId: vet, resourceId: otherRoom }).expect(422);
    await f.command('import').send({ slots: [{ ...candidate, staffId: otherVet, resourceId: room }] }).expect(422);
    await f.command('manual-slots').send({ ...f.slot(90, 120), capacity: 2, staffId: vet }).expect(422);
    await f.command(`slots/${first.body.id}/capacity`).set('If-Match', String(first.body.version)).send({ capacity: 2 }).expect(422);
    const second = await f.command('manual-slots').send({ ...candidate, staffId: otherVet, resourceId: otherRoom }).expect(201);

    await f.command('periods').send({ ...f.blackout, staffId: vet, resourceId: room }).expect(201);
    await f.command('manual-slots').send({ ...candidate, staffId: vet, resourceId: room }).expect(422);
    const onlyVet = await f.command('manual-slots').send({ ...candidate, staffId: vet }).expect(201);
    await f.command('periods').send({ ...f.blackout, periodType: 'VACATION', staffId: vet, resourceId: otherRoom }).expect(201);
    expect((await f.storedSlots()).filter((slot) => slot.state === 'CLOSED').map((slot) => slot.id).sort())
      .toEqual([first.body.id, onlyVet.body.id].sort());
    expect((await f.ownerAvailability().expect(200)).body.slots).toEqual([expect.objectContaining({ slotId: second.body.id })]);
  });

  it('allows only an active clinic administrator to reopen a slot after cancellation', async () => {
    const f = await fixture();
    const candidate = f.slot(5, 35);
    const slot = await f.command('manual-slots').send(candidate).expect(201);
    const period = await f.command('periods').send(f.blackout).expect(201);
    const path = `slots/${slot.body.id}/reopen`;
    const version = String(slot.body.version + 1);
    await f.adminCommand(path).set('If-Match', version).expect(422);
    await f.command(`periods/${period.body.id}/cancel`).set('If-Match', String(period.body.version)).expect(200);
    expect((await f.ownerAvailability().expect(200)).body.slots).toEqual([]);

    await f.command(path).set('If-Match', version).expect(403);
    await f.command('manual-slots').send(candidate).expect(403);
    await f.adminCommand(path).set('If-Match', String(slot.body.version)).expect(409);
    const key = randomUUID();
    const reopened = await f.adminCommand(path, key).set('If-Match', version).expect(200);
    expect(reopened.body).toMatchObject({ id: slot.body.id, state: 'OPEN', version: Number(version) + 1 });
    expect((await f.adminCommand(path, key).set('If-Match', version).expect(200)).body).toEqual(reopened.body);
    expect((await f.ownerAvailability().expect(200)).body.slots).toEqual([expect.objectContaining({ slotId: slot.body.id })]);
  });
});
