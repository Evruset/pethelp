import {BadRequestException,Body,Controller,Get,Headers,Header,HttpCode,Param,Post,UseGuards} from '@nestjs/common';
import {ApiBearerAuth,ApiTags,ApiOperation,ApiHeader,ApiBody} from '@nestjs/swagger';
import {CurrentUser} from '../auth/current-user.decorator';
import {JwtAuthGuard} from '../auth/jwt-auth.guard';
import {JwtPayload,Role} from '../auth/auth.types';
import {Roles} from '../auth/roles.decorator';
import {RolesGuard} from '../auth/roles.guard';
import {SWAGGER_BEARER_AUTH} from '../openapi/openapi';
import {ClinicalIncidentService} from './clinical-incident.service';
import {clinicalUuid} from './clinical-workflow.controller';
@ApiTags('Isolated clinical incident containment') @ApiBearerAuth(SWAGGER_BEARER_AUTH)
@UseGuards(JwtAuthGuard,RolesGuard) @Roles(Role.CLINIC_ADMIN,Role.CLINIC_RECEPTIONIST,Role.CLINIC_VETERINARIAN)
@Controller('v1/clinic/:clinicId/locations/:locationId/visits/:visitId/clinical-incidents')
export class ClinicalIncidentController {
 constructor(private readonly service:ClinicalIncidentService){}
 @Get() @Header('Cache-Control','no-store') @ApiOperation({summary:'Scoped incident metadata without clinical content'})
 metadata(@Param('clinicId')clinicId:string,@Param('locationId')locationId:string,@Param('visitId')visitId:string,@CurrentUser()actor:JwtPayload){return this.service.metadata({clinicId:clinicalUuid(clinicId),locationId:clinicalUuid(locationId),visitId:clinicalUuid(visitId),actor});}
 @Post() @HttpCode(200) @Header('Cache-Control','no-store')
 @ApiOperation({summary:'Synthetic report or explicit restriction; no release or correction'})
 @ApiHeader({name:'If-Match',required:true}) @ApiHeader({name:'Idempotency-Key',required:true}) @ApiHeader({name:'X-Correlation-ID',required:true})
 @ApiBody({schema:{type:'object',additionalProperties:false,required:['action','expectedGeneration','reasonCode'],properties:{action:{type:'string',enum:['REPORT','REPORT_AND_RESTRICT','RESTRICT']},expectedGeneration:{type:'integer',minimum:0},reasonCode:{type:'string',enum:['SUSPECTED_PATIENT_MISMATCH']},incidentId:{type:'string',format:'uuid'}}}})
 command(@Param('clinicId')clinicId:string,@Param('locationId')locationId:string,@Param('visitId')visitId:string,@CurrentUser()actor:JwtPayload,@Body()b:Record<string,unknown>,@Headers('if-match')match:string,@Headers('idempotency-key')key:string,@Headers('x-correlation-id')correlation:string){
 const fields=b?.action==='RESTRICT'?'action,expectedGeneration,incidentId,reasonCode':'action,expectedGeneration,reasonCode';
 if(!b||Array.isArray(b)||Object.keys(b).sort().join(',')!==fields||!['REPORT','REPORT_AND_RESTRICT','RESTRICT'].includes(String(b.action))||b.reasonCode!=='SUSPECTED_PATIENT_MISMATCH'||!Number.isSafeInteger(b.expectedGeneration)||Number(b.expectedGeneration)<0||typeof match!=='string'||!/^(0|[1-9]\d*)$/.test(match)||!Number.isSafeInteger(Number(match)))throw new BadRequestException({code:'INVALID_CLINICAL_INCIDENT_REQUEST'});
 return this.service.command({clinicId:clinicalUuid(clinicId),locationId:clinicalUuid(locationId),visitId:clinicalUuid(visitId),actor},{action:b.action as 'REPORT'|'REPORT_AND_RESTRICT'|'RESTRICT',expectedGeneration:Number(b.expectedGeneration),reasonCode:'SUSPECTED_PATIENT_MISMATCH',...(b.action==='RESTRICT'?{incidentId:clinicalUuid(b.incidentId)}:{})},Number(match),clinicalUuid(key),clinicalUuid(correlation));
 }
}
