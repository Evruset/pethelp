const assert = require('node:assert/strict');
const path = require('node:path');
const { createRequire } = require('node:module');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { setTimeout: delay } = require('node:timers/promises');

const backend = path.resolve(__dirname, '../../backend');
const requireBackend = createRequire(path.join(backend, 'package.json'));

async function verify() {
  const url = new URL(process.env.DATABASE_URL ?? '');
  const expectedDatabase = 'vetora_crm_contract_isolated';
  const expectedUser = 'vetora_crm_test';
  assert.equal(process.env.NODE_ENV, 'test');
  assert.equal(process.env.WORKERS_ENABLED, 'false');
  assert.ok(url.hostname === 'postgres' || (url.hostname === '127.0.0.1' && url.port), 'Use the dedicated Compose service or an explicit loopback port');
  assert.equal(url.pathname, '/' + expectedDatabase);
  assert.equal(url.username, expectedUser);

  const { Pool } = requireBackend('pg');
  const pool = new Pool({ connectionString: url.href });
  try {
    const identity = await pool.query(`
      SELECT current_database() AS name, current_user AS actor, pg_get_userbyid(datdba) AS owner
      FROM pg_database WHERE datname = current_database()
    `);
    assert.deepEqual(identity.rows, [{ name: expectedDatabase, actor: expectedUser, owner: expectedUser }]);
    const existing = await pool.query('SELECT count(*)::int AS count FROM clinic_schema.clinics');
    assert.equal(existing.rows[0].count, 0, 'A fresh disposable database is required');
  } finally {
    await pool.end();
  }

  requireBackend('ts-node').register({ project: path.join(backend, 'tsconfig.json'), transpileOnly: true });
  requireBackend('reflect-metadata');
  const { NestFactory } = requireBackend('@nestjs/core');
  const { JwtService } = requireBackend('@nestjs/jwt');
  const { ValidationPipe } = requireBackend('@nestjs/common');
  const { NestRoot } = requireBackend('./src/nest-root-full');
  const { BookingErrorFilter } = requireBackend('./src/common/booking-error.filter');
  const { DatabaseService } = requireBackend('./src/database/database.service');
  const { config } = requireBackend('./src/config');
  const supertest = requireBackend('supertest');

  const app = await NestFactory.create(NestRoot, { logger: false });
  let gateway;
  try {
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    app.useGlobalFilters(new BookingErrorFilter());
    await app.listen(0, '127.0.0.1');
    const { createVetoraServer } = await import('../../apps/vetora-web/server.mjs');
    gateway = createVetoraServer({ catalogOrigin: await app.getUrl() }).listen(0, '127.0.0.1');
    await once(gateway, 'listening');
    const gatewayOrigin = 'http://127.0.0.1:' + gateway.address().port;
    const guestHttp = supertest(gatewayOrigin);
    const guestPost = endpoint => guestHttp.post(endpoint).set('Origin', gatewayOrigin);
    const database = app.get(DatabaseService);
    const http = supertest(app.getHttpServer());
    const actorId = randomUUID();
    const deniedActorId = randomUUID();
    const clinicId = randomUUID();
    const locationId = randomUUID();
    const serviceId = randomUUID();
    const scope = { clinicId, locationId, serviceId };
    await database.withTransaction(async client => {
      await client.query('INSERT INTO identity_schema.users(id) VALUES ($1), ($2)', [actorId, deniedActorId]);
      await client.query(`
        INSERT INTO clinic_schema.clinics(id, legal_name, public_name, status, timezone, booking_contract_profile)
        VALUES ($1, 'TEST_ISOLATED Vetora CRM', 'TEST_ISOLATED Vetora CRM', 'ACTIVE', 'Europe/Moscow', 'MVP_V1_MANUAL')
      `, [clinicId]);
      await client.query(`
        INSERT INTO clinic_schema.clinic_locations(id, clinic_id, address, phone, status)
        VALUES ($1, $2, 'Тестовая улица, 1', '+70000000000', 'ACTIVE')
      `, [locationId, clinicId]);
      await client.query(`
        INSERT INTO clinic_schema.clinic_services(id, clinic_location_id, code, display_name, duration_minutes, price_amount, currency, supported_species)
        VALUES ($1, $2, 'VETORA_EXAM', 'Первичный приём терапевта', 30, 1200, 'RUB', ARRAY['DOG','CAT'])
      `, [serviceId, locationId]);
      await client.query(`
        INSERT INTO clinic_schema.employee_location_memberships(employee_id, clinic_location_id, role, active)
        VALUES ($1, $2, 'CLINIC_ADMIN', true)
      `, [actorId, locationId]);
    });

    const tokenFor = sub => app.get(JwtService).signAsync({
      sub, roles: ['CLINIC_ADMIN'], clinicIds: [clinicId], locationIds: [locationId],
    }, { secret: config.jwtSecret, issuer: config.jwtIssuer, audience: config.jwtAudience, algorithm: 'HS256' });
    const allowed = 'Bearer ' + await tokenFor(actorId);
    const denied = 'Bearer ' + await tokenFor(deniedActorId);
    const location = `/v1/clinic/${clinicId}/locations/${locationId}`;
    const availability = `/api/catalog/${clinicId}/locations/${locationId}/services/${serviceId}/availability`;
    const queue = token => http.get(location + '/booking-queue').set('Authorization', token);
    const availabilityFor = async id => {
      const response = await guestHttp.get(availability).expect(200);
      const published = response.body.slots.find(slot => slot.id === id);
      return published && { slotId: published.id, expectedVersion: published.expectedVersion };
    };
    const command = (endpoint, authorization, version, key = randomUUID()) => {
      const req = http.post(endpoint).set('Authorization', authorization).set('Idempotency-Key', key);
      return version === undefined ? req : req.set('If-Match', String(version));
    };
    const getStatus = token => guestHttp.get('/api/guest/booking-status').set('X-Guest-Receipt', token);

    async function createWindow(afterHours) {
      const startsAt = Date.now() + afterHours * 60 * 60 * 1000;
      const body = {
        serviceId, startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(startsAt + 30 * 60 * 1000).toISOString(), capacity: 1,
      };
      await command(location + '/schedule/manual-slots', denied).send(body).expect(403);
      const response = await command(location + '/schedule/manual-slots', allowed).send(body).expect(201);
      const slot = await availabilityFor(response.body.id);
      assert.equal(slot.expectedVersion, response.body.version);
      return slot;
    }

    async function book(slot) {
      const context = (await guestPost('/api/guest/booking-contexts').send(scope).expect(201)).body;
      await delay(1100);
      const body = {
        ...scope, slotId: slot.slotId, expectedSlotVersion: slot.expectedVersion,
        contactName: 'TEST_ISOLATED Guest', contactPhone: '+79990001101',
        petName: 'TEST_ISOLATED Pet', petSpecies: 'DOG',
        termsAcknowledged: true, privacyAcknowledged: true, termsVersion: 'GUEST_BOOKING_V1',
      };
      const submit = () => guestPost('/api/guest/booking-holds')
        .set('X-Guest-Receipt', context.receiptToken).set('Idempotency-Key', context.idempotencyKey).send(body);
      const result = (await submit().expect(201)).body.booking;
      assert.equal((await submit().expect(201)).body.booking.holdId, result.holdId);
      assert.equal(result.slotId, slot.slotId);
      assert.equal(result.status, 'PENDING_CONFIRMATION');
      const receipt = (await getStatus(context.receiptToken).expect(200)).body;
      assert.equal(receipt.status, 'PENDING_CONFIRMATION');
      assert.equal(receipt.aggregateVersion, 1);
      assert.equal(await availabilityFor(slot.slotId), undefined);
      await queue(denied).expect(403);
      const items = (await queue(allowed).expect(200)).body.items;
      assert.equal(items.length, 1);
      assert.equal(items[0].holdId, result.holdId);
      assert.equal(items[0].slot.id, slot.slotId);
      assert.equal(items[0].version, receipt.aggregateVersion);
      assert.equal(items[0].subjectKind, 'GUEST');
      assert.equal(items[0].guestContact.phoneVerified, false);
      assert.equal(items[0].pet.id, null);
      return { token: context.receiptToken, holdId: result.holdId, version: items[0].version };
    }

    const first = await createWindow(24);
    const firstBooking = await book(first);
    const confirm = `/v1/clinic/booking-holds/${firstBooking.holdId}/confirm`;
    await command(confirm, denied, firstBooking.version).expect(403);
    await command(confirm, allowed, firstBooking.version + 1).expect(409);
    const confirmKey = randomUUID();
    const confirmed = (await command(confirm, allowed, firstBooking.version, confirmKey).expect(200)).body;
    const replay = (await command(confirm, allowed, firstBooking.version, confirmKey).expect(200)).body;
    assert.equal(confirmed.status, 'CONFIRMED');
    assert.equal(confirmed.holdId, firstBooking.holdId);
    assert.equal(replay.appointmentId, confirmed.appointmentId);
    assert.notEqual(confirmed.appointmentId, confirmed.holdId);
    assert.equal((await queue(allowed).expect(200)).body.items.length, 0);
    let receipt = (await getStatus(firstBooking.token).expect(200)).body;
    assert.equal(receipt.status, 'CONFIRMED');
    assert.equal(receipt.aggregateVersion, 2);
    assert.equal(receipt.slotId, first.slotId);
    const appointmentPath = location + '/appointments/' + confirmed.appointmentId;
    await http.get(appointmentPath).set('Authorization', denied).expect(403);
    const detail = (await http.get(appointmentPath).set('Authorization', allowed).expect(200)).body;
    assert.equal(detail.appointment.appointmentId, confirmed.appointmentId);
    assert.equal(detail.appointment.aggregateVersion, 1);
    assert.equal(detail.subjectKind, 'GUEST');
    assert.equal(detail.pet.id, null);
    assert.equal(detail.operations.slotId, first.slotId);
    assert.equal(detail.operations.canPropose, false);
    console.log('PASS scoped staff slot creation, Vetora public window and guest hold, FIFO queue and confirm with registry and receipt');

    await command(appointmentPath + '/cancel', denied, detail.appointment.aggregateVersion).send({ reasonCode: 'SYNTHETIC_TEST' }).expect(403);
    const cancelled = (await command(appointmentPath + '/cancel', allowed, detail.appointment.aggregateVersion)
      .send({ reasonCode: 'SYNTHETIC_TEST' }).expect(200)).body;
    assert.equal(cancelled.appointmentId, confirmed.appointmentId);
    assert.equal(cancelled.lifecycle, 'CANCELLED_BY_CLINIC');
    assert.equal(cancelled.aggregateVersion, 2);
    receipt = (await getStatus(firstBooking.token).expect(200)).body;
    assert.equal(receipt.status, 'CANCELLED');
    assert.equal(receipt.aggregateVersion, 3);
    assert.ok(await availabilityFor(first.slotId));

    const second = await createWindow(48);
    const secondBooking = await book(second);
    const decline = `/v1/clinic/booking-holds/${secondBooking.holdId}/decline`;
    const declined = (await command(decline, allowed, secondBooking.version)
      .send({ declineReason: 'Синтетическая проверка отказа' }).expect(200)).body;
    assert.equal(declined.status, 'REJECTED');
    receipt = (await getStatus(secondBooking.token).expect(200)).body;
    assert.equal(receipt.status, 'REJECTED');
    assert.equal(receipt.aggregateVersion, 2);
    assert.ok(await availabilityFor(second.slotId));
    assert.equal((await queue(allowed).expect(200)).body.items.length, 0);

    const subject = await database.query(`
      SELECT subject_kind, owner_id, pet_id FROM booking_schema.appointments WHERE hold_id = $1
    `, [firstBooking.holdId]);
    assert.deepEqual(subject.rows, [{ subject_kind: 'GUEST', owner_id: null, pet_id: null }]);
    console.log('PASS clinic cancellation and rejection project on their own guest receipts and release capacity');
  } finally {
    if (gateway) {
      gateway.closeAllConnections();
      await new Promise((resolve, reject) => gateway.close(error => error ? reject(error) : resolve()));
    }
    await app.close();
  }
}

verify().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
