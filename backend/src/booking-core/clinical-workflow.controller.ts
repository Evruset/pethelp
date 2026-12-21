import type {SchemaObject} from '@nestjs/swagger/dist/interfaces/open-api-spec.interface';
import { BadRequestException, Body, Controller, Get, Headers, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiBadRequestResponse, ApiForbiddenResponse, ApiConflictResponse, ApiHeader, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtPayload, Role } from '../auth/auth.types';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SWAGGER_BEARER_AUTH } from '../openapi/openapi';
import { ClinicalWorkflowService, INCOMPLETE_REASONS, PatientProof } from './clinical-workflow.service';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function clinicalUuid(v:unknown):string {if(typeof v!=='string'||!UUID.test(v))throw new BadRequestException({code:'INVALID_CLINICAL_REQUEST'});return v;}
export function patientProof(body:Record<string,unknown>):PatientProof {const p=body.patientProof as Record<string,unknown>;if(!p||Object.keys(p).sort().join(',')!=='assignmentGeneration,attestationId,petId'||!Number.isSafeInteger(p.assignmentGeneration)||Number(p.assignmentGeneration)<1)throw new BadRequestException({code:'INVALID_PATIENT_ATTESTATION'});return{petId:clinicalUuid(p.petId),attestationId:clinicalUuid(p.attestationId),assignmentGeneration:Number(p.assignmentGeneration)};}
const str={type:'string'}, uuid={type:'string',format:'uuid'};
const proofSchema={type:'object',additionalProperties:false,required:['petId','attestationId','assignmentGeneration'],properties:{petId:uuid,attestationId:uuid,assignmentGeneration:{type:'integer',minimum:1}}};
const actionSchema=(action:string,properties:Record<string,SchemaObject>,required:string[]=Object.keys(properties))=>({type:'object',additionalProperties:false,required:['action',...required],properties:{action:{type:'string',enum:[action]},...properties}});
const reasonSchema={type:'string',minLength:3,maxLength:500};
const commandSchema={oneOf:[
 actionSchema('assign',{linkId:uuid,reason:reasonSchema}),actionSchema('attest',{petId:uuid}),
 actionSchema('start',{patientProof:proofSchema}),actionSchema('complete',{patientProof:proofSchema}),
 actionSchema('incomplete',{patientProof:proofSchema,incompleteReason:{type:'string',enum:INCOMPLETE_REASONS.filter(r=>r!=='OTHER_CLINICAL_INCOMPLETE')},explanation:reasonSchema},['patientProof','incompleteReason']),
 actionSchema('incomplete',{patientProof:proofSchema,incompleteReason:{type:'string',enum:['OTHER_CLINICAL_INCOMPLETE']},explanation:reasonSchema}),
 actionSchema('transfer',{kind:{type:'string',enum:['HANDOFF','DOCUMENT_DELEGATION']},linkId:uuid,reason:reasonSchema}),
 actionSchema('accept',{transferId:uuid,petId:uuid}),actionSchema('escalate',{reason:reasonSchema}),actionSchema('cancel-transfer',{transferId:uuid,reason:reasonSchema}),
]};
const objectResponse=(properties:Record<string,SchemaObject>)=>({type:'object',additionalProperties:false,required:Object.keys(properties),properties});
const commandResponse={oneOf:[
 objectResponse({appointmentId:uuid,userId:uuid,assignmentGeneration:{type:'integer',minimum:1}}),
 objectResponse({petId:uuid,attestationId:uuid,assignmentGeneration:{type:'integer',minimum:1},expiresAt:{type:'string',format:'date-time'}}),
 objectResponse({visitId:uuid,appointmentId:uuid,status:{type:'string',enum:['IN_PROGRESS','COMPLETED','INCOMPLETE']},version:{type:'integer',minimum:1},startedAt:{type:'string',format:'date-time',nullable:true},endedAt:{type:'string',format:'date-time',nullable:true}}),
 objectResponse({transferId:uuid,kind:{type:'string',enum:['HANDOFF','DOCUMENT_DELEGATION']},state:{type:'string',enum:['PENDING']}}),
 objectResponse({transferId:uuid,state:{type:'string',enum:['ACCEPTED']},assignmentGeneration:{type:'integer',minimum:1}}),
 objectResponse({transferId:uuid,state:{type:'string',enum:['CANCELLED']}}),
 objectResponse({escalationId:uuid,escalatedAt:{type:'string',format:'date-time'}}),
]};
@ApiTags('Isolated clinical workflow') @ApiBearerAuth(SWAGGER_BEARER_AUTH)
@UseGuards(JwtAuthGuard,RolesGuard) @Roles(Role.CLINIC_ADMIN,Role.CLINIC_RECEPTIONIST,Role.CLINIC_VETERINARIAN)
@Controller('v1/clinic/:clinicId/locations/:locationId/appointments/:appointmentId/clinical-workflow')
export class ClinicalWorkflowController {
  constructor(private readonly service:ClinicalWorkflowService){}
  @Get() @ApiOperation({operationId:'ClinicalWorkflow_overview',summary:'Scoped operational lifecycle metadata; no draft text'})
  @ApiOkResponse({schema:{type:'object',properties:{serverNow:{type:'string',format:'date-time'},scheduledEnd:{type:'string',format:'date-time'},appointmentVersion:{type:'integer'},unpublishedAgeSeconds:{type:'integer',nullable:true},escalatedAt:{type:'string',format:'date-time',nullable:true},appointmentId:uuid,petId:{...uuid,nullable:true},bookingState:str,appointmentState:str,visitState:{type:'string',enum:['NOT_STARTED','IN_PROGRESS','COMPLETED','INCOMPLETE']},documentState:{type:'string',enum:['NOT_CREATED','DRAFT','PUBLISHED']},visitId:{...uuid,nullable:true},visitVersion:{type:'integer',nullable:true},assignmentGeneration:{type:'integer'},assignedDoctor:{type:'string',nullable:true},assignmentWarning:{type:'boolean'},startedAt:{type:'string',format:'date-time',nullable:true},endedAt:{type:'string',format:'date-time',nullable:true},doctors:{type:'array',items:{type:'object',properties:{linkId:uuid,displayName:str}}}}}})
  @ApiNotFoundResponse({description:'Concealed unavailable scope or disabled workflow'})
  overview(@Param('clinicId')c:string,@Param('locationId')l:string,@Param('appointmentId')a:string,@CurrentUser()actor:JwtPayload){return this.service.overview(clinicalUuid(c),clinicalUuid(l),clinicalUuid(a),actor);}
  @Post() @HttpCode(200) @ApiOperation({operationId:'ClinicalWorkflow_command',summary:'Versioned isolated synthetic clinical command; completion never publishes'})
  @ApiHeader({name:'If-Match',required:true,description:'Assignment generation (zero for first assignment); visit version for complete/incomplete'})
  @ApiHeader({name:'Idempotency-Key',required:true,schema:uuid}) @ApiHeader({name:'X-Correlation-ID',required:true,schema:uuid})
  @ApiBody({schema:commandSchema}) @ApiOkResponse({schema:commandResponse,description:'Authoritative command response; replays retain original outcome after current authority checks'}) @ApiBadRequestResponse({description:'Strict command, UUID, reason or version validation failed'}) @ApiForbiddenResponse({description:'Role or active membership denied'}) @ApiConflictResponse({description:'State/version/idempotency/shift/admission conflict'}) @ApiNotFoundResponse({description:'Concealed unavailable scope, identity or patient'})
  command(@Param('clinicId')c:string,@Param('locationId')l:string,@Param('appointmentId')a:string,@CurrentUser()actor:JwtPayload,@Body()b:Record<string,unknown>,@Headers('if-match')match:string,@Headers('idempotency-key')key:string,@Headers('x-correlation-id')correlation:string) {
    if(typeof match!=='string'||!/^(?:0|[1-9]\d*|"(?:0|[1-9]\d*)")$/.test(match))throw new BadRequestException({code:'INVALID_CLINICAL_REQUEST'});
    const n=Number(match?.replace(/^"|"$/g,''));if(!Number.isSafeInteger(n)||n<0||!b||typeof b!=='object'||Array.isArray(b))throw new BadRequestException({code:'INVALID_CLINICAL_REQUEST'});
    const i={clinicId:clinicalUuid(c),locationId:clinicalUuid(l),appointmentId:clinicalUuid(a),actor,expectedVersion:n,key:clinicalUuid(key),correlationId:clinicalUuid(correlation)};
    const fields:Record<string,string[]>={assign:['action','linkId','reason'],attest:['action','petId'],start:['action','patientProof'],complete:['action','patientProof'],incomplete:['action','patientProof','incompleteReason','explanation'],transfer:['action','kind','linkId','reason'],accept:['action','transferId','petId'],escalate:['action','reason'],'cancel-transfer':['action','transferId','reason']};
    const action=String(b.action);if(!fields[action]||Object.keys(b).some(k=>!fields[action].includes(k)))throw new BadRequestException({code:'INVALID_CLINICAL_REQUEST'});
    const reason=()=>{if(typeof b.reason!=='string')throw new BadRequestException({code:'CLINICAL_REASON_REQUIRED'});return b.reason;};
    switch(action){
      case 'cancel-transfer':return this.service.cancelTransfer(i,clinicalUuid(b.transferId),reason());
      case 'escalate':return this.service.escalate(i,reason());
      case 'assign':return this.service.assign(i,clinicalUuid(b.linkId),reason());
      case 'attest':return this.service.attest(i,clinicalUuid(b.petId));
      case 'start':return this.service.start(i,patientProof(b));
      case 'complete':return this.service.terminal(i,patientProof(b));
      case 'incomplete':if(typeof b.incompleteReason!=='string'||b.explanation!==undefined&&typeof b.explanation!=='string')throw new BadRequestException({code:'INVALID_INCOMPLETE_REASON'});return this.service.terminal(i,patientProof(b),{reason:b.incompleteReason,explanation:b.explanation as string|undefined});
      case 'transfer':if(b.kind!=='HANDOFF'&&b.kind!=='DOCUMENT_DELEGATION')throw new BadRequestException({code:'INVALID_TRANSFER_KIND'});return this.service.transfer(i,b.kind,clinicalUuid(b.linkId),reason());
      case 'accept':return this.service.accept(i,clinicalUuid(b.transferId),clinicalUuid(b.petId));
    }
  }
}

