import 'reflect-metadata';
import {randomUUID} from 'node:crypto';
import type {INestApplication} from '@nestjs/common';
import {ValidationPipe} from '@nestjs/common';
import {NestFactory} from '@nestjs/core';
import request from 'supertest';
import {NestRoot} from '../src/nest-root-full';
import {DatabaseService} from '../src/database/database.service';
import {BookingErrorFilter} from '../src/common/booking-error.filter';
import {BookingSecurityService} from '../src/booking-core/booking-security.service';
import {DeterministicOtpDeliveryStub} from '../src/auth/deterministic-otp-delivery.stub';
import {Role} from '../src/auth/auth.types';

jest.setTimeout(60000);
describe('Vetora home: real Nest/PG with explicit OTP stub, isolated only',()=>{
 let app:INestApplication,db:DatabaseService;
 beforeAll(async()=>{
  const url=new URL(process.env.DATABASE_URL??'');
  if(process.env.NODE_ENV!=='test'||process.env.VETORA_HOME_SERVER_TEST_MARKER!=='VETORA_HOME_SERVER_ISOLATED_V1'||url.hostname!=='postgres'||url.username!=='vetora_home_test'||!/^\/vetora_home_server_test_[a-f0-9]{16}$/.test(url.pathname))throw Error('FRESH_OWNED_COMPOSE_TEST_DATABASE_REQUIRED');
  app=await NestFactory.create(NestRoot,{logger:false});app.useGlobalPipes(new ValidationPipe({whitelist:true,transform:true,forbidNonWhitelisted:true}));app.useGlobalFilters(new BookingErrorFilter());await app.init();db=app.get(DatabaseService);
  const identity=(await db.query("SELECT current_database() name,current_user actor,pg_get_userbyid(datdba) owner,shobj_description(oid,'pg_database') marker FROM pg_database WHERE datname=current_database()")).rows[0];
  if('/'+identity.name!==url.pathname||identity.actor!=='vetora_home_test'||identity.owner!==identity.actor||identity.marker!=='VETORA_HOME_SERVER_ISOLATED_V1')throw Error('LIVE_ISOLATION_IDENTITY_REQUIRED');
  if(Number((await db.query('SELECT count(*) count FROM identity_schema.users')).rows[0].count)!==0)throw Error('EMPTY_DATABASE_REQUIRED_NO_RESEED');
 });
 afterAll(async()=>{await app?.close();});
 it('registers through stub OTP, persists an opaque session and revokes it',async()=>{
  const phone='+79990001101';await request(app.getHttpServer()).post('/v1/auth/otp/request').send({phone:'bad'}).expect(400);
  const challenge=(await request(app.getHttpServer()).post('/v1/auth/otp/request').send({phone}).expect(200)).body;expect(JSON.stringify(challenge)).not.toContain('246810');
  await request(app.getHttpServer()).post('/v1/auth/otp/verify').send({challengeId:challenge.challengeId,code:'000000'}).expect(401);
  const session=(await request(app.getHttpServer()).post('/v1/auth/otp/verify').send({challengeId:challenge.challengeId,code:'246810',deviceName:'Isolated server test'}).expect(200)).body;
  expect(session.sessionToken).toMatch(/^vh_/);const stored=(await db.query('SELECT user_id FROM identity_schema.owner_identities WHERE phone_e164=$1',[phone])).rows[0];expect(stored.user_id).toBe(session.owner.id);
  await request(app.getHttpServer()).get('/v1/auth/session').set('Authorization','Bearer '+session.sessionToken).expect(200);await request(app.getHttpServer()).get('/v1/owner/me').set('Authorization','Bearer '+session.sessionToken).expect(200);
  await request(app.getHttpServer()).post('/v1/auth/logout').set('Authorization','Bearer '+session.sessionToken).expect(204);await request(app.getHttpServer()).get('/v1/auth/session').set('Authorization','Bearer '+session.sessionToken).expect(401);
 });
 it('keeps stub provider failures closed and production stub delivery disabled',async()=>{
  process.env.AUTH_OTP_STUB_OUTCOME='PROVIDER_UNAVAILABLE';try{const failed=await request(app.getHttpServer()).post('/v1/auth/otp/request').send({phone:'+79990001102'}).expect(503);expect(failed.body).not.toHaveProperty('sessionToken');}finally{process.env.AUTH_OTP_STUB_OUTCOME='ACCEPTED';}
  const nodeEnv=process.env.NODE_ENV;process.env.NODE_ENV='production';try{expect((await app.get(DeterministicOtpDeliveryStub).sendOtp({} as never)).outcome).toBe('PROVIDER_FINAL_FAILURE');}finally{process.env.NODE_ENV=nodeEnv;}
 });
 async function fixture(){const f={clinicId:randomUUID(),locationId:randomUUID(),serviceId:randomUUID(),slotId:randomUUID(),adminId:randomUUID()};await db.withTransaction(async c=>{await c.query('INSERT INTO identity_schema.users(id) VALUES($1)',[f.adminId]);await c.query("INSERT INTO clinic_schema.clinics(id,legal_name,public_name,status,timezone,booking_contract_profile) VALUES($1,'TEST_ISOLATED Vetora','TEST_ISOLATED Vetora','ACTIVE','Europe/Moscow','MVP_V1_MANUAL')",[f.clinicId]);await c.query("INSERT INTO clinic_schema.clinic_locations(id,clinic_id,address,phone,status) VALUES($1,$2,'Москва, Тестовая улица, 1','+70000000000','ACTIVE')",[f.locationId,f.clinicId]);await c.query("INSERT INTO clinic_schema.clinic_services(id,clinic_location_id,code,display_name,duration_minutes,price_amount,currency,supported_species) VALUES($1,$2,'VETORA_EXAM','Первичный приём терапевта',30,1200,'RUB',ARRAY['DOG','CAT'])",[f.serviceId,f.locationId]);await c.query("INSERT INTO clinic_schema.employee_location_memberships(employee_id,clinic_location_id,role,active) VALUES($1,$2,'CLINIC_ADMIN',true)",[f.adminId,f.locationId]);await c.query("INSERT INTO clinic_schema.appointment_slots(id,clinic_location_id,service_id,starts_at,ends_at,capacity,state) VALUES($1,$2,$3,clock_timestamp()+interval '1 day',clock_timestamp()+interval '1 day 30 minutes',1,'OPEN')",[f.slotId,f.locationId,f.serviceId]);});return f;}
 async function book(f:Awaited<ReturnType<typeof fixture>>){const scope={clinicId:f.clinicId,locationId:f.locationId,serviceId:f.serviceId};const context=(await request(app.getHttpServer()).post('/v1/guest/booking-contexts').send(scope).expect(201)).body;await new Promise(resolve=>setTimeout(resolve,1100));const body={...scope,slotId:f.slotId,expectedSlotVersion:1,contactName:'TEST_ISOLATED Guest',contactPhone:'+79990001101',petName:'TEST_ISOLATED Pet',petSpecies:'DOG',termsAcknowledged:true,privacyAcknowledged:true,termsVersion:'GUEST_BOOKING_V1'};const send=()=>request(app.getHttpServer()).post('/v1/guest/booking-holds').set('x-guest-receipt',context.receiptToken).set('idempotency-key',context.idempotencyKey).send(body);const result=(await send().expect(201)).body;return {context,body,result,send};}
 it('creates guest booking without account/pet, replays safely and protects its receipt',async()=>{
  const f=await fixture();const before=(await db.query('SELECT (SELECT count(*) FROM identity_schema.users)::int users,(SELECT count(*) FROM pet_schema.pets)::int pets')).rows[0];const b=await book(f);expect(b.result.booking.status).toBe('PENDING_CONFIRMATION');expect(b.result.phoneVerified).toBe(false);
  expect((await b.send().expect(201)).body.booking.holdId).toBe(b.result.booking.holdId);const stored=(await db.query('SELECT subject_kind,owner_id,pet_id FROM booking_schema.booking_holds WHERE id=$1',[b.result.booking.holdId])).rows[0];expect(stored).toEqual({subject_kind:'GUEST',owner_id:null,pet_id:null});expect((await db.query('SELECT (SELECT count(*) FROM identity_schema.users)::int users,(SELECT count(*) FROM pet_schema.pets)::int pets')).rows[0]).toEqual(before);
  await request(app.getHttpServer()).get('/v1/guest/booking-status').set('x-guest-receipt',b.context.receiptToken).expect(200).expect(({body})=>expect(body.status).toBe('PENDING_CONFIRMATION'));await request(app.getHttpServer()).get('/v1/guest/booking-status').set('x-guest-receipt','gbr_'+'x'.repeat(43)).expect(404);await request(app.getHttpServer()).get('/v1/owner/appointments/'+b.result.booking.holdId).expect(401);
  expect((await db.query('SELECT held_count,booked_count FROM clinic_schema.appointment_slots WHERE id=$1',[f.slotId])).rows[0]).toEqual({held_count:1,booked_count:0});
 });
 it('projects confirmation only after authorized canonical clinic action',async()=>{
  const f=await fixture(),b=await book(f),security=app.get(BookingSecurityService);const input={holdId:b.result.booking.holdId,employee:{sub:f.adminId,roles:[Role.CLINIC_ADMIN],clinicIds:[f.clinicId],locationIds:[f.locationId]},expectedVersion:1,idempotencyKey:randomUUID(),correlationId:randomUUID()};
  await expect(security.confirmManualHold({...input,employee:{...input.employee,sub:randomUUID()}})).rejects.toMatchObject({status:403});await security.confirmManualHold(input);
  await request(app.getHttpServer()).get('/v1/guest/booking-status').set('x-guest-receipt',b.context.receiptToken).expect(200).expect(({body})=>expect(body.status).toBe('CONFIRMED'));expect((await db.query('SELECT held_count,booked_count FROM clinic_schema.appointment_slots WHERE id=$1',[f.slotId])).rows[0]).toEqual({held_count:0,booked_count:1});
 });
});
