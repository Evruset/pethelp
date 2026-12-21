import { expect, test, type BrowserContext } from '@playwright/test';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { decodeJwt, SignJWT } from 'jose';
import type { StaffScheduleCommand, StaffSchedulingSnapshot, StaffWorkingDay } from '../../lib/api/staff-scheduling';

const clinicId = '31111111-1111-4111-8111-111111111111';
const locationId = '32222222-2222-4222-8222-222222222222';
const physicianId = '33333333-3333-4333-8333-333333333333';
const employeeId = '34444444-4444-4444-8444-444444444444';
const newPhysicianId = '36666666-6666-4666-8666-666666666666';
const candidateId = '35555555-5555-4555-8555-555555555555';
const requestId = '37777777-7777-4777-8777-777777777777';
const secret = 'clinic-e2e-secret-at-least-32-bytes';
const prefix = `/clinics/${clinicId}/locations/${locationId}`;
const api = `/api/clinic/${clinicId}/locations/${locationId}/staff-scheduling`;
const upstream = `/v1/clinic/${clinicId}/locations/${locationId}`;
const port = Number(process.env.CLINIC_PORTAL_MOCK_PORT ?? 3212);

let backend: Server;
let snapshot: StaffSchedulingSnapshot;
let commands: { body: StaffScheduleCommand; idempotencyKey?: string; correlationId?: string }[];

test.beforeAll(async () => {
  backend = createServer((request, response) => void handleBackend(request, response).catch(() => send(response, 500, { code: 'MOCK_FAILURE' })));
  await new Promise<void>((resolve) => backend.listen(port, '127.0.0.1', resolve));
});
test.afterAll(async () => {
  await new Promise<void>((resolve, reject) => backend.close((error) => error ? reject(error) : resolve()));
});
test.beforeEach(() => {
  commands = [];
  snapshot = {
    clinic: { name: 'Ветклиника', address: 'Лесная, 5', timezone: 'Europe/Moscow' },
    role: 'CLINIC_ADMIN',
    staff: [
      { staffId: physicianId, displayName: 'Анна Волкова', employeeId, version: 3, days: hours() },
      { staffId: newPhysicianId, displayName: 'Ирина Новикова', employeeId: null, version: 1, days: [] },
    ],
    candidates: [{ employeeId: candidateId }],
    requests: [{ requestId, staffId: physicianId, kind: 'CONFIRM', status: 'PENDING', expectedVersion: 3, days: null, createdAt: '2026-12-18T11:00:00Z' }],
  };
});

test('administrator links a clinic doctor, sets hours and reviews a pending confirmation', async ({ page, context, baseURL }) => {
  await session(context, baseURL, 'CLINIC_ADMIN');
  await page.goto(`${prefix}/staff-scheduling`);
  await expect(page.getByRole('heading', { name: 'Расписание врачей' })).toBeVisible();
  await expect(page.getByText('Лесная, 5 · Europe/Moscow')).toBeVisible();
  await page.getByRole('combobox', { name: 'Врач', exact: true }).selectOption(newPhysicianId);
  await page.getByRole('combobox', { name: 'Учётная запись врача' }).selectOption(candidateId);
  await page.getByRole('button', { name: 'Связать с карточкой' }).click();
  await expect(page.getByRole('status')).toContainText('Учётная запись привязана.');
  await expect(page.getByText(`Привязанный аккаунт ${candidateId}`)).toBeVisible();
  await page.getByRole('checkbox', { name: 'Понедельник' }).check();
  await page.getByLabel('Понедельник, начало').fill('10:00');
  await page.getByRole('button', { name: 'Сохранить рабочие часы' }).click();
  await expect(page.getByRole('status')).toContainText('Рабочие часы сохранены.');

  await page.getByRole('combobox', { name: 'Врач', exact: true }).selectOption(physicianId);
  await page.getByRole('button', { name: 'Одобрить' }).click();
  await expect(page.getByText('Одобрен', { exact: true })).toBeVisible();
  expect(commands.map(({ body }) => body)).toEqual([
    { action: 'LINK', staffId: newPhysicianId, expectedVersion: 1, employeeId: candidateId },
    expect.objectContaining({ action: 'SET_HOURS', staffId: newPhysicianId, expectedVersion: 2,
      days: expect.arrayContaining([{ weekday: 1, opensAt: '10:00', closesAt: '18:00', active: true }]) }),
    { action: 'RESOLVE', requestId, decision: 'APPROVE' },
  ]);
  for (const command of commands) {
    expect(command.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/i);
    expect(command.correlationId).toMatch(/^[0-9a-f-]{36}$/i);
  }
});

