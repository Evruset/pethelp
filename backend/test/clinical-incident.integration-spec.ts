import 'reflect-metadata';
import {NestFactory} from '@nestjs/core';
import type {INestApplication} from '@nestjs/common';
import {JwtService} from '@nestjs/jwt';
import {randomUUID} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import supertest from 'supertest';
const requests=new Set<supertest.Test>();
function request(server:Parameters<typeof supertest>[0]){const agent=supertest(server);return new Proxy(agent,{get(target,key){const value=Reflect.get(target,key);if(typeof value!=='function')return value;return (...args:unknown[])=>{const test=value.apply(target,args) as supertest.Test;test.timeout({response:5000,deadline:10000});requests.add(test);test.on('end',()=>requests.delete(test));return test;};}});}
import {NestRoot} from '../src/nest-root-full';
import {DatabaseService} from '../src/database/database.service';
import {config} from '../src/config';
import {BookingErrorFilter} from '../src/common/booking-error.filter';
import {AppointmentMedicalSharingService} from '../src/booking-core/appointment-medical-sharing.service';
import {Role} from '../src/auth/auth.types';

jest.setTimeout(90000);
const I=Object.fromEntries(['owner','admin','a','b','c','clinic','location','pet','service','specialty','staffA','staffB','doctorA','doctorB','linkA','linkB','staffC','doctorC','linkC'].map(k=>[k,randomUUID()]));
describe('CLINICAL_SAFETY_01A real PostgreSQL + HTTP (synthetic only)',()=>{
 let app:INestApplication,db:DatabaseService,jwt:JwtService;const tokens:Record<string,string>={};const accepted:string[]=[];
 const evidence:any[]=[];const tasks=new Set<Promise<any>>();const barriers=new Set<ReturnType<typeof barrier>>();let waits:any[]=[];
 const start=(test:supertest.Test)=>{const task=test.then(r=>r);tasks.add(task);void task.then(()=>tasks.delete(task),()=>tasks.delete(task));return task;};
 const saveEvidence=()=>{if(process.env.CLINICAL_SAFETY_INTEGRATION_01==='true'&&process.env.CLINICAL_INTEGRATION_EVIDENCE)writeFileSync(process.env.CLINICAL_INTEGRATION_EVIDENCE,JSON.stringify({stage:'CLINICAL-SAFETY-01A-INTEGRATION-01',database:new URL(config.databaseUrl).pathname.slice(1),cases:evidence},null,2));};
 const record=(name:string,fixture:any,detail:any)=>{evidence.push({name,fixture:{appointment:fixture.appointment,visit:fixture.visit,result:fixture.result},actor:{owner:I.owner,veterinarian:I.a,role:'CLINIC_VETERINARIAN',clinic:I.clinic,location:I.location},waits:[...waits],...detail});saveEvidence();};
 beforeAll(async()=>{
  const u=new URL(config.databaseUrl);if(process.env.NODE_ENV!=='test'||process.env.CLINICAL_WORKFLOW_TEST_MARKER!=='CLINICAL_WORKFLOW_01_SYNTHETIC'||u.hostname!=='127.0.0.1'||!/^\/clinical_workflow_01_[a-f0-9]{32}$/.test(u.pathname))throw Error('FRESH_DISPOSABLE_SYNTHETIC_DATABASE_REQUIRED');
  app=await NestFactory.create(NestRoot,{logger:false});app.useGlobalFilters(new BookingErrorFilter());await app.init();await app.listen(0,'127.0.0.1');db=app.get(DatabaseService);jwt=app.get(JwtService);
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
   await c.query(`INSERT INTO clinical_schema.incident_environment(singleton,synthetic_marker) VALUES(true,'CLINICAL_SAFETY_01A_SYNTHETIC')`);
   // Admission is granted only to this fresh disposable verification database; no external cohort is enabled.
   await c.query(`INSERT INTO clinical_schema.workflow_environment(singleton,synthetic_marker,admission_ready) VALUES(true,'CLINICAL_WORKFLOW_01_SYNTHETIC',true)`);
  });
  for(const [key,role] of [['owner',Role.OWNER],['admin',Role.CLINIC_ADMIN],['a',Role.CLINIC_VETERINARIAN],['b',Role.CLINIC_VETERINARIAN],['c',Role.CLINIC_VETERINARIAN]] as const)tokens[key]=await jwt.signAsync({sub:I[key],roles:[role],clinicIds:role===Role.OWNER?[]:[I.clinic],locationIds:role===Role.OWNER?[]:[I.location]},{secret:config.jwtSecret,issuer:config.jwtIssuer,audience:config.jwtAudience});
 });
 afterEach(async()=>{for(const b of barriers)b.release();await Promise.allSettled([...tasks]);for(const b of barriers)b.restore();barriers.clear();waits=[];expect(requests.size).toBe(0);});
 afterAll(async()=>{
  let active:any[]=[];const server=app?.getHttpServer();
  try{for(const b of barriers)b.release();await Promise.allSettled([...tasks]);for(const b of barriers)b.restore();for(const test of requests)test.abort();requests.clear();if(db)active=(await db.query(`SELECT pid,state FROM pg_stat_activity WHERE datname=current_database() AND pid<>pg_backend_pid() AND state LIKE '%transaction%'`)).rows;}
  finally{await app?.close();}
  expect(active).toEqual([]);expect(server?.listening).toBe(false);expect((db.pool as any).ended).toBe(true);evidence.push({name:'I12 lifecycle',activeTransactionsBeforeClose:active.length,pendingTasks:tasks.size,pendingRequests:requests.size,httpListening:server?.listening,poolEnded:(db.pool as any).ended});saveEvidence();
 });
 function command(appointment:string,who:string,body:Record<string,unknown>,version:number,key=randomUUID()){return request(app.getHttpServer()).post(`/v1/clinic/${I.clinic}/locations/${I.location}/appointments/${appointment}/clinical-workflow`).set('Authorization','Bearer '+tokens[who]).set('If-Match',String(version)).set('Idempotency-Key',key).set('X-Correlation-ID',randomUUID()).send(body);}
 const proof=async(id:string,who:string,generation:number)=>{const r=await command(id,who,{action:'attest',petId:I.pet},generation);expect(r.status).toBe(200);return{petId:r.body.petId,attestationId:r.body.attestationId,assignmentGeneration:r.body.assignmentGeneration};};
 const resultCall=(visit:string,who:string,p:unknown,path='',method:'post'|'patch'='post',body?:unknown,version?:number,key=randomUUID())=>{const r=request(app.getHttpServer())[method](`/v1/clinic/visits/${visit}/results${path}`).set('Authorization','Bearer '+tokens[who]).set('Idempotency-Key',key).set('X-Correlation-ID',randomUUID());if(p!==undefined)r.set('X-Patient-Proof',JSON.stringify(p));if(version)r.set('If-Match',String(version));return body?r.send(body):r;};
 async function fixture(offsetStart:string,offsetEnd:string){const slot=randomUUID(),hold=randomUUID(),appointment=randomUUID();await db.withTransaction(async c=>{
   await c.query(`INSERT INTO clinic_schema.appointment_slots(id,clinic_location_id,service_id,starts_at,ends_at,capacity,booked_count,state) VALUES($1,$2,$3,clock_timestamp()+$4::interval,clock_timestamp()+$5::interval,1,1,'OPEN')`,[slot,I.location,I.service,offsetStart,offsetEnd]);
   await c.query(`INSERT INTO booking_schema.booking_holds(id,slot_id,owner_id,pet_id,state,expires_at) VALUES($1,$2,$3,$4,'CONFIRMED',clock_timestamp()+interval '2 hours')`,[hold,slot,I.owner,I.pet]);
   await c.query(`INSERT INTO booking_schema.appointments(id,hold_id,owner_id,pet_id,clinic_location_id,slot_id,status,lifecycle_state) VALUES($1,$2,$3,$4,$5,$6,'CONFIRMED','CONFIRMED')`,[appointment,hold,I.owner,I.pet,I.location,slot]);
  });return{slot,hold,appointment};}

 const incident=(visit:string,who:string,action='REPORT',gen=0,key=randomUUID(),incidentId?:string,version=0)=>request(app.getHttpServer()).post(`/v1/clinic/${I.clinic}/locations/${I.location}/visits/${visit}/clinical-incidents`).set('Authorization','Bearer '+tokens[who]).set('If-Match',String(version)).set('Idempotency-Key',key).set('X-Correlation-ID',randomUUID()).send({action,expectedGeneration:gen,reasonCode:'SUSPECTED_PATIENT_MISMATCH',...(incidentId?{incidentId}:{})});
 const diary=()=>request(app.getHttpServer()).get(`/v1/owner/pets/${I.pet}/diary`).set('Authorization','Bearer '+tokens.owner);
 const read=(visit:string)=>request(app.getHttpServer()).get(`/v1/clinic/visits/${visit}/results`).set('Authorization','Bearer '+tokens.a);
 async function grant(visit:string){for(const capability of ['clinical.incident.report','clinical.incident.restrict','clinical.incident.read-metadata'])await db.query(`INSERT INTO clinical_schema.incident_capability_grants(employee_id,source_visit_id,clinic_id,location_id,granted_role,capability,verification_source,expires_at) VALUES($1,$2,$3,$4,'CLINIC_VETERINARIAN',$5,'SYNTHETIC_FIXTURE',clock_timestamp()+interval '2 hours')`,[I.a,visit,I.clinic,I.location,capability]);}
 async function encounter(published=true,who='a'){const f=await fixture('-5 minutes','20 minutes');expect((await command(f.appointment,'admin',{action:'assign',linkId:I['link'+who.toUpperCase()],reason:'Synthetic containment fixture'},0)).status).toBe(200);const p=await proof(f.appointment,who,1);const start=await command(f.appointment,who,{action:'start',patientProof:p},1);expect(start.status).toBe(200);const visit=start.body.visitId;
 const key=randomUUID(),body={clinicalSummary:'SYNTHETIC CONTENT '+visit};const draft=await resultCall(visit,who,p,'','post',body,undefined,key);expect(draft.status).toBe(201);await grant(visit);
 if(published){expect((await command(f.appointment,who,{action:'complete',patientProof:p},1)).status).toBe(200);expect((await resultCall(visit,who,p,`/${draft.body.id}/publish`,'post',undefined,1)).status).toBe(200);}
 return{...f,visit,p,key,body,result:draft.body.id};}
 it('records report separately; gates target reads, content replays and both diary projections without altering source',async()=>{
 const unaffected=await encounter(true,'b');const f=await encounter();
 expect((await incident(f.visit,'admin')).status).toBe(403);
 const key=randomUUID(),report=await incident(f.visit,'a','REPORT',0,key);expect(report.status).toBe(200);expect(report.body.outcome).toBe('REPORT_RECORDED');expect(report.body.restricted).toBe(false);
 expect((await incident(f.visit,'a','REPORT',0,key)).body).toEqual(report.body);
 expect((await incident(f.visit,'a','REPORT_AND_RESTRICT',0,key)).status).toBe(409);
 expect((await read(f.visit)).status).toBe(200);expect(JSON.stringify((await diary()).body)).toContain(f.result);
 const before=(await db.query(`SELECT row_to_json(r)::text snapshot FROM clinical_schema.visit_results r WHERE id=$1`,[f.result])).rows[0].snapshot;
 const restriction=await incident(f.visit,'a','RESTRICT',0,randomUUID(),report.body.incidentId,1);expect(restriction.status).toBe(200);expect(restriction.body.outcome).toBe('RESTRICTION_APPLIED');expect(restriction.body.restrictionGeneration).toBe(1);
 expect((await read(f.visit)).status).toBe(404);
 expect((await resultCall(f.visit,'a',f.p,'','post',f.body,undefined,f.key)).status).toBe(404);
 expect((await resultCall(f.visit,'a',f.p,`/${f.result}`,'patch',{clinicalSummary:'denied'},1)).status).toBe(404);
 expect((await resultCall(f.visit,'a',f.p,`/${f.result}/amendments`,'post',{content:'denied'})).status).toBe(404);
 const d=await diary();expect(d.status).toBe(200);expect(d.body.restrictedClinicalContent).toBe(true);expect(JSON.stringify(d.body)).not.toContain(f.result);expect(JSON.stringify(d.body)).not.toContain(f.visit);expect(JSON.stringify(d.body)).toContain(unaffected.result);
 expect((await db.query(`SELECT row_to_json(r)::text snapshot FROM clinical_schema.visit_results r WHERE id=$1`,[f.result])).rows[0].snapshot).toBe(before);
 await db.query(`UPDATE clinical_schema.incident_capability_grants SET active=false WHERE source_visit_id=$1`,[f.visit]);expect((await incident(f.visit,'a','REPORT',0,key)).status).toBe(403);
 });
 it('freezes an in-progress encounter without inventing a terminal state; persists denial with feature flags off',async()=>{
 const f=await encounter(false,'c');const r=await incident(f.visit,'a','REPORT_AND_RESTRICT');expect(r.status).toBe(200);expect(r.body.outcome).toBe('RESTRICTION_APPLIED');
 expect((await command(f.appointment,'c',{action:'complete',patientProof:f.p},1)).status).toBe(409);
 expect((await command(f.appointment,'admin',{action:'transfer',kind:'HANDOFF',linkId:I.linkB,reason:'Must remain frozen'},1)).status).toBe(409);
 expect((await db.query('SELECT status FROM clinical_schema.visits WHERE id=$1',[f.visit])).rows[0].status).toBe('IN_PROGRESS');
 const old=process.env.CLINICAL_WORKFLOW_01;process.env.CLINICAL_WORKFLOW_01='false';try{expect((await read(f.visit)).status).toBe(404);}finally{process.env.CLINICAL_WORKFLOW_01=old;}
 });
 // Legacy fixtures retain their historical policy; target fixtures above use real workflow commands.
 async function legacy(){const f=await fixture('-90 minutes','-60 minutes');const visit=randomUUID(),result=randomUUID();await db.withTransaction(async c=>{
 await c.query(`UPDATE booking_schema.booking_holds SET state='COMPLETED' WHERE id=$1`,[f.hold]);
 await c.query(`UPDATE booking_schema.appointments SET status='COMPLETED',lifecycle_state=NULL WHERE id=$1`,[f.appointment]);
 await c.query(`INSERT INTO clinical_schema.visits(id,appointment_id,booking_hold_id,owner_id,pet_id,clinic_id,location_id,slot_id,completed_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,[visit,f.appointment,f.hold,I.owner,I.pet,I.clinic,I.location,f.slot,I.a]);
 await c.query(`INSERT INTO clinical_schema.visit_results(id,visit_id,owner_id,pet_id,clinic_id,location_id,author_id,clinical_summary,idempotency_key,status,published_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'PUBLISHED',clock_timestamp())`,[result,visit,I.owner,I.pet,I.clinic,I.location,I.a,'SYNTHETIC legacy '+visit,randomUUID()]);
 await c.query(`INSERT INTO clinical_schema.diary_entries(owner_id,pet_id,visit_id,source_result_id,occurred_at) VALUES($1,$2,$3,$4,clock_timestamp())`,[I.owner,I.pet,visit,result]);
 });await grant(visit);return{...f,visit,result};}
 const ownerShare=(id:string)=>`/v1/owner/appointments/${id}/medical-shares`;
 const clinicShare=(id:string)=>`/v1/clinic/appointments/${id}/medical-shares`;
 function sharePost(id:string,body:Record<string,unknown>,key=randomUUID()){return request(app.getHttpServer()).post(ownerShare(id)).set('Authorization','Bearer '+tokens.owner).set('Idempotency-Key',key).set('X-Correlation-ID',randomUUID()).send(body);}
 const deferred=()=>{let resolve!:()=>void;const promise=new Promise<void>(r=>{resolve=r;});return{promise,resolve};};
 // Every observed signal and held transaction has an explicit deadline and disposal.
 function barrier(match:(sql:string)=>boolean){
  const timers=new Set<ReturnType<typeof setTimeout>>(),signals:Array<()=>void>=[];
  const signal=(label:string)=>{let resolve!:()=>void,reject!:(e:Error)=>void;let done=false;const promise=new Promise<void>((yes,no)=>{resolve=yes;reject=no;});void promise.catch(()=>{});const timer=setTimeout(()=>{done=true;timers.delete(timer);reject(Error('SQL_BARRIER_TIMEOUT: '+label));},7000);timers.add(timer);const finish=(error?:Error)=>{if(done)return;done=true;clearTimeout(timer);timers.delete(timer);if(error)reject(error);else resolve();};signals.push(()=>finish(Error('SQL_BARRIER_DISPOSED: '+label)));return{promise,resolve:()=>finish()};};
  const entered=signal('entered'),released=signal('release');let captured=false;const attempts:Array<{sql:string;pid:number}>=[],observers:Array<{match:(sql:string)=>boolean;signal:ReturnType<typeof signal>}>=[];
  const original=db.withTransaction.bind(db);const spy=jest.spyOn(db,'withTransaction').mockImplementation(((work:any,options:any)=>original(async c=>work(new Proxy(c,{get(target,key){if(key==='query')return async(...args:any[])=>{const sql=String(args[0]);attempts.push({sql,pid:(target as any).processID});for(const observer of observers)if(observer.match(sql))observer.signal.resolve();const result=await(target.query as any)(...args);if(!captured&&match(sql)){captured=true;entered.resolve();await released.promise;}return result;};const value=(target as any)[key];return typeof value==='function'?value.bind(target):value;}})),options))as any);
  const b={entered:entered.promise,release:released.resolve,attempts,observe:(predicate:(sql:string)=>boolean)=>{const next=signal('observer');observers.push({match:predicate,signal:next});return next.promise;},restore:()=>{released.resolve();for(const dispose of signals)dispose();for(const timer of timers)clearTimeout(timer);timers.clear();spy.mockRestore();barriers.delete(b);}};barriers.add(b);return b;
 }
 async function waiting(fragment:string){const deadline=Date.now()+3000;while(Date.now()<deadline){const r=await db.query(`SELECT pid,wait_event_type,pg_blocking_pids(pid) blockers FROM pg_stat_activity WHERE datname=current_database() AND pid<>pg_backend_pid() AND wait_event_type='Lock' AND query LIKE $1`,['%'+fragment+'%']);if(r.rows[0]){expect(r.rows[0].blockers.length).toBeGreaterThan(0);waits.push({fragment,...r.rows[0]});return;}await new Promise(r=>setTimeout(r,5));}throw Error('EXPECTED_LOCK_WAIT_NOT_OBSERVED: '+fragment);}
 async function append(f:any,who='a',content='SYNTHETIC independent amendment',key=randomUUID()){
  const previous=process.env.CLINICAL_WORKFLOW_01;if(!f.p)process.env.CLINICAL_WORKFLOW_01='false';try{const r=await resultCall(f.visit,who,f.p,`/${f.result}/amendments`,'post',{content},undefined,key);expect(r.status).toBe(201);return r.body;}finally{process.env.CLINICAL_WORKFLOW_01=previous;}
 }
 const sharedRead=(f:any,type:string,id:string,who='a')=>request(app.getHttpServer()).get(clinicShare(f.appointment)+`/resources/${type}/${id}`).set('Authorization','Bearer '+tokens[who]);
 const catalog=(f:any)=>request(app.getHttpServer()).get(ownerShare(f.appointment)).set('Authorization','Bearer '+tokens.owner);
 const listing=(f:any)=>request(app.getHttpServer()).get(clinicShare(f.appointment)).set('Authorization','Bearer '+tokens.a);
 const revoke=(f:any,id:string,key=randomUUID(),version=1)=>request(app.getHttpServer()).post(ownerShare(f.appointment)+`/${id}/revoke`).set('Authorization','Bearer '+tokens.owner).set('If-Match',String(version)).set('Idempotency-Key',key).set('X-Correlation-ID',randomUUID()).send({});
 const digest=async(visits:string[])=>(await db.query(`SELECT md5(COALESCE((SELECT json_agg(r ORDER BY r.id)::text FROM clinical_schema.visit_results r WHERE visit_id=ANY($1::uuid[])),'')) results,md5(COALESCE((SELECT json_agg(a ORDER BY a.id)::text FROM clinical_schema.visit_result_amendments a WHERE visit_id=ANY($1::uuid[])),'')) amendments,md5(COALESCE((SELECT json_agg(d ORDER BY d.id)::text FROM clinical_schema.diary_entries d WHERE visit_id=ANY($1::uuid[])),'')) diary`,[visits])).rows[0];
 async function restrictionState(f:any){
  const state=(await db.query(`SELECT v.safety_restricted,v.restriction_generation,(SELECT count(*)::int FROM clinical_schema.incident_restrictions i WHERE i.source_visit_id=v.id) restrictions,(SELECT i.incident_id FROM clinical_schema.incident_restrictions i WHERE i.source_visit_id=v.id ORDER BY i.generation DESC LIMIT 1) incident_id,(SELECT json_agg(json_build_object('id',g.id,'capability',g.capability,'active',g.active) ORDER BY g.capability) FROM clinical_schema.incident_capability_grants g WHERE g.source_visit_id=v.id) capability_grants FROM clinical_schema.visits v WHERE v.id=$1`,[f.visit])).rows[0];
  if(state.restrictions){const events=(await db.query(`SELECT (SELECT count(*)::int FROM audit_schema.audit_log WHERE aggregate_id=$1 AND action='clinical.incident.restriction.applied') audit,(SELECT count(*)::int FROM booking_schema.outbox_events WHERE aggregate_id=$1 AND event_type='clinical.incident.restriction.applied') outbox`,[state.incident_id])).rows[0];expect(events).toEqual({audit:1,outbox:1});expect(state.restriction_generation).toBe(1);state.events=events;}return state;
 }
 async function eventCounts(id:string,event:string){const counts=(await db.query(`SELECT (SELECT count(*)::int FROM medical_schema.share_events WHERE share_id=$1 AND event_type=$2) share_events,(SELECT count(*)::int FROM audit_schema.audit_log WHERE aggregate_id=$1 AND action=$2) audit,(SELECT count(*)::int FROM booking_schema.outbox_events WHERE aggregate_id=$1 AND event_type=$2) outbox`,[id,event])).rows[0];return counts;}
 it('I01 I02 coherent canonical pagination filters restricted sources before LIMIT',async()=>{
  await doctor('p');const f=await encounter(true,'p');await doctor('q');const good=await encounter(true,'q');
  const badAmendments=[];for(let i=0;i<203;i++)badAmendments.push(await append(f,'p','SYNTHETIC restricted pagination '+i));const unrelated=await append(good,'q','SYNTHETIC unrelated amendment');
  const coherence=(await db.query(`SELECT count(*)::int amendments,count(d.id)::int diary FROM clinical_schema.visit_result_amendments a LEFT JOIN clinical_schema.diary_entries d ON d.source_amendment_id=a.id AND d.visit_id=a.visit_id AND d.owner_id=a.owner_id AND d.pet_id=a.pet_id WHERE a.visit_id=$1`,[f.visit])).rows[0];expect(coherence).toEqual({amendments:203,diary:203});
  const selected=[{type:'RESULT',id:f.result},{type:'AMENDMENT',id:badAmendments[0].amendmentId},{type:'RESULT',id:good.result},{type:'AMENDMENT',id:unrelated.amendmentId}];const grants=[];
  for(const resources of [[selected[0]],[selected[1]],[selected[2],selected[3]]]){const r=await sharePost(f.appointment,{mode:'SELECTED',resources});expect(r.status).toBe(201);grants.push(r.body);}
  expect((await sharedRead(f,'AMENDMENT',badAmendments[0].amendmentId)).status).toBe(200);const before=await digest([f.visit,good.visit]);const initial=await catalog(f);expect(initial.status).toBe(200);expect(initial.body.resources).toHaveLength(200);expect(initial.body.resourcesTruncated).toBe(true);
  // All203 restricted amendments sort ahead of RESULT regardless of UUID values.
  const unfiltered=(await db.query(`SELECT 'AMENDMENT' type,id::text FROM clinical_schema.visit_result_amendments WHERE owner_id=$1 AND pet_id=$2 UNION ALL SELECT 'RESULT',id::text FROM clinical_schema.visit_results WHERE owner_id=$1 AND pet_id=$2 AND status='PUBLISHED' ORDER BY type,id LIMIT 201`,[I.owner,I.pet])).rows;expect(unfiltered.some(r=>r.id===good.result)).toBe(false);
  const restricted=await incident(f.visit,'a','REPORT_AND_RESTRICT');expect(restricted.status).toBe(200);
  const expected=[selected[3],selected[2]];for(let i=0;i<2;i++){const c=await catalog(f);expect(c.status).toBe(200);expect(c.body.resources).toEqual(expected);expect(c.body.resourcesTruncated).toBe(false);expect(JSON.stringify(c.body)).not.toContain(f.result);expect(JSON.stringify(c.body)).not.toContain(badAmendments[0].amendmentId);expect(JSON.stringify(c.body)).not.toContain('SYNTHETIC restricted pagination');}
  const list=await listing(f);expect(list.status).toBe(200);expect(list.body.resources).toEqual(expected);expect((await sharedRead(f,'RESULT',f.result)).status).toBe(404);expect((await sharedRead(f,'AMENDMENT',badAmendments[0].amendmentId)).status).toBe(404);expect((await sharedRead(f,'RESULT',good.result)).status).toBe(200);expect((await sharedRead(f,'AMENDMENT',unrelated.amendmentId)).status).toBe(200);expect(await digest([f.visit,good.visit])).toEqual(before);
  record('I01 I02',f,{successfulCommands:{amendments:204,grants:3,restriction:1},unrelated:{visit:good.visit,result:good.result,amendment:unrelated.amendmentId},grants:grants.map(g=>({id:g.id,status:g.status})),coherence,boundary:{unfilteredLimit:201,restrictedAmendments:203,beforeCount:200,beforeTruncated:true,afterCount:2,afterTruncated:false},http:{restrict:200,affectedResult:404,independentAmendment:404,unrelatedResult:200,unrelatedAmendment:200},restriction:await restrictionState(f),sourceBefore:before,sourceAfter:await digest([f.visit,good.visit])});
 });
 it('checks current membership, expired grants, source scope, guest/admin boundaries and exactly-once restriction replay',async()=>{
 const f=await legacy(),key=randomUUID();
 await db.query(`UPDATE clinical_schema.incident_capability_grants SET expires_at=clock_timestamp()-interval '1 second' WHERE source_visit_id=$1`,[f.visit]);expect((await incident(f.visit,'a')).status).toBe(403);
 await db.query(`UPDATE clinical_schema.incident_capability_grants SET expires_at=clock_timestamp()+interval '1 hour' WHERE source_visit_id=$1`,[f.visit]);
 await db.query(`UPDATE clinic_schema.employee_location_memberships SET role='CLINIC_RECEPTIONIST' WHERE employee_id=$1`,[I.a]);try{expect((await incident(f.visit,'a')).status).toBe(403);}finally{await db.query(`UPDATE clinic_schema.employee_location_memberships SET role='CLINIC_VETERINARIAN' WHERE employee_id=$1`,[I.a]);}
 const meta=`/v1/clinic/${I.clinic}/locations/${I.location}/visits/${f.visit}/clinical-incidents`;
 expect((await request(app.getHttpServer()).get(meta).set('Authorization','Bearer '+tokens.owner)).status).toBe(403);expect((await request(app.getHttpServer()).get(meta).set('Authorization','Bearer '+tokens.admin)).status).toBe(403);expect((await request(app.getHttpServer()).get(meta)).status).toBe(401);
 const r=await incident(f.visit,'a','REPORT_AND_RESTRICT',0,key);expect(r.status).toBe(200);expect((await incident(f.visit,'a','REPORT_AND_RESTRICT',0,key)).body).toEqual(r.body);
 expect((await db.query(`SELECT count(*)::int n FROM clinical_schema.incident_restrictions WHERE source_visit_id=$1`,[f.visit])).rows[0].n).toBe(1);
 expect((await db.query(`SELECT count(*)::int n FROM booking_schema.outbox_events WHERE aggregate_id=$1 AND event_type='clinical.incident.restriction.applied'`,[r.body.incidentId])).rows[0].n).toBe(1);
 expect((await db.query(`SELECT count(*)::int n FROM audit_schema.audit_log WHERE aggregate_id=$1 AND action='clinical.incident.restriction.applied'`,[r.body.incidentId])).rows[0].n).toBe(1);
 await expect(db.query('UPDATE clinical_schema.visits SET safety_restricted=false WHERE id=$1',[f.visit])).rejects.toMatchObject({code:'23514'});
 });
 it('serializes admitted diary read before restriction, then rejects all later reads',async()=>{
 const f=await legacy();const b=barrier(sql=>sql.includes('ORDER BY v.id FOR SHARE OF v'));let first:Promise<any>|undefined,next:Promise<any>|undefined;
 try{first=diary().then(r=>r);await b.entered;next=incident(f.visit,'a','REPORT_AND_RESTRICT').then(r=>r);await waiting('FOR UPDATE OF v');b.release();const [d,r]=await Promise.all([first,next]);expect(d.status).toBe(200);expect(JSON.stringify(d.body)).toContain(f.result);expect(r.status).toBe(200);}finally{b.release();await Promise.allSettled([first,next]);b.restore();}
 expect(JSON.stringify((await diary()).body)).not.toContain(f.result);
 });
 it('serializes restriction before new diary admission',async()=>{
 const f=await legacy();const b=barrier(sql=>sql.includes('FOR UPDATE OF v'));let r:Promise<any>|undefined,d:Promise<any>|undefined;
 try{r=incident(f.visit,'a','REPORT_AND_RESTRICT').then(x=>x);await b.entered;d=diary().then(x=>x);await waiting('ORDER BY v.id FOR SHARE OF v');b.release();const [restricted,diaryAfter]=await Promise.all([r,d]);expect(restricted.status).toBe(200);expect(diaryAfter.status).toBe(200);expect(JSON.stringify(diaryAfter.body)).not.toContain(f.result);}finally{b.release();await Promise.allSettled([r,d]);b.restore();}
 });
 it('I03 I05 canonical revoke reaches root-before-share locks during list/restrict race',async()=>{
 const f=await legacy(),good=await legacy(),share=await sharePost(f.appointment,{mode:'SELECTED',resources:[{type:'RESULT',id:f.result}]});expect(share.status).toBe(201);expect((await sharePost(f.appointment,{mode:'SELECTED',resources:[{type:'RESULT',id:good.result}]})).status).toBe(201);
 const sourceBefore=await digest([f.visit,good.visit]);const b=barrier(sql=>sql.includes('ORDER BY v.id FOR SHARE OF v'));let list:Promise<any>|undefined,restriction:Promise<any>|undefined,revoke:Promise<any>|undefined;
 try{list=request(app.getHttpServer()).get(clinicShare(f.appointment)).set('Authorization','Bearer '+tokens.a).then(r=>r);await b.entered;
 restriction=incident(f.visit,'a','REPORT_AND_RESTRICT').then(r=>r);await waiting('FOR UPDATE OF v');
 const attempted=b.observe(sql=>sql.includes('ORDER BY v.id FOR SHARE OF v'));
 revoke=request(app.getHttpServer()).post(ownerShare(f.appointment)+`/${share.body.id}/revoke`).set('Authorization','Bearer '+tokens.owner).set('If-Match','1').set('Idempotency-Key',randomUUID()).set('X-Correlation-ID',randomUUID()).send({}).then(r=>r);await Promise.race([attempted,revoke.then(r=>{throw Error('REVOKE_RETURNED_BEFORE_ROOT_ADMISSION: '+r.status+' '+JSON.stringify(r.body));})]);
 b.release();const results=await Promise.all([list,restriction,revoke]);expect(results.map(r=>r.status)).toEqual([200,200,200]);
 const shareLock=b.attempts.find(x=>x.sql.includes('appointment_data_shares WHERE id=$1')&&x.sql.includes('FOR UPDATE'));expect(shareLock).toBeDefined();const sequence=b.attempts.filter(x=>x.pid===shareLock!.pid);expect(sequence.findIndex(x=>x.sql.includes('ORDER BY v.id FOR SHARE OF v'))).toBeGreaterThanOrEqual(0);expect(sequence.findIndex(x=>x.sql.includes('ORDER BY v.id FOR SHARE OF v'))).toBeLessThan(sequence.findIndex(x=>x===shareLock));
 }finally{b.release();await Promise.allSettled([list,restriction,revoke]);b.restore();}
 expect((await db.query('SELECT status FROM medical_schema.appointment_data_shares WHERE id=$1',[share.body.id])).rows[0].status).toBe('REVOKED');
 const get=(result:string)=>request(app.getHttpServer()).get(clinicShare(f.appointment)+'/resources/RESULT/'+result).set('Authorization','Bearer '+tokens.a);
 expect((await get(f.result)).status).toBe(404);expect((await get(good.result)).status).toBe(200);
 expect((await db.query('SELECT safety_restricted FROM clinical_schema.visits WHERE id=$1',[f.visit])).rows[0].safety_restricted).toBe(true);
 const catalog=await request(app.getHttpServer()).get(ownerShare(f.appointment)).set('Authorization','Bearer '+tokens.owner);expect(JSON.stringify(catalog.body)).not.toContain(f.result);expect(JSON.stringify(catalog.body)).toContain(good.result);
 const events=await eventCounts(share.body.id,'medical.share.revoked');expect(events).toEqual({share_events:1,audit:1,outbox:1});expect(await digest([f.visit,good.visit])).toEqual(sourceBefore);record('I03 I05',f,{sourceBefore,sourceAfter:await digest([f.visit,good.visit]),successfulCommands:{grants:2,revoke:1,restriction:1},share:share.body.id,unrelatedResult:good.result,http:{list:200,restriction:200,revoke:200,affectedRead:404,unrelatedRead:200},grantState:'REVOKED',events,restriction:await restrictionState(f),lockOrder:b.attempts.filter(x=>x.sql.includes('FOR SHARE OF v')||x.sql.includes('appointment_data_shares WHERE id=$1')).map(x=>({pid:x.pid,kind:x.sql.includes('FOR SHARE OF v')?'ROOT_SHARE':'SHARE_UPDATE'}))});
 });

 async function doctor(who:string){const suffix=who.toUpperCase();for(const key of [who,'staff'+suffix,'doctor'+suffix,'link'+suffix])I[key]=randomUUID();await db.withTransaction(async c=>{
 await c.query('INSERT INTO identity_schema.users(id) VALUES($1)',[I[who]]);
 await c.query(`INSERT INTO clinic_schema.employee_location_memberships(employee_id,clinic_location_id,role) VALUES($1,$2,'CLINIC_VETERINARIAN')`,[I[who],I.location]);
 await c.query(`INSERT INTO clinic_schema.clinic_staff(id,clinic_location_id,code,display_name) VALUES($1,$2,$3,$4)`,[I['staff'+suffix],I.location,'SYNTHETIC_'+suffix,'Synthetic clinician '+suffix]);
 await c.query(`INSERT INTO catalog_schema.doctors(id,clinic_location_id,full_name,specialty_id) VALUES($1,$2,$3,$4)`,[I['doctor'+suffix],I.location,'Synthetic clinician '+suffix,I.specialty]);
 await c.query(`INSERT INTO clinical_schema.doctor_identity_links(id,user_id,staff_id,doctor_id,location_id,verified_by,verification_source) VALUES($1,$2,$3,$4,$5,$6,'SYNTHETIC_FIXTURE')`,[I['link'+suffix],I[who],I['staff'+suffix],I['doctor'+suffix],I.location,I.admin]);
 await c.query(`INSERT INTO clinic_schema.doctor_shifts(clinic_location_id,staff_id,doctor_id,starts_at,ends_at,created_by,source) VALUES($1,$2,$3,clock_timestamp()-interval '2 hours',clock_timestamp()+interval '8 hours',$4,'SYNTHETIC_FIXTURE')`,[I.location,I['staff'+suffix],I['doctor'+suffix],I.admin]);
 });tokens[who]=await jwt.signAsync({sub:I[who],roles:[Role.CLINIC_VETERINARIAN],clinicIds:[I.clinic],locationIds:[I.location]},{secret:config.jwtSecret,issuer:config.jwtIssuer,audience:config.jwtAudience});}
 it.each(['publish-first','restrict-first'])('serializes target publish/restriction: %s',async order=>{
 const who=order==='publish-first'?'d':'e';await doctor(who);const f=await encounter(false,who);expect((await command(f.appointment,who,{action:'complete',patientProof:f.p},1)).status).toBe(200);
 const before=(await db.query('SELECT clinical_summary,author_id FROM clinical_schema.visit_results WHERE id=$1',[f.result])).rows[0];
 const match=order==='publish-first'?(sql:string)=>sql.includes("SET status='PUBLISHED'"):(sql:string)=>sql.includes('FOR UPDATE OF v');const b=barrier(match);let first:Promise<any>|undefined,second:Promise<any>|undefined;
 const publish=()=>resultCall(f.visit,who,f.p,`/${f.result}/publish`,'post',undefined,1).then(r=>r);const restrict=()=>incident(f.visit,'a','REPORT_AND_RESTRICT').then(r=>r);
 try{first=order==='publish-first'?publish():restrict();await b.entered;second=order==='publish-first'?restrict():publish();await waiting('FOR UPDATE OF h,a');b.release();const [a,z]=await Promise.all([first,second]);expect(a.status).toBe(200);expect(z.status).toBe(order==='publish-first'?200:404);}finally{b.release();await Promise.allSettled([first,second]);b.restore();}
 expect((await db.query('SELECT clinical_summary,author_id FROM clinical_schema.visit_results WHERE id=$1',[f.result])).rows[0]).toEqual(before);expect(JSON.stringify((await diary()).body)).not.toContain(f.result);
 });
 it('writes an assigned target fixture for browser acceptance through supported lifecycle',async()=>{
 await doctor('f');const f=await encounter(true,'f');const amendment=await resultCall(f.visit,'f',f.p,`/${f.result}/amendments`,'post',{content:'SYNTHETIC target amendment'});expect(amendment.status).toBe(201);
 await doctor('g');const good=await encounter(true,'g');
 // Dedicated operational responder: exact source-scoped grants, no veterinarian clinical-read capability.
 I.responder=randomUUID();await db.query('INSERT INTO identity_schema.users(id) VALUES($1)',[I.responder]);await db.query(`INSERT INTO clinic_schema.employee_location_memberships(employee_id,clinic_location_id,role) VALUES($1,$2,'CLINIC_RECEPTIONIST')`,[I.responder,I.location]);
 for(const capability of ['clinical.incident.report','clinical.incident.restrict','clinical.incident.read-metadata'])await db.query(`INSERT INTO clinical_schema.incident_capability_grants(employee_id,source_visit_id,clinic_id,location_id,granted_role,capability,verification_source,expires_at) VALUES($1,$2,$3,$4,'CLINIC_RECEPTIONIST',$5,'SYNTHETIC_FIXTURE',clock_timestamp()+interval '2 hours')`,[I.responder,f.visit,I.clinic,I.location,capability]);
 tokens.responder=await jwt.signAsync({sub:I.responder,roles:[Role.CLINIC_RECEPTIONIST],clinicIds:[I.clinic],locationIds:[I.location]},{secret:config.jwtSecret,issuer:config.jwtIssuer,audience:config.jwtAudience});
 const shared=await sharePost(f.appointment,{mode:'SELECTED',resources:[{type:'RESULT',id:f.result},{type:'AMENDMENT',id:amendment.body.amendmentId},{type:'RESULT',id:good.result}]});expect(shared.status).toBe(201);
 expect((await request(app.getHttpServer()).get(`/v1/clinic/${I.clinic}/locations/${I.location}/appointments/${f.appointment}/clinical-workflow`).set('Authorization','Bearer '+tokens.f)).status).toBe(200);
 const u=new URL(config.databaseUrl);writeFileSync(resolve(__dirname,'../../dev/clinical-safety-01a-closure/fixture.json'),JSON.stringify({stage:'CLINICAL-SAFETY-01A-ACCEPTANCE-CLOSURE',environment:'test',syntheticMarker:'CLINICAL_WORKFLOW_01_SYNTHETIC',database:u.pathname.slice(1),ids:I,tokens,browser:f,unrelated:good,amendmentId:amendment.body.amendmentId,shareId:shared.body.id}),{mode:0o600});
 });

 it.each(['RESULT','AMENDMENT','LIST','CATALOG'])('I04 I06 I07 sharing %s admission orders against restriction',async type=>{
  for(const order of ['read-first','restrict-first']){
   const f=await legacy(),good=await legacy(),amendment=await append(f),unrelated=await append(good);const shared=await sharePost(f.appointment,{mode:'SELECTED',resources:[{type:'RESULT',id:f.result},{type:'AMENDMENT',id:amendment.amendmentId},{type:'RESULT',id:good.result},{type:'AMENDMENT',id:unrelated.amendmentId}]});expect(shared.status).toBe(201);const sourceBefore=await digest([f.visit,good.visit]);
   const action=()=>type==='LIST'?listing(f):type==='CATALOG'?catalog(f):sharedRead(f,type,type==='RESULT'?f.result:amendment.amendmentId);
   const b=barrier(sql=>sql.includes(order==='read-first'?'ORDER BY v.id FOR SHARE OF v':'FOR UPDATE OF v'));let first:Promise<any>|undefined,second:Promise<any>|undefined;
   try{
    first=start(order==='read-first'?action():incident(f.visit,'a','REPORT_AND_RESTRICT'));await b.entered;
    second=start(order==='read-first'?incident(f.visit,'a','REPORT_AND_RESTRICT'):action());await waiting(order==='read-first'?'FOR UPDATE OF v':'ORDER BY v.id FOR SHARE OF v');b.release();
    const [a,z]=await Promise.all([first,second]),readResult=order==='read-first'?a:z,restriction=order==='read-first'?z:a;expect(restriction.status).toBe(200);expect(readResult.status).toBe(order==='restrict-first'&&['RESULT','AMENDMENT'].includes(type)?404:200);
    const visible=JSON.stringify(readResult.body);if(order==='read-first')expect(visible).toContain(type==='AMENDMENT'?amendment.amendmentId:f.result);else{expect(visible).not.toContain(f.result);expect(visible).not.toContain(amendment.amendmentId);expect(visible).not.toContain('SYNTHETIC legacy '+f.visit);if(['LIST','CATALOG'].includes(type))expect(visible).toContain(good.result);}
    expect((await sharedRead(f,'RESULT',f.result)).status).toBe(404);expect((await sharedRead(f,'AMENDMENT',amendment.amendmentId)).status).toBe(404);expect((await sharedRead(f,'RESULT',good.result)).status).toBe(200);expect(await digest([f.visit,good.visit])).toEqual(sourceBefore);
    record('I04 I06 I07 '+type+' '+order,f,{successfulCommands:{grants:1,restriction:1},grant:shared.body.id,independentAmendment:amendment.amendmentId,unrelatedResult:good.result,http:{read:readResult.status,restriction:restriction.status,subsequentResult:404,subsequentAmendment:404,unrelated:200},restriction:await restrictionState(f),sourceBefore,sourceAfter:await digest([f.visit,good.visit]),transactions:b.attempts.filter(x=>x.sql.includes('FOR SHARE OF v')||x.sql.includes('FOR UPDATE OF v')).map(x=>({pid:x.pid,root:x.sql.includes('FOR UPDATE')?'UPDATE':'SHARE'}))});
   }finally{b.release();await Promise.allSettled([first,second]);b.restore();}
  }
 });
 it('I08 I10 legacy flag-off and replays retain current restriction and immutable provenance',async()=>{
  const f=await legacy(),good=await legacy(),key=randomUUID(),amendment=await append(f,'a','SYNTHETIC replay amendment',key),unrelated=await append(good);
  const selection={mode:'SELECTED',resources:[{type:'AMENDMENT',id:amendment.amendmentId}]},shareKey=randomUUID(),shared=await sharePost(f.appointment,selection,shareKey);expect(shared.status).toBe(201);const other=await sharePost(f.appointment,{mode:'SELECTED',resources:[{type:'RESULT',id:f.result},{type:'RESULT',id:good.result},{type:'AMENDMENT',id:unrelated.amendmentId}]});expect(other.status).toBe(201);expect((await sharedRead(f,'AMENDMENT',amendment.amendmentId)).status).toBe(200);
  const before=await digest([f.visit,good.visit]);const restricted=await incident(f.visit,'a','REPORT_AND_RESTRICT');expect(restricted.status).toBe(200);
  const previous=process.env.CLINICAL_WORKFLOW_01;process.env.CLINICAL_WORKFLOW_01='false';try{expect((await read(f.visit)).status).toBe(404);expect((await read(good.visit)).status).toBe(200);expect((await sharedRead(f,'RESULT',f.result)).status).toBe(404);expect((await sharedRead(f,'AMENDMENT',amendment.amendmentId)).status).toBe(404);expect((await sharedRead(f,'RESULT',good.result)).status).toBe(200);expect((await sharedRead(f,'AMENDMENT',unrelated.amendmentId)).status).toBe(200);const replay=await resultCall(f.visit,'a',undefined,`/${f.result}/amendments`,'post',{content:'SYNTHETIC replay amendment'},undefined,key);expect(replay.status).toBe(404);}finally{process.env.CLINICAL_WORKFLOW_01=previous;}
  const replay=await sharePost(f.appointment,selection,shareKey);expect(replay.status).toBe(201);expect(replay.body.resources).toEqual([]);expect(JSON.stringify(replay.body)).not.toContain(amendment.amendmentId);expect((await sharePost(f.appointment,selection)).status).toBe(404);expect(await digest([f.visit,good.visit])).toEqual(before);expect(await eventCounts(shared.body.id,'medical.share.granted')).toEqual({share_events:1,audit:1,outbox:1});
  const legacyState=(await db.query('SELECT policy_revision,started_at FROM clinical_schema.visits WHERE id=$1',[f.visit])).rows[0];expect(legacyState.started_at).toBeNull();
  record('I08 I10',f,{successfulCommands:{grants:2,restriction:1,replayStateChanges:0},amendment:amendment.amendmentId,independentGrant:shared.body.id,unrelatedGrant:other.body.id,legacyState,http:{legacyResult:404,legacyAmendment:404,unrelated:200,amendmentReplay:404,shareReplay:201,newRestrictedGrant:404},filteredReplayResources:0,grantEvents:await eventCounts(shared.body.id,'medical.share.granted'),restriction:await restrictionState(f),sourceBefore:before,sourceAfter:await digest([f.visit,good.visit])});
 });
 it('I09 current membership role and consent revocation gate existing-token access',async()=>{
  const f=await legacy(),good=await legacy(),amendment=await append(f);const sourceBefore=await digest([f.visit,good.visit]);const shared=await sharePost(f.appointment,{mode:'SELECTED',resources:[{type:'RESULT',id:f.result},{type:'AMENDMENT',id:amendment.amendmentId}]});expect(shared.status).toBe(201);const other=await sharePost(f.appointment,{mode:'SELECTED',resources:[{type:'RESULT',id:good.result}]});expect(other.status).toBe(201);expect((await sharedRead(f,'RESULT',f.result)).status).toBe(200);
  try{await db.query('UPDATE clinic_schema.employee_location_memberships SET active=false,revoked_at=clock_timestamp() WHERE employee_id=$1 AND clinic_location_id=$2',[I.a,I.location]);expect((await sharedRead(f,'RESULT',f.result)).status).toBe(404);expect((await listing(f)).status).toBe(404);}finally{await db.query('UPDATE clinic_schema.employee_location_memberships SET active=true,revoked_at=NULL WHERE employee_id=$1 AND clinic_location_id=$2',[I.a,I.location]);}
  try{await db.query(`UPDATE clinic_schema.employee_location_memberships SET role='CLINIC_RECEPTIONIST' WHERE employee_id=$1 AND clinic_location_id=$2`,[I.a,I.location]);expect((await sharedRead(f,'AMENDMENT',amendment.amendmentId)).status).toBe(404);}finally{await db.query(`UPDATE clinic_schema.employee_location_memberships SET role='CLINIC_VETERINARIAN' WHERE employee_id=$1 AND clinic_location_id=$2`,[I.a,I.location]);}
  await db.query('UPDATE clinical_schema.incident_capability_grants SET active=false WHERE source_visit_id=$1',[f.visit]);expect((await incident(f.visit,'a','REPORT_AND_RESTRICT')).status).toBe(403);expect((await restrictionState(f)).safety_restricted).toBe(false);expect((await sharedRead(f,'RESULT',f.result)).status).toBe(200);
  const revoked=await revoke(f,shared.body.id);expect(revoked.status).toBe(200);expect(revoked.body.status).toBe('REVOKED');expect(revoked.body.version).toBe(2);expect((await sharedRead(f,'RESULT',f.result)).status).toBe(404);expect((await sharedRead(f,'AMENDMENT',amendment.amendmentId)).status).toBe(404);expect((await sharedRead(f,'RESULT',good.result)).status).toBe(200);expect((await sharedRead(f,'RESULT',good.result,'admin')).status).toBe(403);
  expect(await eventCounts(shared.body.id,'medical.share.revoked')).toEqual({share_events:1,audit:1,outbox:1});expect(await digest([f.visit,good.visit])).toEqual(sourceBefore);record('I09',f,{sourceBefore,sourceAfter:await digest([f.visit,good.visit]),successfulCommands:{grants:2,revoke:1,restriction:0},grant:shared.body.id,unrelatedGrant:other.body.id,membershipRestored:true,incidentGrantActive:false,restriction:await restrictionState(f),http:{inactiveMembership:404,downgradedRole:404,revokedIncidentGrant:403,revokedConsentResult:404,revokedConsentAmendment:404,unrelated:200,admin:403},grantState:revoked.body.status,grantVersion:revoked.body.version,events:await eventCounts(shared.body.id,'medical.share.revoked')});
 });
 it('I11 competing revoke restrict stale-version and replay are exactly once',async()=>{
  const f=await legacy(),good=await legacy(),share=await sharePost(f.appointment,{mode:'SELECTED',resources:[{type:'RESULT',id:f.result}]});expect(share.status).toBe(201);expect((await sharePost(f.appointment,{mode:'SELECTED',resources:[{type:'RESULT',id:good.result}]})).status).toBe(201);const key=randomUUID(),restrictionKey=randomUUID(),before=await digest([f.visit,good.visit]);
  const b=barrier(sql=>sql.includes('ORDER BY v.id FOR SHARE OF v'));let first:Promise<any>|undefined,second:Promise<any>|undefined,restriction:Promise<any>|undefined;let restricted:any;
  try{first=start(revoke(f,share.body.id,key));await b.entered;restriction=start(incident(f.visit,'a','REPORT_AND_RESTRICT',0,restrictionKey));await waiting('FOR UPDATE OF v');const attempted=b.observe(sql=>sql.includes('ORDER BY v.id FOR SHARE OF v'));second=start(revoke(f,share.body.id,randomUUID()));await Promise.race([attempted,second.then(r=>{throw Error('STALE_REVOKE_EARLY_HTTP_'+r.status);})]);b.release();const [a,z,r]=await Promise.all([first,second,restriction]);expect(a.status).toBe(200);expect(z.status).toBe(409);expect(r.status).toBe(200);restricted=r;}finally{b.release();await Promise.allSettled([first,second,restriction]);b.restore();}
  const replay=await revoke(f,share.body.id,key);expect(replay.status).toBe(200);expect(replay.body.version).toBe(2);expect(replay.body.resources).toEqual([]);expect((await revoke(f,share.body.id,key,2)).status).toBe(409);expect((await incident(f.visit,'a','REPORT_AND_RESTRICT',0,restrictionKey)).body).toEqual(restricted.body);expect(await eventCounts(share.body.id,'medical.share.revoked')).toEqual({share_events:1,audit:1,outbox:1});
  const incidentEvents=(await db.query(`SELECT (SELECT count(*)::int FROM clinical_schema.incident_restrictions WHERE source_visit_id=$1) restrictions,(SELECT count(*)::int FROM audit_schema.audit_log WHERE aggregate_id=$2 AND action='clinical.incident.restriction.applied') audit,(SELECT count(*)::int FROM booking_schema.outbox_events WHERE aggregate_id=$2 AND event_type='clinical.incident.restriction.applied') outbox`,[f.visit,restricted.body.incidentId])).rows[0];expect(incidentEvents).toEqual({restrictions:1,audit:1,outbox:1});expect((await sharedRead(f,'RESULT',f.result)).status).toBe(404);expect((await sharedRead(f,'RESULT',good.result)).status).toBe(200);expect(await digest([f.visit,good.visit])).toEqual(before);record('I11',f,{grant:share.body.id,incident:restricted.body.incidentId,http:{firstRevoke:200,competingRevoke:409,restriction:200,replay:200,wrongReplayVersion:409},successfulStateChanges:2,grantEvents:await eventCounts(share.body.id,'medical.share.revoked'),incidentEvents,restriction:await restrictionState(f),sourceBefore:before,sourceAfter:await digest([f.visit,good.visit])});
 });

});
