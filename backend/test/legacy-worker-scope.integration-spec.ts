import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { ModulesContainer, NestFactory } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { SchedulerRegistry } from '@nestjs/schedule';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { Role } from '../src/auth/auth.types';
import { OcrDocumentWorker } from '../src/auth/ocr-document.worker';
import { AlternativeSlotExpirationWorker } from '../src/booking-core/alternative-slot-expiration.worker';
import { BookingErrorFilter } from '../src/common/booking-error.filter';
import { config } from '../src/config';
import { mvpScope } from '../src/config/mvp-scope.config';
import { DatabaseService } from '../src/database/database.service';
import { NestRoot } from '../src/nest-root-full';

describe(`Legacy data with workers enabled (${mvpScope.profile})`, () => {
  const owner = randomUUID(), pet = randomUUID(), document = randomUUID(), hold = randomUUID();
  const source = randomUUID(), proposed = randomUUID();
  const previous = process.env.WORKERS_ENABLED;
  let app: INestApplication;
  let db: DatabaseService;

  beforeAll(async () => {
    if (!new URL(config.databaseUrl).pathname.startsWith('/vethelp_g24_')) throw new Error('Use a disposable vethelp_g24_* database');
    process.env.WORKERS_ENABLED = 'true';
    app = await NestFactory.create(NestRoot, { logger: false });
    app.useGlobalFilters(new BookingErrorFilter());
    await app.init();
    // Drive the registered workers deterministically, without unrelated cron jobs consuming evidence.
    for (const job of app.get(SchedulerRegistry).getCronJobs().values()) await job.stop();
    db = app.get(DatabaseService);
    const clinic = randomUUID(), location = randomUUID(), service = randomUUID();
    await db.query('INSERT INTO identity_schema.users(id) VALUES($1)', [owner]);
    await db.query("INSERT INTO pet_schema.pets(id,owner_id,name,species,medical_history_ocr) VALUES($1,$2,'Test','DOG','{\"old\":true}')", [pet, owner]);
    await db.query(`INSERT INTO pet_schema.pet_documents(id,pet_id,owner_id,file_url,storage_key,doc_type)
      VALUES($1,$2,$3,'private-ocr-url','private-storage-key','HISTORY')`, [document, pet, owner]);
    await db.query("INSERT INTO clinic_schema.clinics(id,legal_name,public_name) VALUES($1,'Test','Test')", [clinic]);
    await db.query("INSERT INTO clinic_schema.clinic_locations(id,clinic_id,address) VALUES($1,$2,'Test')", [location, clinic]);
    await db.query(`INSERT INTO clinic_schema.clinic_services(id,clinic_location_id,code,display_name,duration_minutes)
      VALUES($1,$2,'EXAM','Test',30)`, [service, location]);
    await db.query(`INSERT INTO clinic_schema.appointment_slots
      (id,clinic_location_id,service_id,starts_at,ends_at,capacity,held_count,status,integration_mode)
      SELECT id,$3,$4,clock_timestamp()+delta,clock_timestamp()+delta+interval '30 minutes',1,1,'LOCKED_BY_HOLD','LEVEL_C'
      FROM (VALUES ($1::uuid,interval '2 hours'),($2::uuid,interval '3 hours')) slots(id,delta)`, [source, proposed, location, service]);
    await db.query(`INSERT INTO booking_schema.booking_holds
      (id,slot_id,owner_id,pet_id,state,expires_at,alternative_slot_id,alternative_expires_at)
      VALUES($1,$2,$3,$4,'ALTERNATIVE_PENDING',clock_timestamp()+interval '10 minutes',$5,clock_timestamp()+interval '10 minutes')`,
    [hold, source, owner, pet, proposed]);
    await db.query(`INSERT INTO booking_schema.alternative_swap_groups
      (original_hold_id,original_slot_id,alternative_slot_id,owner_id,expires_at,state)
      SELECT id,slot_id,alternative_slot_id,owner_id,alternative_expires_at,'PENDING' FROM booking_schema.booking_holds WHERE id=$1`, [hold]);
    await db.query(`INSERT INTO telemed_schema.telemed_sessions(booking_hold_id,owner_id,state,room_name,expires_at)
      VALUES($1,$2,'COMPLETED',$3,clock_timestamp())`, [hold, owner, randomUUID()]);
  }, 30000);

  afterAll(async () => {
    await app?.close();
    if (previous === undefined) delete process.env.WORKERS_ENABLED;
    else process.env.WORKERS_ENABLED = previous;
  });

  it('isolates simulated OCR from Pilot while processing the same legacy fixture in compatibility mode', async () => {
    const snapshot = async () => (await db.query(`SELECT d.status,d.ocr_result,d.processed_at,d.updated_at,
      p.medical_history_ocr,p.updated_at AS pet_updated FROM pet_schema.pet_documents d
      JOIN pet_schema.pets p ON p.id=d.pet_id WHERE d.id=$1`, [document])).rows[0];
    const before = await snapshot();
    if (mvpScope.pilot) {
      await new OcrDocumentWorker(db).processDocuments();
      expect(await snapshot()).toEqual(before);
      expect([...app.get(ModulesContainer).values()].some(module => module.providers.has(OcrDocumentWorker))).toBe(false);
    } else {
      await app.get(OcrDocumentWorker).processDocuments();
      expect(await snapshot()).toMatchObject({ status: 'PROCESSED', ocr_result: { documentId: document },
        medical_history_ocr: { provider: 'SIMULATED_OCR', documentId: document } });
    }
  });

  it('filters legacy diary families before counting and paging', async () => {
    const token = await app.get(JwtService).signAsync({ sub: owner, roles: [Role.OWNER] },
      { secret: config.jwtSecret, issuer: config.jwtIssuer, audience: config.jwtAudience });
    const diary = (limit: number) => request(app.getHttpServer()).get(`/v1/owner/pets/${pet}/diary?limit=${limit}`)
      .set('Authorization', `Bearer ${token}`).expect(200);
    const { body } = await diary(20);
    expect(JSON.stringify(body)).not.toMatch(/private-ocr-url|private-storage-key|SIMULATED_OCR/);
    expect(body.entries.map((entry: { type: string }) => entry.type).sort())
      .toEqual(mvpScope.pilot ? ['VISIT'] : ['DOCUMENT', 'TELEMED', 'VISIT']);
    expect((await diary(1)).body.page).toMatchObject(mvpScope.pilot ? { total: 1, nextOffset: null } : { total: 3, nextOffset: 1 });
  });

  it('keeps both reservations until the existing proposal expires and releases them once', async () => {
    const worker = app.get(AlternativeSlotExpirationWorker);
    const snapshot = async () => (await db.query(`SELECT h.state,h.version,g.state AS swap,s.held_count AS source,t.held_count AS proposed,
      (SELECT count(*)::int FROM booking_schema.outbox_events WHERE aggregate_id=h.id AND event_type='booking.alternative.expired.v1') AS events,
      (SELECT count(*)::int FROM audit_schema.audit_log WHERE aggregate_id=h.id AND action='BOOKING_ALTERNATIVE_EXPIRED') AS audits
      FROM booking_schema.booking_holds h JOIN booking_schema.alternative_swap_groups g ON g.original_hold_id=h.id
      JOIN clinic_schema.appointment_slots s ON s.id=g.original_slot_id JOIN clinic_schema.appointment_slots t ON t.id=g.alternative_slot_id
      WHERE h.id=$1`, [hold])).rows[0];
    await worker.expireUnacceptedAlternatives();
    expect(await snapshot()).toEqual({ state: 'ALTERNATIVE_PENDING', version: 1, swap: 'PENDING', source: 1, proposed: 1, events: 0, audits: 0 });
    await db.query(`UPDATE booking_schema.booking_holds SET expires_at=clock_timestamp()-interval '1 second',
      alternative_expires_at=clock_timestamp()-interval '1 second' WHERE id=$1`, [hold]);
    await db.query(`UPDATE booking_schema.alternative_swap_groups SET expires_at=clock_timestamp()-interval '1 second' WHERE original_hold_id=$1`, [hold]);
    await worker.expireUnacceptedAlternatives();
    await worker.expireUnacceptedAlternatives();
    expect(await snapshot()).toEqual({ state: 'EXPIRED', version: 2, swap: 'EXPIRED', source: 0, proposed: 0, events: 1, audits: 1 });
  });
});
