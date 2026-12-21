import 'reflect-metadata';
import {NestFactory} from '@nestjs/core';
import type {INestApplication} from '@nestjs/common';
import {JwtService} from '@nestjs/jwt';
import {randomUUID} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import request from 'supertest';
import {NestRoot} from '../src/nest-root-full';
import {DatabaseService} from '../src/database/database.service';
import {config} from '../src/config';
import {BookingErrorFilter} from '../src/common/booking-error.filter';
import {Role} from '../src/auth/auth.types';

jest.setTimeout(90000);
const I=Object.fromEntries(['owner','admin','a','b','c','clinic','location','pet','service','specialty','staffA','staffB','doctorA','doctorB','linkA','linkB','staffC','doctorC','linkC'].map(k=>[k,randomUUID()]));
describe('CLINICAL_WORKFLOW_01 real PostgreSQL + HTTP (synthetic only)',()=>{
 let app:INestApplication,db:DatabaseService,jwt:JwtService;const tokens:Record<string,string>={};const accepted:string[]=[];
 beforeAll(async()=>{
  const u=new URL(config.databaseUrl);if(process.env.NODE_ENV!=='test'||process.env.CLINICAL_WORKFLOW_TEST_MARKER!=='CLINICAL_WORKFLOW_01_SYNTHETIC'||u.hostname!=='127.0.0.1'||!/^\/clinical_workflow_01_[a-f0-9]{32}$/.test(u.pathname))throw Error('FRESH_DISPOSABLE_SYNTHETIC_DATABASE_REQUIRED');
  app=await NestFactory.create(NestRoot,{logger:false});app.useGlobalFilters(new BookingErrorFilter());await app.init();db=app.get(DatabaseService);jwt=app.get(JwtService);
  const id=(await db.query(`SELECT current_database() name,current_user actor,pg_get_userbyid(datdba) owner,inet_server_port() port FROM pg_database WHERE datname=current_database()`)).rows[0];
  if('/'+id.name!==u.pathname||id.owner!=='clinical_synthetic'||id.actor!==id.owner||id.port!==5432)throw Error('LIVE_DISPOSABLE_IDENTITY_REQUIRED');
  const counts=(await db.query(`SELECT (SELECT count(*) FROM identity_schema.users)+(SELECT count(*) FROM pet_schema.pets)+(SELECT count(*) FROM booking_schema.booking_holds) count`)).rows[0];if(Number(counts.count)!==0)throw Error('EMPTY_SYNTHETIC_FIXTURE_REQUIRED_NO_RESEED');
  await db.withTransaction(async c=>{
   await c.query(`INSERT INTO identity_schema.users(id) VALUES($1),($2),($3),($4),($5)`,[I.owner,I.admin,I.a,I.b,I.c]);
   await c.query(`INSERT INTO clinic_schema.clinics(id,legal_name,public_name) VALUES($1,'SYNTHETIC CLINICAL TEST','Synthetic Clinical')`,[I.clinic]);
   await c.query(`INSERT INTO clinic_schema.clinic_locations(id,clinic_id,address) VALUES($1,$2,'Synthetic isolated location')`,[I.location,I.clinic]);
   for(const [id,role] of [[I.admin,'CLINIC_ADMIN'],[I.a,'CLINIC_VETERINARIAN'],[I.b,'CLINIC_VETERINARIAN'],[I.c,'CLINIC_VETERINARIAN']])await c.query(`INSERT INTO clinic_schema.employee_location_memberships(employee_id,clinic_location_id,role) VALUES($1,$2,$3)`,[id,I.location,role]);
   await c.query(`INSERT INTO pet_schema.pets(id,owner_id,name,species) VALUES($1,$2,'Synthetic patient','DOG')`,[I.pet,I.owner]);
   await c.query(`INSERT INTO clinic_schema.clinic_services(id,clinic_location_id,code,display_name,duration_minutes,supported_species) VALUES($1,$2,'SYNTHETIC_CLINICAL','Synthetic test only',30,ARRAY['DOG'])`,[I.service,I.location]);
   await c.query(`INSERT INTO catalog_schema.specialties(id,name,code) VALUES($1,'Synthetic test','SYNTHETIC_CLINICAL')`,[I.specialty]);
   for(const suffix of ['A','B','C']){
    await c.query(`INSERT INTO clinic_schema.clinic_staff(id,clinic_location_id,code,display_name) VALUES($1,$2,$3,$4)`,[I['staff'+suffix],I.location,'SYNTHETIC_'+suffix,'Synthetic clinician '+suffix]);
    await c.query(`INSERT INTO catalog_schema.doctors(id,clinic_location_id,full_name,specialty_id) VALUES($1,$2,$3,$4)`,[I['doctor'+suffix],I.location,'Synthetic clinician '+suffix,I.specialty]);
    await c.query(`INSERT INTO clinical_schema.doctor_identity_links(id,user_id,staff_id,doctor_id,location_id,verified_by,verification_source) VALUES($1,$2,$3,$4,$5,$6,'SYNTHETIC_FIXTURE')`,[I['link'+suffix],I[suffix.toLowerCase()],I['staff'+suffix],I['doctor'+suffix],I.location,I.admin]);
    await c.query(`INSERT INTO clinic_schema.doctor_shifts(clinic_location_id,staff_id,doctor_id,starts_at,ends_at,created_by,source) VALUES($1,$2,$3,clock_timestamp()-interval '2 hours',clock_timestamp()+interval '8 hours',$4,'SYNTHETIC_FIXTURE')`,[I.location,I['staff'+suffix],I['doctor'+suffix],I.admin]);
   }
   // Admission is granted only to this fresh disposable verification database; no external cohort is enabled.
   await c.query(`INSERT INTO clinical_schema.workflow_environment(singleton,synthetic_marker,admission_ready) VALUES(true,'CLINICAL_WORKFLOW_01_SYNTHETIC',true)`);
  });
  for(const [key,role] of [['owner',Role.OWNER],['admin',Role.CLINIC_ADMIN],['a',Role.CLINIC_VETERINARIAN],['b',Role.CLINIC_VETERINARIAN],['c',Role.CLINIC_VETERINARIAN]] as const)tokens[key]=await jwt.signAsync({sub:I[key],roles:[role],clinicIds:role===Role.OWNER?[]:[I.clinic],locationIds:role===Role.OWNER?[]:[I.location]},{secret:config.jwtSecret,issuer:config.jwtIssuer,audience:config.jwtAudience});
 });
 afterAll(async()=>{await app?.close();});
 function command(appointment:string,who:string,body:Record<string,unknown>,version:number,key=randomUUID()){return request(app.getHttpServer()).post(`/v1/clinic/${I.clinic}/locations/${I.location}/appointments/${appointment}/clinical-workflow`).set('Authorization','Bearer '+tokens[who]).set('If-Match',String(version)).set('Idempotency-Key',key).set('X-Correlation-ID',randomUUID()).send(body);}
 const proof=async(id:string,who:string,generation:number)=>{const r=await command(id,who,{action:'attest',petId:I.pet},generation);expect(r.status).toBe(200);return{petId:r.body.petId,attestationId:r.body.attestationId,assignmentGeneration:r.body.assignmentGeneration};};
 const resultCall=(visit:string,who:string,p:unknown,path='',method:'post'|'patch'='post',body?:unknown,version?:number,key=randomUUID())=>{const r=request(app.getHttpServer())[method](`/v1/clinic/visits/${visit}/results${path}`).set('Authorization','Bearer '+tokens[who]).set('Idempotency-Key',key).set('X-Correlation-ID',randomUUID()).set('X-Patient-Proof',JSON.stringify(p));if(version)r.set('If-Match',String(version));return body?r.send(body):r;};
 async function fixture(offsetStart:string,offsetEnd:string){const slot=randomUUID(),hold=randomUUID(),appointment=randomUUID();await db.withTransaction(async c=>{
   await c.query(`INSERT INTO clinic_schema.appointment_slots(id,clinic_location_id,service_id,starts_at,ends_at,capacity,booked_count,state) VALUES($1,$2,$3,clock_timestamp()+$4::interval,clock_timestamp()+$5::interval,1,1,'OPEN')`,[slot,I.location,I.service,offsetStart,offsetEnd]);
   await c.query(`INSERT INTO booking_schema.booking_holds(id,slot_id,owner_id,pet_id,state,expires_at) VALUES($1,$2,$3,$4,'CONFIRMED',clock_timestamp()+interval '2 hours')`,[hold,slot,I.owner,I.pet]);
   await c.query(`INSERT INTO booking_schema.appointments(id,hold_id,owner_id,pet_id,clinic_location_id,slot_id,status,lifecycle_state) VALUES($1,$2,$3,$4,$5,$6,'CONFIRMED','CONFIRMED')`,[appointment,hold,I.owner,I.pet,I.location,slot]);
  });return{slot,hold,appointment};}
 it('verifies assignment, active draft, authority transfer, terminal publication and negative boundaries against PostgreSQL',async()=>{
  const f=await fixture('-5 minutes','20 minutes');
  const assignKey=randomUUID();let r=await command(f.appointment,'admin',{action:'assign',linkId:I.linkA,reason:'Synthetic verified assignment'},0,assignKey);expect(r.status).toBe(200);accepted.push('assignment');
  expect((await command(f.appointment,'admin',{action:'assign',linkId:I.linkB,reason:'Changed payload'},0,assignKey)).status).toBe(409);
  expect((await command(f.appointment,'b',{action:'attest',petId:I.pet},1)).status).toBe(404);
  const p=await proof(f.appointment,'a',1);const startBody={action:'start',patientProof:p},startKey=randomUUID();
  r=await command(f.appointment,'a',startBody,1,startKey);expect(r.status).toBe(200);const visit=r.body.visitId;expect(r.body.status).toBe('IN_PROGRESS');accepted.push('explicit_start');
  expect((await command(f.appointment,'a',startBody,1,startKey)).body).toEqual(r.body);
  expect((await command(f.appointment,'a',{action:'complete',patientProof:{...p,petId:randomUUID()}},1)).status).toBe(404);
  const draftKey=randomUUID();r=await resultCall(visit,'a',p,'','post',{clinicalSummary:'SYNTHETIC TEST ONLY — no medical conclusions'},undefined,draftKey);expect(r.status).toBe(201);const result=r.body.id;accepted.push('draft_before_completion');
  const ownerDiary=()=>request(app.getHttpServer()).get(`/v1/owner/pets/${I.pet}/diary`).set('Authorization','Bearer '+tokens.owner);
  const diaryBefore=await ownerDiary();expect(diaryBefore.status).toBe(200);expect(JSON.stringify(diaryBefore.body)).not.toContain(result);
  expect((await resultCall(visit,'a',p,`/${result}/publish`,'post',undefined,1)).status).toBe(409);
  const adminRead=await request(app.getHttpServer()).get(`/v1/clinic/visits/${visit}/results`).set('Authorization','Bearer '+tokens.admin);expect(adminRead.status).toBe(403);
  r=await resultCall(visit,'a',p,`/${result}`,'patch',{clinicalSummary:'SYNTHETIC edited during consultation'},1);expect(r.status).toBe(200);expect(r.body.version).toBe(2);
  expect((await resultCall(visit,'a',p,`/${result}`,'patch',{clinicalSummary:'SYNTHETIC stale'},1)).status).toBe(409);
  expect((await command(f.appointment,'admin',{action:'assign',linkId:I.linkA,reason:'Synthetic verified assignment'},0,assignKey)).status).toBe(200);
  const oldComplete=await request(app.getHttpServer()).post(`/v1/clinic/booking-holds/${f.hold}/complete`).set('Authorization','Bearer '+tokens.a).set('X-Correlation-ID',randomUUID()).send({summary:'SYNTHETIC bypass'});expect(oldComplete.status).toBe(409);
  r=await command(f.appointment,'admin',{action:'transfer',kind:'HANDOFF',linkId:I.linkB,reason:'Synthetic acknowledged handoff'},1);expect(r.status).toBe(200);const transfer=r.body.transferId;
  expect((await request(app.getHttpServer()).get(`/v1/clinic/visits/${visit}/results`).set('Authorization','Bearer '+tokens.b)).status).toBe(404);
  r=await command(f.appointment,'b',{action:'accept',transferId:transfer,petId:I.pet},1);expect(r.status).toBe(200);accepted.push('acknowledged_handoff');
  expect((await resultCall(visit,'a',p,`/${result}`,'patch',{clinicalSummary:'SYNTHETIC stale former writer'},2)).status).toBe(404);
  const pb=await proof(f.appointment,'b',2);
  r=await resultCall(visit,'b',pb,`/${result}`,'patch',{clinicalSummary:'SYNTHETIC receiving clinician edit'},2);expect(r.status).toBe(200);
  const completeKey=randomUUID(),completeBody={action:'complete',patientProof:pb};r=await command(f.appointment,'b',completeBody,2,completeKey);expect(r.status).toBe(200);expect(r.body.status).toBe('COMPLETED');accepted.push('early_completion');
  expect((await command(f.appointment,'b',completeBody,2,completeKey)).body).toEqual(r.body);
  const sql=(await db.query(`SELECT v.id,v.status,v.started_at,v.ended_at,s.ends_at,s.booked_count,r.author_id,(SELECT count(*)::int FROM clinical_schema.result_edit_revisions rr WHERE rr.result_id=r.id) revisions FROM clinical_schema.visits v JOIN clinic_schema.appointment_slots s ON s.id=v.slot_id JOIN clinical_schema.visit_results r ON r.visit_id=v.id WHERE v.id=$1`,[visit])).rows[0];expect(sql.started_at).toBeTruthy();expect(sql.ended_at.getTime()).toBeLessThan(sql.ends_at.getTime());expect(sql.booked_count).toBe(1);expect(sql.author_id).toBe(I.a);expect(sql.revisions).toBe(3);
  const publishKey=randomUUID();r=await resultCall(visit,'b',pb,`/${result}/publish`,'post',undefined,3,publishKey);expect(r.status).toBe(200);accepted.push('separate_publication');
  const expired=(await db.query(`INSERT INTO clinical_schema.patient_attestations(appointment_id,pet_id,actor_id,assignment_generation,created_at,expires_at) VALUES($1,$2,$3,2,clock_timestamp()-interval '1 hour',clock_timestamp()-interval '30 minutes') RETURNING id`,[f.appointment,I.pet,I.b])).rows[0];
  const expiredProof={...pb,attestationId:expired.id};
  expect((await resultCall(visit,'b',expiredProof,`/${result}/publish`,'post',undefined,3,publishKey)).status).toBe(200);
  expect((await resultCall(visit,'b',expiredProof,`/${result}/amendments`,'post',{content:'SYNTHETIC expired proof must not mutate'})).status).toBe(404);accepted.push('publication_replay_after_proof_expiry');
  const diaryAfter=await ownerDiary();expect(diaryAfter.status).toBe(200);expect(JSON.stringify(diaryAfter.body)).toContain(result);accepted.push('owner_published_only');
  expect((await db.query(`SELECT count(*)::int count FROM clinical_schema.visits WHERE appointment_id=$1`,[f.appointment])).rows[0].count).toBe(1);
  // Different interval, same global identity: unfinished actual encounter, not planned overlap, blocks admission.
  const g=await fixture('25 minutes','40 minutes');r=await command(g.appointment,'admin',{action:'assign',linkId:I.linkA,reason:'Synthetic future assignment'},0);expect(r.status).toBe(200);const pg=await proof(g.appointment,'a',1);expect((await command(g.appointment,'a',{action:'start',patientProof:pg},1)).status).toBe(409);accepted.push('future_start_denied');
  const no=await fixture('-60 minutes','-45 minutes');
  const noShow=await request(app.getHttpServer()).post(`/v1/clinic/${I.clinic}/locations/${I.location}/appointments/${no.appointment}/no-show`).set('Authorization','Bearer '+tokens.admin).set('If-Match','1').set('Idempotency-Key',randomUUID()).set('X-Correlation-ID',randomUUID());expect(noShow.status).toBe(200);expect((await db.query(`SELECT count(*)::int count FROM clinical_schema.visits WHERE appointment_id=$1`,[no.appointment])).rows[0].count).toBe(0);accepted.push('no_show_no_clinical_record');
  const short=await fixture('-1 minute','3 seconds');
  expect((await command(short.appointment,'admin',{action:'assign',linkId:I.linkA,reason:'Synthetic short overrun'},0)).status).toBe(200);
  const ps=await proof(short.appointment,'a',1),sk=randomUUID(),sb={action:'start',patientProof:ps};
  const simultaneous=await Promise.all([command(short.appointment,'a',sb,1,sk),command(short.appointment,'a',sb,1,sk)]);expect(simultaneous.map(x=>x.status)).toEqual([200,200]);const sv=simultaneous[0].body.visitId;
  expect((await resultCall(sv,'a',ps,'','post',{clinicalSummary:'SYNTHETIC interrupted examination'})).status).toBe(201);
  const next=await fixture('3 seconds','15 minutes');expect((await command(next.appointment,'admin',{action:'assign',linkId:I.linkA,reason:'Synthetic following appointment'},0)).status).toBe(200);
  // Wait for real DB time; never alter clock or historical started timestamps.
  while((await db.query(`SELECT clock_timestamp()<ends_at waiting FROM clinic_schema.appointment_slots WHERE id=$1`,[next.slot])).rows[0].waiting && (await db.query(`SELECT clock_timestamp()<starts_at waiting FROM clinic_schema.appointment_slots WHERE id=$1`,[next.slot])).rows[0].waiting)await new Promise(resolve=>setTimeout(resolve,100));
  const pn=await proof(next.appointment,'a',1);expect((await command(next.appointment,'a',{action:'start',patientProof:pn},1)).status).toBe(409);
  expect((await resultCall(sv,'a',ps,`/${(await db.query('SELECT id FROM clinical_schema.visit_results WHERE visit_id=$1',[sv])).rows[0].id}`,'patch',{clinicalSummary:'SYNTHETIC edited after booked end'},1)).status).toBe(200);
  const incomplete=await command(short.appointment,'a',{action:'incomplete',patientProof:ps,incompleteReason:'CONSULTATION_INTERRUPTED'},1);expect(incomplete.status).toBe(200);expect(incomplete.body.status).toBe('INCOMPLETE');
  const ir=(await db.query('SELECT id FROM clinical_schema.visit_results WHERE visit_id=$1',[sv])).rows[0];expect((await resultCall(sv,'a',ps,`/${ir.id}/publish`,'post',undefined,2)).status).toBe(409);
  const preserved=(await db.query(`SELECT v.status,v.completed_at,v.ended_at,s.booked_count,h.state FROM clinical_schema.visits v JOIN clinic_schema.appointment_slots s ON s.id=v.slot_id JOIN booking_schema.booking_holds h ON h.id=v.booking_hold_id WHERE v.id=$1`,[sv])).rows[0];expect(preserved.completed_at).toBeNull();expect(preserved.ended_at).toBeTruthy();expect(preserved.booked_count).toBe(1);expect(preserved.state).toBe('CONFIRMED');accepted.push('concurrent_start_single_visit','overrun_edit_and_second_start_denied','incomplete_preserves_draft_occupancy_blocks_publish');
  const ns=await command(next.appointment,'a',{action:'start',patientProof:pn},1);expect(ns.status).toBe(200);const nv=ns.body.visitId;
  expect((await command(next.appointment,'a',{action:'complete',patientProof:pn},1)).status).toBe(200);
  const tr=await command(next.appointment,'admin',{action:'transfer',kind:'DOCUMENT_DELEGATION',linkId:I.linkB,reason:'Synthetic completed document delegation'},1);expect(tr.status).toBe(200);
  expect((await command(next.appointment,'b',{action:'accept',transferId:tr.body.transferId,petId:I.pet},1)).status).toBe(200);
  await db.query(`UPDATE clinic_schema.employee_location_memberships SET active=false,revoked_at=clock_timestamp() WHERE employee_id=$1 AND clinic_location_id=$2`,[I.a,I.location]);
  const delegated=await request(app.getHttpServer()).get(`/v1/clinic/${I.clinic}/locations/${I.location}/vet/visits/${next.hold}`).set('Authorization','Bearer '+tokens.b);expect(delegated.status).toBe(200);
  expect((await request(app.getHttpServer()).get(`/v1/clinic/visits/${nv}/results`).set('Authorization','Bearer '+tokens.a)).status).toBe(403);
  const pd=await proof(next.appointment,'b',2);expect((await resultCall(nv,'b',pd,'','post',{clinicalSummary:'SYNTHETIC delegated documentation'})).status).toBe(201);accepted.push('delegate_independent_of_original_revoked_membership');
  const browser=await fixture('-1 minute','45 minutes');
  writeFileSync(resolve('../dev/clinical-workflow-01/fixture.json'),JSON.stringify({database:new URL(config.databaseUrl).pathname.slice(1),ids:I,tokens,browser,environment:'test',syntheticMarker:'CLINICAL_WORKFLOW_01_SYNTHETIC'},null,2),{mode:0o600});
  writeFileSync(resolve('../docs/product/evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/api-integration.json'),JSON.stringify({label:'ISOLATED_BACKEND_VERIFIED',database:new URL(config.databaseUrl).pathname.slice(1),scenarios:accepted,fixture:{...I,...f,visit,result},sql:{...sql},notVerified:['browser','real_clinical_validation','D04.2','production']},null,2));
 });
 it('negative authority and competing commands preserve transaction and patient invariants',async()=>{
  const cases:string[]=[];const f=await fixture('-2 minutes','20 minutes');
  expect((await command(f.appointment,'owner',{action:'assign',linkId:I.linkA,reason:'Synthetic wrong role'},0)).status).toBe(403);
  expect((await command(f.appointment,'a',{action:'attest',petId:I.pet},1)).status).toBe(404);
  const cross=await request(app.getHttpServer()).post(`/v1/clinic/${I.clinic}/locations/${randomUUID()}/appointments/${f.appointment}/clinical-workflow`).set('Authorization','Bearer '+tokens.admin).set('If-Match','0').set('Idempotency-Key',randomUUID()).set('X-Correlation-ID',randomUUID()).send({action:'assign',linkId:I.linkA,reason:'Synthetic cross scope'});expect([403,404]).toContain(cross.status);cases.push('wrong_role_unassigned_cross_scope_denied');
  const assignment=await Promise.all(['A','B'].map(k=>command(f.appointment,'admin',{action:'assign',linkId:I['link'+k],reason:'Synthetic concurrent assignment '+k},0)));expect(assignment.map(x=>x.status).sort()).toEqual([200,409]);
  const first=assignment[0].status===200?'a':'b',next=first==='a'?'b':'a',link=I['link'+next.toUpperCase()];
  const oldProof=await proof(f.appointment,first,1);expect((await command(f.appointment,'admin',{action:'assign',linkId:link,reason:'Synthetic prestart reassignment'},1)).status).toBe(200);
  expect((await command(f.appointment,first,{action:'start',patientProof:oldProof},1)).status).toBe(404);const p=await proof(f.appointment,next,2);cases.push('concurrent_assignment_and_prestart_reassignment');
  const overlap=await fixture('-1 minute','19 minutes');expect((await command(overlap.appointment,'admin',{action:'assign',linkId:link,reason:'Synthetic overlap'},0)).status).toBe(409);
  const out=await fixture('9 hours','10 hours');expect((await command(out.appointment,'admin',{action:'assign',linkId:I.linkC,reason:'Synthetic no published shift'},0)).status).toBe(409);cases.push('overlap_out_of_shift_denied');
  const starts=await Promise.all([command(f.appointment,next,{action:'start',patientProof:p},2),command(f.appointment,next,{action:'start',patientProof:p},2)]);expect(starts.map(x=>x.status).sort()).toEqual([200,409]);const visit=starts.find(x=>x.status===200)!.body.visitId;expect((await db.query('SELECT count(*)::int n FROM clinical_schema.visits WHERE appointment_id=$1',[f.appointment])).rows[0].n).toBe(1);
  const noShow=()=>request(app.getHttpServer()).post(`/v1/clinic/${I.clinic}/locations/${I.location}/appointments/${f.appointment}/no-show`).set('Authorization','Bearer '+tokens.admin).set('If-Match','1').set('Idempotency-Key',randomUUID()).set('X-Correlation-ID',randomUUID()).send({});expect([409,422]).toContain((await noShow()).status);
  const cancel=await request(app.getHttpServer()).post(`/v1/clinic/${I.clinic}/locations/${I.location}/appointments/${f.appointment}/cancel`).set('Authorization','Bearer '+tokens.admin).set('If-Match','1').set('Idempotency-Key',randomUUID()).set('X-Correlation-ID',randomUUID()).send({reasonText:'Synthetic started cancellation denied'});expect([409,422]).toContain(cancel.status);
  const terminals=await Promise.all([command(f.appointment,next,{action:'complete',patientProof:p},1),command(f.appointment,next,{action:'incomplete',patientProof:p,incompleteReason:'OWNER_LEFT_EARLY'},1)]);expect(terminals.map(x=>x.status).sort()).toEqual([200,409]);cases.push('start_start_and_complete_incomplete_races','started_cancel_no_show_denied');
  const h=await fixture('-1 minute','18 minutes');expect((await command(h.appointment,'admin',{action:'assign',linkId:I.linkC,reason:'Synthetic handoff race'},0)).status).toBe(200);const pc=await proof(h.appointment,'c',1);const started=await command(h.appointment,'c',{action:'start',patientProof:pc},1);expect(started.status).toBe(200);const hv=started.body.visitId;
  const created=await resultCall(hv,'c',pc,'','post',{clinicalSummary:'SYNTHETIC handoff competing editor'});expect(created.status).toBe(201);const rid=created.body.id;
  const transfer=await command(h.appointment,'admin',{action:'transfer',kind:'HANDOFF',linkId:I['link'+first.toUpperCase()],reason:'Synthetic acknowledged race'},1);expect(transfer.status).toBe(200);
  await db.query("UPDATE clinic_schema.employee_location_memberships SET role='CLINIC_RECEPTIONIST' WHERE employee_id=$1 AND clinic_location_id=$2",[I.admin,I.location]);
  expect((await command(h.appointment,'admin',{action:'transfer',kind:'HANDOFF',linkId:I['link'+first.toUpperCase()],reason:'Synthetic stale admin downgrade'},1)).status).toBe(404);
  expect((await command(h.appointment,'admin',{action:'cancel-transfer',transferId:transfer.body.transferId,reason:'Synthetic stale admin downgrade'},1)).status).toBe(404);
  await db.query("UPDATE clinic_schema.employee_location_memberships SET role='CLINIC_ADMIN' WHERE employee_id=$1 AND clinic_location_id=$2",[I.admin,I.location]);cases.push('stale_admin_jwt_downgrade_denies_transfer_and_cancellation');
  const competing=await Promise.all([command(h.appointment,first,{action:'accept',transferId:transfer.body.transferId,petId:I.pet},1),resultCall(hv,'c',pc,`/${rid}`,'patch',{clinicalSummary:'SYNTHETIC editor racing acceptance'},1)]);expect(competing[0].status).toBe(200);expect([200,404]).toContain(competing[1].status);
  expect((await resultCall(hv,'c',pc,`/${rid}`,'patch',{clinicalSummary:'SYNTHETIC stale writer after acceptance'},1)).status).toBe(404);
  const received=await proof(h.appointment,first,2);const current=(await db.query('SELECT version FROM clinical_schema.visit_results WHERE id=$1',[rid])).rows[0].version;expect((await resultCall(hv,first,received,`/${rid}/publish`,'post',undefined,current)).status).toBe(409);
  expect((await command(h.appointment,first,{action:'complete',patientProof:received},2)).status).toBe(200);
  await db.query(`UPDATE clinic_schema.employee_location_memberships SET active=false,revoked_at=clock_timestamp() WHERE employee_id=$1 AND clinic_location_id=$2`,[I[first],I.location]);expect([403,404]).toContain((await resultCall(hv,first,received,`/${rid}/publish`,'post',undefined,current)).status);
  expect((await db.query('SELECT status,author_id FROM clinical_schema.visit_results WHERE id=$1',[rid])).rows[0]).toEqual({status:'DRAFT',author_id:I.c});expect((await db.query('SELECT count(*)::int n FROM clinical_schema.diary_entries WHERE source_result_id=$1',[rid])).rows[0].n).toBe(0);cases.push('handoff_edit_race_preserves_author','revoked_publication_denied_no_diary');
  await expect(db.query('UPDATE clinical_schema.visits SET pet_id=$2 WHERE id=$1',[hv,randomUUID()])).rejects.toMatchObject({code:'23514'});
  await expect(db.query('DELETE FROM clinical_schema.assignment_history WHERE appointment_id=$1',[h.appointment])).rejects.toMatchObject({code:'23514'});cases.push('immutable_patient_binding_and_history');
  const late=await fixture('-100 minutes','-90 minutes');expect((await command(late.appointment,'admin',{action:'assign',linkId:I.linkC,reason:'Synthetic late start test'},0)).status).toBe(200);const pl=await proof(late.appointment,'c',1);expect((await command(late.appointment,'c',{action:'start',patientProof:pl},1)).status).toBe(409);cases.push('late_start_denied');
  const tasks=await request(app.getHttpServer()).get(`/v1/clinic/${I.clinic}/locations/${I.location}/clinical-tasks`).set('Authorization','Bearer '+tokens.admin);expect(tasks.status).toBe(200);expect(tasks.body.some((t:any)=>t.kind==='UNPUBLISHED')).toBe(true);expect(JSON.stringify(tasks.body)).not.toContain('clinicalSummary');cases.push('administrative_oversight_metadata_only');
  const boundary=await fixture('-1 minute','1 second');expect((await command(boundary.appointment,'admin',{action:'assign',linkId:I.linkC,reason:'Synthetic no show start boundary'},0)).status).toBe(200);const bp=await proof(boundary.appointment,'c',1);
  const br=await Promise.all([command(boundary.appointment,'c',{action:'start',patientProof:bp},1),request(app.getHttpServer()).post(`/v1/clinic/${I.clinic}/locations/${I.location}/appointments/${boundary.appointment}/no-show`).set('Authorization','Bearer '+tokens.admin).set('If-Match','1').set('Idempotency-Key',randomUUID()).set('X-Correlation-ID',randomUUID()).send({})]);expect(br.filter(x=>x.status===200).length).toBeLessThanOrEqual(1);expect(br.every(x=>[200,404,409,422].includes(x.status))).toBe(true);cases.push('start_no_show_race_mutually_exclusive');
  while((await db.query('SELECT clock_timestamp()<ends_at waiting FROM clinic_schema.appointment_slots WHERE id=$1',[boundary.slot])).rows[0].waiting)await new Promise(resolve=>setTimeout(resolve,20));
  if(br[0].status===200)expect((await command(boundary.appointment,'c',{action:'incomplete',patientProof:bp,incompleteReason:'CONSULTATION_INTERRUPTED'},1)).status).toBe(200);
  const race=await fixture('0 seconds','12 minutes');expect((await command(race.appointment,'admin',{action:'assign',linkId:I.linkC,reason:'Synthetic start cancel race'},0)).status).toBe(200);const rp=await proof(race.appointment,'c',1);
  const cancelled=request(app.getHttpServer()).post(`/v1/clinic/${I.clinic}/locations/${I.location}/appointments/${race.appointment}/cancel`).set('Authorization','Bearer '+tokens.admin).set('If-Match','1').set('Idempotency-Key',randomUUID()).set('X-Correlation-ID',randomUUID()).send({reasonText:'Synthetic concurrent cancel'});
  const cr=await Promise.all([command(race.appointment,'c',{action:'start',patientProof:rp},1),cancelled]);expect(cr.filter(x=>x.status===200)).toHaveLength(1);expect(cr.every(x=>[200,403,404,409,422].includes(x.status))).toBe(true);
  if(cr[0].status===200){expect((await command(race.appointment,'c',{action:'incomplete',patientProof:rp,incompleteReason:'CONSULTATION_INTERRUPTED'},1)).status).toBe(200);}
  const binding=(await db.query(`SELECT h.state,s.booked_count,(SELECT count(*)::int FROM clinical_schema.visits WHERE appointment_id=$1) visits FROM booking_schema.booking_holds h JOIN clinic_schema.appointment_slots s ON s.id=h.slot_id WHERE h.id=$2`,[race.appointment,race.hold])).rows[0];expect(binding.booked_count).toBe(binding.visits?1:0);cases.push('start_cancel_race_serializes_capacity');
  const cancelling=await fixture('2 hours','150 minutes');const ac=await Promise.all([command(cancelling.appointment,'admin',{action:'assign',linkId:I.linkC,reason:'Synthetic assign cancellation race'},0),request(app.getHttpServer()).post(`/v1/clinic/${I.clinic}/locations/${I.location}/appointments/${cancelling.appointment}/cancel`).set('Authorization','Bearer '+tokens.admin).set('If-Match','1').set('Idempotency-Key',randomUUID()).set('X-Correlation-ID',randomUUID()).send({reasonText:'Synthetic assignment cancellation'})]);expect(ac[1].status).toBe(200);expect([200,409]).toContain(ac[0].status);expect((await db.query('SELECT active FROM clinical_schema.appointment_assignments WHERE appointment_id=$1',[cancelling.appointment])).rows[0]?.active??false).toBe(false);cases.push('assign_cancel_invalidates_reservation');
  // The same authenticated clinician represented in another catalogue/location remains one global identity.
  const otherLoc=randomUUID(),otherStaff=randomUUID(),otherDoc=randomUUID(),otherLink=randomUUID(),otherSlot=randomUUID(),otherHold=randomUUID(),otherAppointment=randomUUID();
  await db.withTransaction(async c=>{
   await c.query(`INSERT INTO clinic_schema.clinic_locations(id,clinic_id,address) VALUES($1,$2,'Synthetic second location')`,[otherLoc,I.clinic]);
   await c.query(`INSERT INTO clinic_schema.employee_location_memberships(employee_id,clinic_location_id,role) VALUES($1,$2,'CLINIC_VETERINARIAN'),($3,$2,'CLINIC_ADMIN')`,[I[next],otherLoc,I.admin]);
   await c.query(`INSERT INTO clinic_schema.clinic_staff(id,clinic_location_id,code,display_name) VALUES($1,$2,'SYNTHETIC_GLOBAL','Synthetic same clinician second location')`,[otherStaff,otherLoc]);
   await c.query(`INSERT INTO catalog_schema.doctors(id,clinic_location_id,full_name,specialty_id) VALUES($1,$2,'Synthetic duplicate catalogue identity',$3)`,[otherDoc,otherLoc,I.specialty]);
   await c.query(`INSERT INTO clinical_schema.doctor_identity_links(id,user_id,staff_id,doctor_id,location_id,verified_by,verification_source) VALUES($1,$2,$3,$4,$5,$6,'SYNTHETIC_FIXTURE')`,[otherLink,I[next],otherStaff,otherDoc,otherLoc,I.admin]);
   await c.query(`INSERT INTO clinic_schema.appointment_slots(id,clinic_location_id,starts_at,ends_at,capacity,booked_count,state) VALUES($1,$2,clock_timestamp()-interval '1 minute',clock_timestamp()+interval '15 minutes',1,1,'OPEN')`,[otherSlot,otherLoc]);
   await c.query(`INSERT INTO booking_schema.booking_holds(id,slot_id,owner_id,pet_id,state,expires_at) VALUES($1,$2,$3,$4,'CONFIRMED',clock_timestamp()+interval '1 hour')`,[otherHold,otherSlot,I.owner,I.pet]);
   await c.query(`INSERT INTO booking_schema.appointments(id,hold_id,owner_id,pet_id,clinic_location_id,slot_id,status,lifecycle_state) VALUES($1,$2,$3,$4,$5,$6,'CONFIRMED','CONFIRMED')`,[otherAppointment,otherHold,I.owner,I.pet,otherLoc,otherSlot]);
  });
  await expect(db.query(`INSERT INTO clinical_schema.appointment_assignments(appointment_id,link_id,user_id,location_id,planned_start,planned_end,generation) SELECT $1,$2,$3,$4,starts_at,ends_at,1 FROM clinic_schema.appointment_slots WHERE id=$5`,[otherAppointment,otherLink,I[next],otherLoc,otherSlot])).rejects.toMatchObject({code:'23P01'});cases.push('database_excludes_same_user_across_catalogue_locations');
  // Persisted target policy still blocks old writers when new admission is switched off.
  await db.query('UPDATE clinic_schema.employee_location_memberships SET active=true,revoked_at=NULL WHERE employee_id=$1 AND clinic_location_id=$2',[I[first],I.location]);
  const prior=process.env.CLINICAL_WORKFLOW_01;process.env.CLINICAL_WORKFLOW_01='false';try{
   expect((await request(app.getHttpServer()).get(`/v1/clinic/visits/${hv}/results`).set('Authorization','Bearer '+tokens[first])).status).toBe(200);
   expect((await request(app.getHttpServer()).post(`/v1/clinic/booking-holds/${late.hold}/complete`).set('Authorization','Bearer '+tokens.c).set('X-Correlation-ID',randomUUID()).send({summary:'SYNTHETIC disabled target legacy bypass'})).status).toBe(409);
expect((await command(late.appointment,'c',{action:'start',patientProof:pl},1)).status).toBe(404);expect((await resultCall(hv,'c',pc,`/${rid}`,'patch',{clinicalSummary:'SYNTHETIC disabled admission bypass'},current)).status).toBe(404);}finally{process.env.CLINICAL_WORKFLOW_01=prior;}cases.push('disabled_admission_no_legacy_fallback');
  writeFileSync(resolve('../docs/product/evidence/CLINICAL-WORKFLOW-IMPLEMENTATION-01/safety-matrix.json'),JSON.stringify({label:'ISOLATED_BACKEND_VERIFIED',database:new URL(config.databaseUrl).pathname.slice(1),cases,fixture:{appointment:f.appointment,visit,handoffAppointment:h.appointment,handoffVisit:hv},notVerified:['full clinical containment D04.2','normative G01']},null,2));
 });

});
