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

describe('Clinic staff scheduling HTTP contract (PostgreSQL)', () => {
  let app: INestApplication;
  let db: DatabaseService;
  let jwt: JwtService;
  const days = Array.from({ length: 7 }, (_, weekday) => ({
    weekday, active: weekday !== 0, opensAt: weekday ? '09:00' : null, closesAt: weekday ? '17:00' : null,
  }));
  const confirm = { action: 'REQUEST', kind: 'CONFIRM', expectedVersion: 2 };
  const change = { ...confirm, kind: 'CHANGE', days };
  const approve = (requestId: string) => ({ action: 'RESOLVE', decision: 'APPROVE', requestId });

  beforeAll(async () => {
    if (!new URL(config.databaseUrl).pathname.startsWith('/vethelp_g21_')) {
      throw new Error('Staff scheduling tests require a disposable vethelp_g21_* database');
    }
    app = await NestFactory.create(NestRoot, { logger: false });
    app.useGlobalFilters(new BookingErrorFilter());
    await app.init();
    db = app.get(DatabaseService);
    jwt = app.get(JwtService);
  });
  afterAll(async () => app?.close());

  async function fixture() {
    const clinicId = randomUUID(), location = randomUUID(), otherLocation = randomUUID();
    const adminId = randomUUID(), vetId = randomUUID(), peerId = randomUUID(), foreignId = randomUUID(), receptionId = randomUUID();
    const staffId = randomUUID(), peerStaff = randomUUID(), foreignStaff = randomUUID();
    await db.query('INSERT INTO identity_schema.users(id) VALUES ($1), ($2), ($3), ($4), ($5)', [adminId, vetId, peerId, foreignId, receptionId]);
    await db.query(`INSERT INTO clinic_schema.clinics(id, legal_name, public_name) VALUES ($1, 'Clinic', 'Clinic')`, [clinicId]);
    await db.query(`INSERT INTO clinic_schema.clinic_locations(id, clinic_id, address) VALUES ($1, $3, 'Main'), ($2, $3, 'Other')`, [location, otherLocation, clinicId]);
    await db.query(`
      INSERT INTO clinic_schema.employee_location_memberships(employee_id, clinic_location_id, role) VALUES
        ($1, $6, 'CLINIC_ADMIN'), ($2, $6, 'CLINIC_VETERINARIAN'), ($3, $6, 'CLINIC_VETERINARIAN'),
        ($4, $7, 'CLINIC_VETERINARIAN'), ($5, $6, 'CLINIC_RECEPTIONIST')
    `, [adminId, vetId, peerId, foreignId, receptionId, location, otherLocation]);
    await db.query(`
      INSERT INTO clinic_schema.clinic_staff(id, clinic_location_id, code, display_name) VALUES
        ($1, $4, 'A', 'A'), ($2, $4, 'B', 'B'), ($3, $5, 'C', 'C')
    `, [staffId, peerStaff, foreignStaff, location, otherLocation]);
    const sign = (sub: string, role: Role) => jwt.signAsync({
      sub, roles: [role], clinicIds: [clinicId], locationIds: [location, otherLocation],
    }, { secret: config.jwtSecret, issuer: config.jwtIssuer, audience: config.jwtAudience });
    const url = (id = location) => `/v1/clinic/${clinicId}/locations/${id}/staff-scheduling`;
    const server = () => request(app.getHttpServer());
    const admin = await sign(adminId, Role.CLINIC_ADMIN);
    const vet = await sign(vetId, Role.CLINIC_VETERINARIAN);
    const link = { action: 'LINK', staffId, employeeId: vetId, expectedVersion: 1 };
    return {
      admin, vet, link, vetId, peerId, staffId, location, otherLocation, peerStaff, foreignId, foreignStaff,
      peer: await sign(peerId, Role.CLINIC_VETERINARIAN),
      receptionist: await sign(receptionId, Role.CLINIC_RECEPTIONIST),
      staleAdmin: await sign(vetId, Role.CLINIC_ADMIN),
      read: (token: string, id = location) => server().get(url(id)).set('Authorization', `Bearer ${token}`),
      preview: (token: string, body: object) => server().post(url() + '/preview').set('Authorization', `Bearer ${token}`).send(body),
      post: (token: string, body: object, key = randomUUID()) => server().post(url()).set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', key).send(body),
      set: { action: 'SET_HOURS', staffId, expectedVersion: 2, days },
    };
  }

  it('requires current branch role, exact staff scope and explicit one-to-one membership links', async () => {
    const f = await fixture();
    await f.read(f.admin, f.otherLocation).expect(403);
    await f.read(f.receptionist).expect(403);
    await f.read(f.staleAdmin).expect(403);
    await f.post(f.staleAdmin, f.link).expect(403);
    await f.post(f.admin, { ...f.link, staffId: f.foreignStaff }).expect(404);
    await f.post(f.admin, { ...f.link, employeeId: f.foreignId }).expect(403);
    await f.post(f.vet, f.link).expect(403);
    await f.post(f.vet, confirm).expect(403);
    expect((await f.read(f.vet).expect(200)).body).toMatchObject({
      role: 'CLINIC_VETERINARIAN', clinic: { name: 'Clinic', address: 'Main', timezone: expect.any(String) },
      staff: [], candidates: [], requests: [],
    });
    const initial = (await f.read(f.admin).expect(200)).body;
    expect(initial.role).toBe('CLINIC_ADMIN');
    expect(initial.staff).toHaveLength(2);
    expect(initial.candidates).toEqual(expect.arrayContaining([{ employeeId: f.vetId }, { employeeId: f.peerId }]));
    expect(initial.candidates).toHaveLength(2);
    await f.post(f.admin, f.link).expect(204);
    await f.post(f.admin, { ...f.link, staffId: f.peerStaff }).expect(409);
    await f.post(f.admin, { ...f.link, staffId: f.peerStaff, employeeId: f.peerId }).expect(204);
    await f.post(f.vet, { ...change, staffId: f.peerStaff }).expect(400);
    await f.post(f.vet, f.set).expect(403);
    await f.post(f.admin, confirm).expect(403);
    await f.post(f.vet, { ...change, days: days.map(() => days[0]) }).expect(400);
    await f.post(f.vet, change).expect(204);
    expect((await f.read(f.peer).expect(200)).body).toMatchObject({ staff: [{ staffId: f.peerStaff }], candidates: [], requests: [] });
  });

  it('rolls back a link that would assign one physician to conflicting slots across branches', async () => {
    const f = await fixture();
    await db.query(`
      INSERT INTO clinic_schema.employee_location_memberships(employee_id, clinic_location_id, role)
      VALUES ($1, $2, 'CLINIC_VETERINARIAN')
    `, [f.vetId, f.otherLocation]);
    await db.query('UPDATE clinic_schema.clinic_staff SET employee_id = $1 WHERE id = $2', [f.vetId, f.foreignStaff]);
    await db.query(`
      INSERT INTO clinic_schema.appointment_slots(clinic_location_id, staff_id, starts_at, ends_at)
      VALUES ($1, $2, now() + interval '1 day', now() + interval '25 hours'),
             ($3, $4, now() + interval '1 day', now() + interval '25 hours')
    `, [f.location, f.staffId, f.otherLocation, f.foreignStaff]);
    expect((await f.post(f.admin, f.link).expect(409)).body.code).toBe('SLOT_ALREADY_TAKEN');
    expect((await f.read(f.vet).expect(200)).body.staff).toEqual([]);
  });

  it('replays only identical commands, confirms without edits and applies a change exactly once on approval', async () => {
    const f = await fixture();
    await f.post(f.admin, f.link).expect(204);
    const receipt = randomUUID();
    await f.post(f.vet, confirm, receipt).expect(204);
    await f.post(f.vet, confirm, receipt).expect(204);
    expect((await f.post(f.vet, change, receipt).expect(409)).body.code).toBe('IDEMPOTENCY_PAYLOAD_CONFLICT');
    const initial = (await f.read(f.admin).expect(200)).body;
    expect(initial.requests).toMatchObject([{ staffId: f.staffId, kind: 'CONFIRM', days: null, status: 'PENDING', expectedVersion: 2 }]);
    const confirmation = approve(initial.requests[0].requestId);
    await f.post(f.vet, confirmation).expect(403);
    await f.post(f.admin, confirmation).expect(204);
    await f.post(f.admin, confirmation).expect(422);
    await f.post(f.vet, change).expect(204);
    const pending = (await f.read(f.vet).expect(200)).body;
    expect(pending.staff).toEqual([{ staffId: f.staffId, displayName: 'A', employeeId: f.vetId, days: [], version: 2, specialty: null, adjustments: { breakTime: null, exceptions: [] } }]);
    expect(pending.requests).toMatchObject([{ kind: 'CHANGE', days, status: 'PENDING' }, { kind: 'CONFIRM', status: 'APPROVED' }]);
    const resolution = approve(pending.requests[0].requestId);
    const key = randomUUID();
    await f.post(f.admin, resolution, key).expect(204);
    await f.post(f.admin, resolution, key).expect(204);
    expect((await f.read(f.vet).expect(200)).body).toMatchObject({ staff: [{ version: 3, days }], requests: [{ status: 'APPROVED' }, { status: 'APPROVED' }] });
    expect((await db.query(`SELECT 1 FROM audit_schema.audit_log WHERE aggregate_id = $1 AND action = 'clinic.schedule.staff.resolve'`, [f.staffId])).rowCount).toBe(2);
  });

  it('blocks approval after staff edits or relinking and hides the previous identity’s requests', async () => {
    const f = await fixture();
    await f.post(f.admin, f.link).expect(204);
    await f.post(f.vet, change).expect(204);
    const resolution = approve((await f.read(f.vet).expect(200)).body.requests[0].requestId);
    await f.post(f.admin, { ...f.set, days: days.map((day) => ({ ...day, active: false, opensAt: null, closesAt: null })) }).expect(204);
    expect((await f.post(f.admin, resolution).expect(409)).body.code).toBe('STAFF_VERSION_STALE');
    await f.post(f.admin, { ...f.link, employeeId: f.peerId, expectedVersion: 3 }).expect(204);
    await f.post(f.admin, resolution).expect(409);
    await f.post(f.vet, change).expect(403);
    expect((await f.read(f.peer).expect(200)).body.requests).toEqual([]);
    await f.post(f.admin, { ...resolution, decision: 'REJECT' }).expect(204);
    expect((await f.read(f.admin).expect(200)).body.requests[0].status).toBe('REJECTED');
  });

  it('checks revocation both on request replay and before an administrator can approve it', async () => {
    const f = await fixture();
    await f.post(f.admin, f.link).expect(204);
    const key = randomUUID();
    await f.post(f.vet, change, key).expect(204);
    const resolution = approve((await f.read(f.vet).expect(200)).body.requests[0].requestId);
    await db.query(`UPDATE clinic_schema.employee_location_memberships SET active = false, revoked_at = clock_timestamp() WHERE employee_id = $1`, [f.vetId]);
    await f.post(f.vet, change, key).expect(403);
    await f.read(f.vet).expect(403);
    await f.post(f.admin, resolution).expect(403);
    await f.post(f.admin, f.set).expect(403);
    expect((await f.read(f.admin).expect(200)).body.requests[0].status).toBe('PENDING');
  });

  it('serializes a direct admin edit with an in-flight slot change even before a physician account is linked', async () => {
    const f = await fixture();
    const command = { ...f.set, expectedVersion: 1 };
    const key = randomUUID();
    await db.query(`
      INSERT INTO clinic_schema.appointment_slots(clinic_location_id, staff_id, starts_at, ends_at)
      VALUES ($1, $2, now() + interval '2 days', now() + interval '2 days 30 minutes')
    `, [f.location, f.staffId]);
    await db.withTransaction(async (client) => {
      await client.query('SELECT id FROM clinic_schema.appointment_slots WHERE staff_id = $1 FOR UPDATE', [f.staffId]);
      expect((await f.post(f.admin, command, key).expect(409)).body.code).toBe('SLOT_LOCKED_RETRY');
    });
    await f.post(f.admin, command, key).expect(204);
    const [profile] = (await f.read(f.admin).expect(200)).body.staff;
    expect(profile).toMatchObject({ staffId: f.staffId, employeeId: null, days, version: 2 });
    await f.post(f.admin, command).expect(409);
  });

  it.each(['held_count', 'booked_count'])('rolls back hours, approval and receipt if a slot has %s', async (counter) => {
    const f = await fixture();
    await f.post(f.admin, f.link).expect(204);
    await f.post(f.vet, change).expect(204);
    const resolution = approve((await f.read(f.vet).expect(200)).body.requests[0].requestId);
    const start = "((current_date + 2) + time '08:30') AT TIME ZONE 'Europe/Moscow'";
    await db.query(`
      INSERT INTO clinic_schema.appointment_slots(clinic_location_id, staff_id, starts_at, ends_at, ${counter})
      VALUES ($1, $2, ${start}, (${start}) + interval '1 hour', 1)
    `, [f.location, f.staffId]);
    const key = randomUUID();
    await f.post(f.admin, f.set).expect(409);
    expect((await f.post(f.admin, resolution, key).expect(409)).body.code).toBe('SCHEDULE_PERIOD_HAS_ACTIVE_BOOKINGS');
    expect((await f.read(f.vet).expect(200)).body).toMatchObject({ staff: [{ version: 2, days: [] }], requests: [{ status: 'PENDING' }] });
    expect((await db.query('SELECT 1 FROM booking_schema.idempotency_records WHERE idempotency_key = $1', [key])).rowCount).toBe(0);
    await db.query(`UPDATE clinic_schema.appointment_slots SET ${counter} = 0 WHERE staff_id = $1`, [f.staffId]);
    await f.post(f.admin, resolution, key).expect(204);
  });

  it('limits preview and date edits to the branch administrator and validates times, dates and fields', async () => {
    const f = await fixture();
    const date = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    const entry = { date, opensAt: null, closesAt: null, reason: 'Выходной' };
    const adjustments = { breakTime: null, exceptions: [entry] };
    const input = { date, staffId: f.staffId, expectedVersion: 1, draft: { days, adjustments } };
    for (const token of [f.vet, f.staleAdmin, f.receptionist]) await f.preview(token, input).expect(403);
    await f.preview(f.admin, { ...input, staffId: f.foreignStaff }).expect(404);
    await f.preview(f.admin, { ...input, expectedVersion: 2 }).expect(409);
    await f.preview(f.admin, { ...input, date: '2027-02-29' }).expect(400);
    await f.post(f.vet, { ...change, adjustments }).expect(400);
    for (const invalid of [
      { exceptions: [entry, entry] }, { exceptions: [{ ...entry, date: '2027-02-30' }] },
      { exceptions: [{ ...entry, opensAt: '12:00' }] }, { exceptions: [{ ...entry, reason: 'a'.repeat(101) }] },
      { exceptions: [{ ...entry, staffId: f.peerStaff }] }, { breakTime: { start: '12:00', end: '12:00' } },
      { breakTime: { start: '16:00', end: '15:00' } }, { breakTime: { start: '10:00', end: '24:00' } },
    ]) await f.post(f.admin, { ...f.set, expectedVersion: 1, adjustments: { ...adjustments, ...invalid } }).expect(400);
    await f.post(f.admin, { ...f.set, expectedVersion: 1, adjustments: { ...adjustments, exceptions: [{ ...entry, date: '2001-01-01' }] } }).expect(400);
    expect((await f.read(f.admin).expect(200)).body.staff[0].version).toBe(1);
  });

  it('keeps a break and special day through weekly approval and supports explicit clearing and replay', async () => {
    const f = await fixture();
    await f.post(f.admin, f.link).expect(204);
    const date = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    const adjustments = { breakTime: { start: '13:00', end: '13:30' },
      exceptions: [{ date, opensAt: '10:00', closesAt: '15:00', reason: 'Короткий день' }] };
    const key = randomUUID();
    await f.post(f.admin, { ...f.set, adjustments }, key).expect(204);
    await f.post(f.admin, { ...f.set, adjustments }, key).expect(204);
    await f.post(f.admin, { ...f.set, adjustments: { ...adjustments, breakTime: null } }, key).expect(409);
    expect((await f.read(f.vet).expect(200)).body.staff).toMatchObject([{ version: 3, adjustments }]);
    await f.post(f.vet, { ...change, expectedVersion: 3 }).expect(204);
    await f.post(f.admin, approve((await f.read(f.admin)).body.requests[0].requestId)).expect(204);
    expect((await f.read(f.vet).expect(200)).body.staff).toMatchObject([{ version: 4, adjustments }]);
    const cleared = { breakTime: null, exceptions: [] };
    await f.post(f.admin, { ...f.set, expectedVersion: 4, adjustments: cleared }).expect(204);
    expect((await f.read(f.vet).expect(200)).body.staff).toMatchObject([{ version: 5, adjustments: cleared }]);
  });
});
