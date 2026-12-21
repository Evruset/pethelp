import 'reflect-metadata';
import {randomUUID} from 'node:crypto';
import {PublicCatalogService} from '../src/public-catalog/public-catalog.service';
import {DatabaseService} from '../src/database/database.service';
import {ClinicWorkspaceHomeService} from '../src/booking-core/clinic-workspace-home.service';
import {ClinicEmployeeAccessService} from '../src/booking-core/clinic-employee-access.service';
import {OwnerAppointmentsService} from '../src/auth/owner-appointments.service';
import {Role} from '../src/auth/auth.types';
const run=process.env.PRODUCT_UI_TRUTH_TEST==='true'?describe:describe.skip;
run('Product UI exact-scope display metadata (read only)',()=>{
 let db:DatabaseService,service:ClinicWorkspaceHomeService,locations:any[],admin:any,vet:any;
 beforeAll(async()=>{if(!/^\/synthetic_multiclinic_v4_r_[a-f0-9]{12}$/.test(new URL(process.env.DATABASE_URL!).pathname))throw Error('Selected synthetic generation required');db=new DatabaseService();service=new ClinicWorkspaceHomeService(db,new ClinicEmployeeAccessService(),{record:jest.fn()} as any);locations=(await db.query('SELECT l.id,l.clinic_id,l.address,l.phone,c.public_name,c.timezone FROM clinic_schema.clinic_locations l JOIN clinic_schema.clinics c ON c.id=l.clinic_id ORDER BY l.id')).rows;
 const members=(await db.query("SELECT employee_id,role FROM clinic_schema.employee_location_memberships WHERE clinic_location_id=$1 AND active",[locations[0].id])).rows;
 const employee=(role:Role)=>({sub:members.find(m=>m.role===role)!.employee_id,roles:[role],clinicIds:[locations[0].clinic_id],locationIds:[locations[0].id]});admin=employee(Role.CLINIC_ADMIN);vet=employee(Role.CLINIC_VETERINARIAN);
 });
 afterAll(async()=>db?.onModuleDestroy());
 it.each(['admin','vet'])('returns only exact authorized public display fields for %s',async role=>{const l=locations[0],r=await service.read({clinicId:l.clinic_id,locationId:l.id,employee:role==='admin'?admin:vet});expect(r.context).toEqual({clinicName:l.public_name,locationAddress:l.address,locationPhone:l.phone,timezone:l.timezone});expect(Object.keys(r.context!).sort()).toEqual(['clinicName','locationAddress','locationPhone','timezone']);});
 it('denies another clinic and mismatched clinic/location even with signed scope claims',async()=>{const foreign=locations[1],forged={...admin,clinicIds:[foreign.clinic_id],locationIds:[foreign.id]};await expect(service.read({clinicId:foreign.clinic_id,locationId:foreign.id,employee:forged})).rejects.toMatchObject({status:403});await expect(service.read({clinicId:locations[0].clinic_id,locationId:foreign.id,employee:admin})).rejects.toMatchObject({status:403});});
 it('denies owner and unknown/inactive membership subjects before metadata',async()=>{for(const roles of [[Role.OWNER],[Role.CLINIC_ADMIN]])await expect(service.read({clinicId:locations[0].clinic_id,locationId:locations[0].id,employee:{...admin,sub:randomUUID(),roles}})).rejects.toMatchObject({status:403});});
 it('projects stored species restrictions only for exact active Owner clinic services',async()=>{const l=locations[0],catalog=new PublicCatalogService(db);const result=await catalog.readOwnerClinicServices(l.clinic_id,l.id);expect(result?.services.length).toBeGreaterThan(0);const source=(await db.query('SELECT id,supported_species FROM clinic_schema.clinic_services WHERE clinic_location_id=$1 AND active',[l.id])).rows;for(const service of result!.services){const stored=source.find(s=>s.id===service.serviceId);if(!stored)throw Error('Missing persisted service');expect(service.supportedSpecies).toEqual(stored.supported_species);}expect(await catalog.readOwnerClinicServices(locations[1].clinic_id,l.id)).toBeUndefined();});
 it('distinguishes persisted clinic rejection in Owner list, paginated list and detail without exposing audit payload',async()=>{
 const r=await db.query("SELECT h.id,h.owner_id FROM booking_schema.booking_holds h WHERE h.state='RELEASED' AND EXISTS(SELECT 1 FROM audit_schema.audit_log a WHERE a.aggregate_type='booking_hold' AND a.aggregate_id=h.id AND a.action='booking.declined' AND a.actor_type='CLINIC_EMPLOYEE') LIMIT 1");expect(r.rowCount).toBe(1);const h=r.rows[0],owner={sub:h.owner_id,roles:[Role.OWNER]},appointments=new OwnerAppointmentsService(db);
 const detail=await appointments.read(owner,h.id);if(!detail)throw Error('Expected owned fixture booking');expect(detail.state).toBe('RELEASED');expect(detail.presentation.label).toBe('Отклонена');expect(detail.timezone).toBe('Europe/Moscow');expect(detail.timeline.some(e=>e.title==='Заявка отклонена')).toBe(true);
 const list=await appointments.list(owner);expect(list.find(a=>a.holdId===h.id)?.presentation.label).toBe('Отклонена');
 const paged=await appointments.listV50(owner,{limit:100});expect([...paged.requiresAction,...paged.active,...paged.history].find(a=>a.holdId===h.id)?.presentation.label).toBe('Отклонена');
 expect(await appointments.read({sub:randomUUID(),roles:[Role.OWNER]},h.id)).toBeUndefined();
 });

});
