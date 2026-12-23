import { BadRequestException, Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiConflictResponse, ApiForbiddenResponse, ApiHeader, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtPayload, Role } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SWAGGER_BEARER_AUTH } from '../openapi/openapi';
import { StaffAdjustments, WorkingDay } from './schedule-policy';
import { SchedulePreview, StaffSchedulingCommand, StaffSchedulingService } from './staff-scheduling.service';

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

const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function object(value: unknown, allowed: string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid();
  fields(value, allowed);
  return value as Record<string, unknown>;
}

function dateKey(value: unknown): string {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) invalid();
  const date = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) invalid();
  return value;
}

function interval(start: unknown, end: unknown) {
  if (typeof start !== 'string' || typeof end !== 'string' || !time.test(start) || !time.test(end) || start >= end) invalid();
  return { start, end };
}

function adjustments(value: unknown): StaffAdjustments {
  const input = object(value, ['breakTime', 'exceptions']);
  const pause = input.breakTime === null ? null : object(input.breakTime, ['start', 'end']);
  if (!Array.isArray(input.exceptions)) invalid();
  const dates = new Set<string>();
  const exceptions = input.exceptions.map((item: unknown) => {
    const row = object(item, ['date', 'opensAt', 'closesAt', 'reason']);
    const date = dateKey(row.date);
    if (dates.has(date) || typeof row.reason !== 'string' || row.reason.length > 100 || row.reason.includes('\0')) invalid();
    dates.add(date);
    const hours = row.opensAt === null && row.closesAt === null ? null : interval(row.opensAt, row.closesAt);
    return { date, opensAt: hours?.start ?? null, closesAt: hours?.end ?? null, reason: row.reason.trim() };
  });
  return { breakTime: pause && interval(pause.start, pause.end), exceptions: exceptions.sort((a, b) => a.date.localeCompare(b.date)) };
}

function preview(body: unknown): SchedulePreview {
  const { staffId, expectedVersion, date, draft } = object(body, ['staffId', 'expectedVersion', 'date', 'draft']);
  if (typeof expectedVersion !== 'number' || !Number.isSafeInteger(expectedVersion) || expectedVersion < 1) invalid();
  const input: SchedulePreview = { staffId: uuid(staffId), expectedVersion, date: dateKey(date) };
  if (draft !== undefined) {
    const proposal = object(draft, ['days', 'adjustments']);
    input.draft = { days: proposal.days === undefined ? undefined : week(proposal.days), adjustments: adjustments(proposal.adjustments) };
  }
  return input;
}

function week(value: unknown): WorkingDay[] {
  if (!Array.isArray(value) || value.length !== 7) invalid();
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
      fields(body, ['action', 'staffId', 'expectedVersion', 'days', 'adjustments']);
      if (days === undefined && !('adjustments' in body)) invalid();
      return { action, staffId: uuid(staffId), expectedVersion, days: days === undefined ? undefined : week(days),
        ...('adjustments' in body ? { adjustments: adjustments(body.adjustments) } : {}) };
    case 'REQUEST':
      fields(body, ['action', 'expectedVersion', 'kind', 'days']);
      if (kind === 'CONFIRM' && days == null) return { action, expectedVersion, kind, days: null };
      if (kind === 'CHANGE') return { action, expectedVersion, kind, days: week(days) };
      invalid();
    default:
      invalid();
  }
}

const adjustmentsSchema = {
  type: 'object', additionalProperties: false, required: ['breakTime', 'exceptions'],
  description: 'Local clinic time. Omit to preserve existing rules. Explicit null break and empty exceptions clear them.',
  properties: {
    breakTime: { type: 'object', nullable: true, required: ['start', 'end'],
      properties: { start: { type: 'string' }, end: { type: 'string' } } },
    exceptions: { type: 'array', items: { type: 'object', required: ['date', 'opensAt', 'closesAt', 'reason'],
      properties: { date: { type: 'string', format: 'date' }, reason: { type: 'string', maxLength: 100 },
        opensAt: { type: 'string', nullable: true }, closesAt: { type: 'string', nullable: true } } } },
  },
};

@ApiTags('Clinic schedule')
@ApiBearerAuth(SWAGGER_BEARER_AUTH)
@Controller('v1/clinic/:clinicId/locations/:locationId/staff-scheduling')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.CLINIC_ADMIN, Role.CLINIC_VETERINARIAN)
export class StaffSchedulingController {
  constructor(private readonly service: StaffSchedulingService) {}

  @Get()
  @ApiOperation({ summary: 'Read the branch physician schedules as administrator or only your own as veterinarian' })
  @ApiOkResponse({ description: 'Clinic, timezone and local date, branch role, visible staff with weekly hours, recurring break and date exceptions, candidate accounts and requests.' })
  @ApiForbiddenResponse({ description: 'An active administrator or veterinarian membership in the location is required.' })
  read(
    @CurrentUser() employee: JwtPayload,
    @Param('clinicId', ParseUUIDPipe) clinicId: string,
    @Param('locationId', ParseUUIDPipe) locationId: string,
  ) {
    return this.service.read(employee, clinicId, locationId);
  }

  @Post('preview')
  @Roles(Role.CLINIC_ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Compare saved and proposed availability for one specialist on a local date without publishing slots' })
  @ApiBody({ schema: { type: 'object', required: ['staffId', 'date', 'expectedVersion'], properties: {
    staffId: { type: 'string', format: 'uuid' }, date: { type: 'string', format: 'date' },
    expectedVersion: { type: 'integer', minimum: 1 },
    draft: { type: 'object', required: ['adjustments'], properties: {
      days: { type: 'array', minItems: 7, maxItems: 7, items: { type: 'object', description: 'As in SET_HOURS.' } },
      adjustments: adjustmentsSchema,
    } },
  } } })
  @ApiOkResponse({ description: 'Active services and available branch slots with published and draft flags. publicProfile indicates doctor publication consent.' })
  @ApiForbiddenResponse({ description: 'Only current branch administrators can preview availability.' })
  @ApiConflictResponse({ description: 'Stale staff version.' })
  preview(
    @CurrentUser() employee: JwtPayload,
    @Param('clinicId', ParseUUIDPipe) clinicId: string,
    @Param('locationId', ParseUUIDPipe) locationId: string,
    @Body() body: unknown,
  ) {
    return this.service.preview(employee, clinicId, locationId, preview(body));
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
    days: { type: 'array', minItems: 7, maxItems: 7, description: 'Required for CHANGE. In SET_HOURS omit only with adjustments to preserve the current week. Sunday is 0, local HH:mm.',
      items: { type: 'object', required: ['weekday', 'active'], properties: {
        weekday: { type: 'integer', minimum: 0, maximum: 6 }, active: { type: 'boolean' },
        opensAt: { type: 'string', nullable: true }, closesAt: { type: 'string', nullable: true },
      } } },
    adjustments: adjustmentsSchema,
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