@ApiTags('Isolated clinical workflow') @ApiBearerAuth(SWAGGER_BEARER_AUTH)
@UseGuards(JwtAuthGuard,RolesGuard) @Roles(Role.CLINIC_VETERINARIAN,Role.CLINIC_ADMIN,Role.CLINIC_RECEPTIONIST)
@Controller('v1/clinic/:clinicId/locations/:locationId/clinical-tasks')
export class ClinicalWorkflowTasksController {
 constructor(private readonly service:ClinicalWorkflowService){}
 @Get() @ApiOperation({operationId:'ClinicalWorkflow_pendingTasks',summary:'Role-scoped transfer inbox or unassigned/unpublished oversight metadata; no clinical draft text'})
 @ApiOkResponse({schema:{type:'array',items:{type:'object',properties:{transferId:uuid,appointmentId:uuid,kind:{type:'string',enum:['HANDOFF','DOCUMENT_DELEGATION','UNASSIGNED','UNPUBLISHED']},assignmentGeneration:{type:'integer'},petId:uuid,patientName:str,responsibleDoctor:{...str,nullable:true},scheduledStart:{type:'string',format:'date-time'},visitState:{...str,nullable:true},ageSeconds:{type:'integer',nullable:true},escalated:{type:'boolean'}}}}})
 pending(@Param('clinicId')c:string,@Param('locationId')l:string,@CurrentUser()a:JwtPayload){return this.service.pending(clinicalUuid(c),clinicalUuid(l),a);}
}