test('doctor opens personal scheduling from visits and requests a change only for self', async ({ page, context, baseURL }) => {
  await session(context, baseURL, 'CLINIC_VETERINARIAN', employeeId);
  await page.goto(`${prefix}/vet/visits`);
  await page.getByRole('link', { name: 'Моё расписание' }).click();
  await expect(page.getByRole('heading', { name: 'Анна Волкова' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Врач', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Сохранить рабочие часы' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Одобрить' })).toHaveCount(0);
  await page.getByLabel('Понедельник, начало').fill('11:00');
  await page.getByRole('button', { name: 'Запросить изменение' }).click();
  await expect(page.getByRole('status')).toContainText('Запрос на изменение расписания отправлен.');
  await expect(page.getByText('Изменение рабочих часов', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Понедельник, начало')).toHaveValue('09:00');
  expect(commands[0]?.body).toMatchObject({ action: 'REQUEST', kind: 'CHANGE', expectedVersion: 3,
    days: expect.arrayContaining([{ weekday: 1, opensAt: '11:00', closesAt: '18:00', active: true }]) });
  expect(commands[0]?.body).not.toHaveProperty('staffId');

  const response = await context.request.post(api, {
    headers: { 'Idempotency-Key': randomUUID() },
    data: { action: 'RESOLVE', requestId, decision: 'APPROVE' },
  });
  expect(response.status()).toBe(403);
  expect(commands).toHaveLength(1);
});

test('receptionist cannot read physician schedules or send an explicit republish', async ({ context, baseURL }) => {
  await session(context, baseURL, 'CLINIC_RECEPTIONIST');
  expect((await context.request.get(api)).status()).toBe(403);
  const response = await context.request.post(`/api/clinic/${clinicId}/locations/${locationId}/schedule/slots/${requestId}/reopen`, {
    headers: { 'Idempotency-Key': randomUUID(), 'If-Match': '1' },
  });
  expect(response.status()).toBe(403);
});

async function session(context: BrowserContext, baseURL: string | undefined, role: string, sub = randomUUID()) {
  if (!baseURL) throw new Error('baseURL is required');
  const token = await new SignJWT({ roles: [role], clinicIds: [clinicId], locationIds: [locationId] })
    .setProtectedHeader({ alg: 'HS256' }).setSubject(sub).setExpirationTime('1h').sign(new TextEncoder().encode(secret));
  await context.addCookies([{ name: 'vethelp_clinic_session', value: token, url: baseURL, httpOnly: true, sameSite: 'Lax' }]);
}

async function handleBackend(request: IncomingMessage, response: ServerResponse) {
  const path = new URL(request.url ?? '/', `http://127.0.0.1:${port}`).pathname;
  const token = request.headers.authorization?.replace(/^Bearer /, '');
  const claims = token ? decodeJwt(token) : null;
  const isAdmin = Array.isArray(claims?.roles) && claims.roles.includes('CLINIC_ADMIN');
  if (path === '/v1/auth/session') return send(response, 200, {
    subjectId: claims?.sub ?? 'unknown', roles: claims?.roles ?? [],
    effectiveCapabilities: isAdmin ? ['schedule.read'] : ['clinical.visit.workspace.read'],
    clinicScopes: [{ clinicId, locationId }],
  });
  if (path === `${upstream}/vet/visits`) return send(response, 200, []);
  if (path !== `${upstream}/staff-scheduling`) return send(response, 404, { code: 'NOT_FOUND' });
  if (request.method === 'GET') return send(response, 200, isAdmin ? snapshot : {
    role: 'CLINIC_VETERINARIAN', clinic: snapshot.clinic,
    staff: snapshot.staff.filter((item) => item.employeeId === claims?.sub),
    candidates: [], requests: snapshot.requests.filter((item) => item.staffId === physicianId),
  });
  const buffer: Buffer[] = [];
  for await (const chunk of request) buffer.push(chunk as Buffer);
  const body = JSON.parse(Buffer.concat(buffer).toString('utf8')) as StaffScheduleCommand;
  commands.push({ body, idempotencyKey: request.headers['idempotency-key'] as string, correlationId: request.headers['x-correlation-id'] as string });
  if (body.action === 'LINK' || body.action === 'SET_HOURS') {
    const staff = snapshot.staff.find((item) => item.staffId === body.staffId)!;
    if (body.action === 'LINK') staff.employeeId = body.employeeId;
    else staff.days = body.days;
    staff.version += 1;
  } else if (body.action === 'RESOLVE') {
    const matching = snapshot.requests.find((item) => item.requestId === body.requestId)!;
    matching.status = body.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED';
  } else {
    snapshot.requests.unshift({
      requestId: randomUUID(), staffId: physicianId, kind: body.kind, status: 'PENDING',
      expectedVersion: body.expectedVersion, days: body.kind === 'CHANGE' ? body.days : null, createdAt: new Date().toISOString(),
    });
  }
  response.writeHead(204).end();
}

function send(response: ServerResponse, status: number, data: unknown) {
  response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data));
}

function hours(): StaffWorkingDay[] {
  return Array.from({ length: 7 }, (_, weekday) => ({ weekday, active: weekday === 1, opensAt: weekday === 1 ? '09:00' : null, closesAt: weekday === 1 ? '18:00' : null }));
}
