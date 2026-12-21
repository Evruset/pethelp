import {randomUUID} from 'node:crypto';
import {Role} from '../auth/auth.types';
import {ClinicalWorkflowService,clinicalWorkflowConfigured,CLINICAL_POLICY} from './clinical-workflow.service';
import {ClinicalWorkflowController,patientProof} from './clinical-workflow.controller';
const ids=Array.from({length:9},()=>randomUUID());
const actor={sub:ids[0],roles:[Role.CLINIC_VETERINARIAN],clinicIds:[ids[1]],locationIds:[ids[2]]};
const base={CLINICAL_WORKFLOW_01:'true',NODE_ENV:'test',MVP_SCOPE_PROFILE:'PILOT_V1',DATABASE_URL:'postgres://synthetic@127.0.0.1:54321/clinical_workflow_01_'+'a'.repeat(32)};
describe('isolated clinical admission',()=>{
 it('requires all explicit synthetic environment conditions',()=>expect(clinicalWorkflowConfigured(base)).toBe(true));
 it.each([
  {NODE_ENV:'production'},{NODE_ENV:'development'},{CLINICAL_WORKFLOW_01:'false'},{MVP_SCOPE_PROFILE:'ALPHA'},
  {DATABASE_URL:'postgres://x@prod:5432/clinical_workflow_01_'+'a'.repeat(32)},
  {DATABASE_URL:'postgres://x@127.0.0.1:55518/owner_visual_polish_01_ux03_retained'},
  {DATABASE_URL:'postgres://x@127.0.0.1:55518/postgres'},{DATABASE_URL:'garbage'},
 ])('fails closed for %j',override=>expect(clinicalWorkflowConfigured({...base,...override})).toBe(false));
 it('fails closed without runtime DB attestation, even for an allowed URL',async()=>{
  const old={...process.env};Object.assign(process.env,base);try{const service=new ClinicalWorkflowService({} as never,{} as never);await expect(service.gate({query:async()=>({rows:[]})} as never)).rejects.toMatchObject({response:{code:'CLINICAL_WORKFLOW_ADMISSION_DISABLED'}});}finally{process.env=old;}
 });
 it('fails closed for admission_ready=false, allows metadata-only read',async()=>{
  const old={...process.env};Object.assign(process.env,base);try{const service=new ClinicalWorkflowService({} as never,{} as never);const client={query:async()=>({rows:[{admission_ready:false}]})};await expect(service.gate(client as never)).rejects.toMatchObject({response:{code:'CLINICAL_WORKFLOW_ADMISSION_DISABLED'}});await expect(service.gate(client as never,false)).resolves.toBeUndefined();}finally{process.env=old;}
 });
});
describe('patient proof boundary',()=>{
 it('accepts only the complete closed proof shape',()=>{const p={petId:ids[3],attestationId:ids[4],assignmentGeneration:2};expect(patientProof({patientProof:p})).toEqual(p);});
 it.each([undefined,{}, {petId:ids[3]}, {petId:ids[3],attestationId:ids[4],assignmentGeneration:0}, {petId:ids[3],attestationId:'wrong',assignmentGeneration:1}, {petId:ids[3],attestationId:ids[4],assignmentGeneration:1,extra:true}])('rejects malformed proof %j',proof=>expect(()=>patientProof({patientProof:proof})).toThrow());
});
describe('public command boundary',()=>{
 const service={start:jest.fn(),terminal:jest.fn(),assign:jest.fn()};const controller=new ClinicalWorkflowController(service as never);
 const invoke=(body:any,version='1')=>controller.command(ids[1],ids[2],ids[5],actor,body,version,ids[6],ids[7]);
 beforeEach(()=>jest.clearAllMocks());
 it.each([{action:'start'}, {action:'complete'}, {action:'assign',linkId:ids[8],reason:'test',petId:ids[3]}, {action:'unknown'}, {action:'incomplete',patientProof:{petId:ids[3],attestationId:ids[4],assignmentGeneration:1},incompleteReason:3}])('rejects malformed commands before dispatch %j',body=>{expect(()=>invoke(body)).toThrow();expect(service.start).not.toHaveBeenCalled();expect(service.terminal).not.toHaveBeenCalled();expect(service.assign).not.toHaveBeenCalled();});
 it.each(['','1e0','0x1',' 1 ','1.0','-1','NaN'])('rejects noncanonical version %j',v=>expect(()=>invoke({action:'assign',linkId:ids[8],reason:'Synthetic assignment'},v)).toThrow());
 it('dispatches first assignment with generation zero',()=>{invoke({action:'assign',linkId:ids[8],reason:'Synthetic assignment'},'0');expect(service.assign).toHaveBeenCalledWith(expect.objectContaining({expectedVersion:0,actor}),ids[8],'Synthetic assignment');});
});
describe('restricted and terminal document safety',()=>{
 function setup(visit:Record<string,unknown>){const c={id:ids[5],hold_id:ids[6],pet_id:ids[3],owner_id:ids[7],clinic_id:ids[1],clinic_location_id:ids[2]};const row={id:ids[8],appointment_id:c.id,booking_hold_id:c.hold_id,pet_id:c.pet_id,owner_id:c.owner_id,clinic_id:c.clinic_id,location_id:c.clinic_location_id,policy_revision:CLINICAL_POLICY,status:'IN_PROGRESS',safety_restricted:false,...visit};const client={query:jest.fn().mockResolvedValue({rows:[row]})};const s=new ClinicalWorkflowService({} as never,{} as never);jest.spyOn(s as any,'context').mockResolvedValue(c);jest.spyOn(s as any,'currentWriter').mockResolvedValue({generation:1});jest.spyOn(s,'gate').mockResolvedValue();return{s,client};}
 it.each([false,true])('denies restricted read/write (%s) before clinical editor mutation',async write=>{const{s,client}=setup({safety_restricted:true});await expect(s.authorizeDocument(client as never,ids[8],actor,write)).rejects.toMatchObject({status:404});expect(client.query.mock.calls.flat().join(' ')).not.toContain('set_config');});
 it('cannot edit a terminal incomplete encounter under an unapproved policy',async()=>{const{s,client}=setup({status:'INCOMPLETE'});await expect(s.authorizeDocument(client as never,ids[8],actor,true)).rejects.toMatchObject({response:{code:'INCOMPLETE_DOCUMENT_POLICY_NOT_APPROVED'}});});
 it('cannot publish an active encounter',async()=>{const{s,client}=setup({});await expect(s.authorizeDocument(client as never,ids[8],actor,false,undefined,true)).rejects.toMatchObject({response:{code:'CLINICAL_PUBLICATION_COMPLETED_REQUIRED'}});});
 it('cannot use an appointment whose patient binding changed',async()=>{const{s,client}=setup({pet_id:randomUUID()});await expect(s.authorizeDocument(client as never,ids[8],actor,false)).rejects.toMatchObject({status:404});});
});
