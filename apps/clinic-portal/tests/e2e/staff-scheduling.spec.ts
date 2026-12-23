import { expect, test, type BrowserContext } from '@playwright/test';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { decodeJwt, SignJWT } from 'jose';
import type { ScheduleDraft, StaffScheduleCommand, StaffSchedulingSnapshot, StaffWorkingDay } from '../../lib/api/staff-scheduling';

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
let previews: { staffId: string; expectedVersion: number; date: string; draft?: Partial<ScheduleDraft> }[];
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
  previews = [];
  snapshot = {
    clinic: { name: 'Ветклиника', address: 'Лесная, 5', timezone: 'Europe/Moscow', today: '2026-12-31' },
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
  await expect(page.getByRole('heading', { name: 'Свободные даты' })).toBeVisible();
  await expect(page.getByText(/Лесная, 5 · Europe\/Moscow/)).toBeVisible();
  await page.getByRole('region', { name: 'График работы специалиста' }).getByRole('combobox', { name: 'Специалист' }).selectOption(newPhysicianId);
  await page.getByRole('combobox', { name: 'Учётная запись врача' }).selectOption(candidateId);
  await page.getByRole('button', { name: 'Связать с карточкой' }).click();
  await expect(page.getByRole('status')).toContainText('Учётная запись привязана.');
  await expect(page.getByText(`Привязанный аккаунт ${candidateId}`)).toBeVisible();
  await page.getByRole('checkbox', { name: 'Понедельник, выходной' }).uncheck();
  await page.getByLabel('Понедельник, начало').fill('10:00');
  await page.getByRole('button', { name: 'Сохранить рабочие часы' }).click();
  await expect(page.getByRole('status')).toContainText('Рабочие часы сохранены.');

  await page.getByRole('region', { name: 'График работы специалиста' }).getByRole('combobox', { name: 'Специалист' }).selectOption(physicianId);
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

test('compares a local draft with actual published times, preserves drafts by specialist and saves date changes', async ({ page, context, baseURL }) => {
  await session(context, baseURL, 'CLINIC_ADMIN');
  await page.goto(`${prefix}/staff-scheduling`);
  const editor = page.getByRole('region', { name: 'График работы специалиста' });
  const preview = page.getByRole('region', { name: 'Предпросмотр свободных дат' });
  const specialist = editor.getByRole('combobox', { name: 'Специалист' });
  await expect(page.getByRole('link', { name: 'Свободные даты' }).first()).toHaveAttribute('aria-current', 'page');
  await expect(preview.getByLabel('Дата приёма')).toHaveValue('2027-01-01');
  await expect(preview.getByText('13:00–13:30')).toBeVisible();
  expect(previews[0]).toEqual({ staffId: physicianId, expectedVersion: 3, date: '2027-01-01' });
  await editor.getByRole('button', { name: 'Добавить перерыв' }).click();
  await expect(preview.getByText('На выбранную дату нет доступных слотов.')).toBeVisible();
  await preview.getByRole('button', { name: 'Опубликовано' }).click();
  await expect(preview.getByText('13:00–13:30')).toBeVisible();
  await preview.getByRole('button', { name: 'Черновик' }).click();
  await editor.getByLabel('Конец перерыва').fill('12:30');
  await expect(page.getByRole('button', { name: 'Сохранить данные' })).toBeDisabled();
  await editor.getByLabel('Конец перерыва').fill('13:45');
  await editor.getByRole('button', { name: 'Добавить дату' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Тип изменения').selectOption('custom');
  await dialog.getByLabel('Начало особой смены').fill('12:00');
  await dialog.getByLabel('Причина или комментарий').fill('Дежурство');
  await dialog.getByRole('button', { name: 'Добавить исключение' }).click();
  await expect(editor.getByText('12:00–18:00')).toBeVisible();
  await editor.getByRole('button', { name: 'Добавить дату' }).click();
  await expect(dialog.getByRole('button', { name: 'Добавить исключение' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await specialist.selectOption(newPhysicianId);
  await expect(editor.getByText('Дежурство')).toHaveCount(0);
  await specialist.selectOption(physicianId);
  await expect(editor.getByText('Дежурство')).toBeVisible();
  const adjustments = { breakTime: { start: '13:00', end: '13:45' },
    exceptions: [{ date: '2027-01-01', opensAt: '12:00', closesAt: '18:00', reason: 'Дежурство' }] };
  expect(commands).toHaveLength(0);
  await page.getByRole('button', { name: 'Сохранить данные' }).click();
  await expect(page.getByRole('status')).toContainText('Рабочие часы сохранены');
  expect(commands[0].body).toMatchObject({ action: 'SET_HOURS', staffId: physicianId, expectedVersion: 3, adjustments });
  await page.reload();
  await expect(editor.getByText('Дежурство')).toBeVisible();
  await editor.getByRole('button', { name: 'Удалить исключение' }).click();
  await editor.getByRole('button', { name: 'Убрать перерыв' }).click();
  await page.getByRole('button', { name: 'Сохранить данные' }).click();
  await expect(page.getByRole('status')).toContainText('Рабочие часы сохранены');
  expect(commands[1].body).toMatchObject({ expectedVersion: 4, adjustments: { breakTime: null, exceptions: [] } });
});

test('does not publish seven days off when adding only a break to an unconfigured physician', async ({ page, context, baseURL }) => {
  await session(context, baseURL, 'CLINIC_ADMIN');
  await page.goto(`${prefix}/staff-scheduling`);
  const editor = page.getByRole('region', { name: 'График работы специалиста' });
  await editor.getByLabel('Специалист').selectOption(newPhysicianId);
  await editor.getByRole('button', { name: 'Добавить перерыв' }).click();
  const adjustments = { breakTime: { start: '13:00', end: '13:30' }, exceptions: [] };
  await expect.poll(() => previews.at(-1)?.draft).toEqual({ adjustments });
  await page.getByRole('button', { name: 'Сохранить данные' }).click();
  await expect(page.getByRole('status')).toContainText('Рабочие часы сохранены');
  expect(commands[0].body).toEqual({ action: 'SET_HOURS', staffId: newPhysicianId, expectedVersion: 1, adjustments });
  expect(snapshot.staff[1].days).toEqual([]);
});

test('selects date, service and preview doctor independently, at phone width', async ({ page, context, baseURL }) => {
  await session(context, baseURL, 'CLINIC_ADMIN');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${prefix}/staff-scheduling`);
  const preview = page.getByRole('region', { name: 'Предпросмотр свободных дат' });
  await expect(preview.getByText('13:00–13:30')).toBeVisible();
  await preview.getByLabel('Услуга').selectOption('vaccine');
  await expect(preview.getByText('На выбранную дату нет доступных слотов.')).toBeVisible();
  await preview.getByRole('button', { name: /2 января/ }).click();
  await expect(preview.getByText('14:00–14:30')).toBeVisible();
  await preview.getByLabel('Специалист').selectOption(newPhysicianId);
  await expect.poll(() => previews.at(-1)?.staffId).toBe(newPhysicianId);
  await expect(page.getByRole('heading', { name: 'Анна Волкова' })).toBeVisible();
  await page.getByRole('button', { name: 'Добавить дату' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Добавить исключение' }).click();
  await expect(page.getByText('Нет приёма', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Сбросить' }).click();
  await expect(page.getByText('Нет приёма', { exact: true })).toHaveCount(0);
  expect(commands).toHaveLength(0);
});

test('removes the editor and preview after the administrator loses branch access', async ({ page, context, baseURL }) => {
  await session(context, baseURL, 'CLINIC_ADMIN');
  await page.goto(`${prefix}/staff-scheduling`);
  await expect(page.getByText('13:00–13:30')).toBeVisible();
  await page.route(`**${api}`, (route) => route.fulfill({ status: 403, json: { code: 'LOCATION_SCOPE_DENIED' } }));
  await page.getByRole('button', { name: 'Обновить окна' }).click();
  await expect(page.locator('main').getByRole('alert')).toContainText('нет доступа');
  await expect(page.getByRole('heading', { name: 'Анна Волкова' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Предпросмотр свободных дат' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Сохранить данные' })).toHaveCount(0);
});

test('doctor opens personal scheduling from visits and requests a change only for self', async ({ page, context, baseURL }) => {
  await session(context, baseURL, 'CLINIC_VETERINARIAN', employeeId);
  await page.goto(`${prefix}/vet/visits`);
  await page.getByRole('link', { name: 'Моё расписание' }).click();
  await expect(page.getByRole('heading', { name: 'Анна Волкова' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'График работы специалиста' }).getByRole('combobox', { name: 'Специалист' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Сохранить рабочие часы' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Одобрить' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Добавить дату' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Предпросмотр свободных дат' })).toHaveCount(0);
  expect((await context.request.post(api, { data: { action: 'PREVIEW', staffId: physicianId } })).status()).toBe(403);
  expect(previews).toHaveLength(0);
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
  if (path === `${upstream}/staff-scheduling/preview` && request.method === 'POST' && isAdmin) {
    const buffer: Buffer[] = [];
    for await (const chunk of request) buffer.push(chunk as Buffer);
    const input = JSON.parse(Buffer.concat(buffer).toString('utf8')) as typeof previews[number];
    previews.push(input);
    const vaccine = input.date === '2027-01-02';
    const serviceId = vaccine ? 'vaccine' : 'exam';
    const start = vaccine ? '11' : '10';
    return send(response, 200, {
      services: [
        { id: 'exam', displayName: 'Осмотр', durationMinutes: 30, priceAmount: '1200', currency: 'RUB' },
        { id: 'vaccine', displayName: 'Вакцинация', durationMinutes: 30, priceAmount: '900', currency: 'RUB' },
      ],
      slots: [{ serviceId, startsAt: `${input.date}T${start}:00:00Z`, endsAt: `${input.date}T${start}:30:00Z`,
        draft: !input.draft?.adjustments?.breakTime, published: true }],
      publicProfile: false,
    });
  }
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
    else {
      if (body.days) staff.days = body.days;
      if (body.adjustments) staff.adjustments = body.adjustments;
    }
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
