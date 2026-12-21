import { BadRequestException, Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiConflictResponse, ApiForbiddenResponse, ApiHeader, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtPayload, Role } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SWAGGER_BEARER_AUTH } from '../openapi/openapi';
import { StaffSchedulingCommand, StaffSchedulingService, WorkingDay } from './staff-scheduling.service';

function invalid(): never {
  throw new BadRequestException({ code: 'INVALID_REQUEST', message: 'Invalid staff scheduling command.' });
}

function uuid(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) invalid();
  return value.toLowerCase();
}

function fields(body: object, allowed: string[]): void {
  if (Object.keys(body).some((key) => !allowed.includes(key))) invalid();
}

function week(value: unknown): WorkingDay[] {
  if (!Array.isArray(value) || value.length !== 7) invalid();
  const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  const days = value.map((item: unknown) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) invalid();
    fields(item, ['weekday', 'opensAt', 'closesAt', 'active']);
    const { weekday, opensAt, closesAt, active } = item as Record<string, unknown>;
    if (typeof weekday !== 'number' || !Number.isInteger(weekday) || weekday < 0 || weekday > 6 || typeof active !== 'boolean') invalid();
    if (!active) return { weekday, active, opensAt: null, closesAt: null };
    if (typeof opensAt !== 'string' || typeof closesAt !== 'string' || !time.test(opensAt) || !time.test(closesAt) || opensAt >= closesAt) invalid();
    return { weekday, active, opensAt, closesAt };
  });
  if (new Set(days.map((day) => day.weekday)).size !== 7) invalid();
  return days.sort((a, b) => a.weekday - b.weekday);
}

function command(body: unknown): StaffSchedulingCommand {
  if (!body || typeof body !== 'object' || Array.isArray(body)) invalid();
  const { action, expectedVersion, staffId, employeeId, requestId, decision, kind, days } = body as Record<string, unknown>;
  if (action === 'RESOLVE') {
    fields(body, ['action', 'requestId', 'decision']);
    if (decision !== 'APPROVE' && decision !== 'REJECT') invalid();
    return { action, requestId: uuid(requestId), decision };
  }
  if (typeof expectedVersion !== 'number' || !Number.isSafeInteger(expectedVersion) || expectedVersion < 1) invalid();
  switch (action) {
    case 'LINK':
      fields(body, ['action', 'staffId', 'expectedVersion', 'employeeId']);
      return { action, staffId: uuid(staffId), expectedVersion, employeeId: uuid(employeeId) };
    case 'SET_HOURS':
      fields(body, ['action', 'staffId', 'expectedVersion', 'days']);
      return { action, staffId: uuid(staffId), expectedVersion, days: week(days) };
    case 'REQUEST':
      fields(body, ['action', 'expectedVersion', 'kind', 'days']);
      if (kind === 'CONFIRM' && days == null) return { action, expectedVersion, kind, days: null };
      if (kind === 'CHANGE') return { action, expectedVersion, kind, days: week(days) };
      invalid();
    default:
      invalid();
  }
}

@ApiTags('Clinic schedule')
@ApiBearerAuth(SWAGGER_BEARER_AUTH)
@Controller('v1/clinic/:clinicId/locations/:locationId/staff-scheduling')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.CLINIC_ADMIN, Role.CLINIC_VETERINARIAN)
export class StaffSchedulingController {
  constructor(private readonly service: StaffSchedulingService) {}

  @Get()
  @ApiOperation({ summary: 'Read the branch physician schedules as administrator or only your own as veterinarian' })
  @ApiOkResponse({ description: 'Clinic and timezone, branch role, visible staff with weekly hours, candidate accounts and requests.' })
  @ApiForbiddenResponse({ description: 'An active administrator or veterinarian membership in the location is required.' })
  read(
    @CurrentUser() employee: JwtPayload,
    @Param('clinicId', ParseUUIDPipe) clinicId: string,
    @Param('locationId', ParseUUIDPipe) locationId: string,
  ) {
    return this.service.read(employee, clinicId, locationId);
  }

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Administrators link physicians, set hours and resolve requests. Veterinarians request confirmation or changes.' })
  @ApiBody({ schema: { type: 'object', required: ['action'], additionalProperties: false, properties: {
    action: { type: 'string', enum: ['LINK', 'SET_HOURS', 'REQUEST', 'RESOLVE'] },
    staffId: { type: 'string', format: 'uuid', description: 'Required for LINK and SET_HOURS.' },
    employeeId: { type: 'string', format: 'uuid', description: 'Required for LINK.' },
    expectedVersion: { type: 'integer', minimum: 1, description: 'Current staff version for LINK, SET_HOURS or REQUEST.' },
    kind: { type: 'string', enum: ['CONFIRM', 'CHANGE'], description: 'Required for REQUEST.' },
    days: { type: 'array', minItems: 7, maxItems: 7, description: 'Required for SET_HOURS and CHANGE, Sunday is 0. Times are local HH:mm.',
      items: { type: 'object', required: ['weekday', 'active'], properties: {
        weekday: { type: 'integer', minimum: 0, maximum: 6 }, active: { type: 'boolean' },
        opensAt: { type: 'string', nullable: true }, closesAt: { type: 'string', nullable: true },
      } } },
    requestId: { type: 'string', format: 'uuid', description: 'Required for RESOLVE.' },
    decision: { type: 'string', enum: ['APPROVE', 'REJECT'], description: 'Required for RESOLVE.' },
  } } })
  @ApiNoContentResponse()
  @ApiForbiddenResponse({ description: 'Action not allowed for this location, role or linked account.' })
  @ApiConflictResponse({ description: 'Stale version, active reservation, scheduling conflict or conflicting idempotency key.' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, schema: { type: 'string', format: 'uuid' } })
  execute(
    @CurrentUser() employee: JwtPayload,
    @Param('clinicId', ParseUUIDPipe) clinicId: string,
    @Param('locationId', ParseUUIDPipe) locationId: string,
    @Headers('idempotency-key') key: string | undefined,
    @Body() body: unknown,
  ) {
    return this.service.execute(employee, clinicId, locationId, uuid(key), command(body));
  }
}
