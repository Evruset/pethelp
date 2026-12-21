import { BadRequestException, Body, Controller, Get, Header, Headers, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiHeader, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { JwtPayload, Role } from '../auth/auth.types';
import { SWAGGER_BEARER_AUTH } from '../openapi/openapi';
import { clinicalUuid } from './clinical-workflow.controller';
import { DocumentRestrictionService } from './document-restriction.service';
const integer=(value:unknown)=>Number.isInteger(value)&&Number(value)>=0&&Number(value)<=2147483646;
const metadataSchema={type:'object',additionalProperties:false,required:['documentId','restricted','generation','version'],properties:{documentId:{type:'string',format:'uuid'},restricted:{type:'boolean'},generation:{type:'integer',minimum:0},version:{type:'integer',minimum:0}}};
@ApiTags('Synthetic document restriction') @ApiBearerAuth(SWAGGER_BEARER_AUTH)
@UseGuards(JwtAuthGuard,RolesGuard) @Roles(Role.CLINIC_ADMIN,Role.CLINIC_RECEPTIONIST,Role.CLINIC_VETERINARIAN)
@Controller('v1/clinic/:clinicId/locations/:locationId/documents/:documentId/restriction')
export class DocumentRestrictionController {
  constructor(private readonly service:DocumentRestrictionService){}
  @Get() @Header('Cache-Control','no-store') @ApiOperation({operationId:'DocumentRestriction_metadata'}) @ApiOkResponse({schema:metadataSchema})
  metadata(@Param('clinicId') clinicId:string,@Param('locationId') locationId:string,@Param('documentId') documentId:string,@CurrentUser() actor:JwtPayload){return this.service.metadata({clinicId:clinicalUuid(clinicId),locationId:clinicalUuid(locationId),documentId:clinicalUuid(documentId),actor});}
  @Post() @HttpCode(200) @Header('Cache-Control','no-store') @ApiOperation({operationId:'DocumentRestriction_apply'})
  @ApiHeader({name:'If-Match',required:true,schema:{type:'string',pattern:'^(0|[1-9][0-9]*)$'}}) @ApiHeader({name:'Idempotency-Key',required:true,schema:{type:'string',format:'uuid'}}) @ApiHeader({name:'X-Correlation-ID',required:true,schema:{type:'string',format:'uuid'}})
  @ApiBody({schema:{type:'object',additionalProperties:false,required:['action','expectedGeneration','reasonCode'],properties:{action:{type:'string',enum:['RESTRICT']},expectedGeneration:{type:'integer',minimum:0,maximum:2147483646},reasonCode:{type:'string',enum:['SUSPECTED_DOCUMENT_DISCLOSURE']}}}})
  @ApiOkResponse({schema:{...metadataSchema,required:[...metadataSchema.required,'operationId','outcome'],properties:{...metadataSchema.properties,operationId:{type:'string',format:'uuid'},outcome:{type:'string',enum:['RESTRICTION_APPLIED']}}}})
  apply(@Param('clinicId') clinicId:string,@Param('locationId') locationId:string,@Param('documentId') documentId:string,@CurrentUser() actor:JwtPayload,@Body() b:Record<string,unknown>,@Headers('if-match') match:string,@Headers('idempotency-key') key:string,@Headers('x-correlation-id') correlation:string){
    if(!b||Array.isArray(b)||Object.keys(b).sort().join(',')!=='action,expectedGeneration,reasonCode'||b.action!=='RESTRICT'||b.reasonCode!=='SUSPECTED_DOCUMENT_DISCLOSURE'||!integer(b.expectedGeneration)||typeof match!=='string'||!/^(0|[1-9]\d*)$/.test(match)||!integer(Number(match)))throw new BadRequestException({code:'INVALID_DOCUMENT_RESTRICTION_REQUEST'});
    return this.service.restrict({clinicId:clinicalUuid(clinicId),locationId:clinicalUuid(locationId),documentId:clinicalUuid(documentId),actor},Number(b.expectedGeneration),Number(match),clinicalUuid(key),clinicalUuid(correlation));
  }
}
