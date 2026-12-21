import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { chromium } from '../clinic-portal/node_modules/playwright/index.mjs';
import { createVetoraServer } from './server.mjs';

async function listen(t, server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  return `http://127.0.0.1:${server.address().port}`;
}

async function pageFor(browser, width, errors) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  page.setDefaultTimeout(9000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.url().includes('/media/') && !response.ok()) errors.push(response.url());
  });
  await page.route('https://yandex.ru/**', route => route.fulfill({ body: 'Карта' }));
  return page;
}

test('demo uses Iteration 35 navigation, comparison and exact fixtures through the booking form', async t => {
  const origin = await listen(t, createVetoraServer({ demo: true }));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  for (const width of [390, 1440]) {
    const errors = [];
    const writes = [];
    const page = await pageFor(browser, width, errors);
    page.on('request', request => {
      if (request.method() !== 'GET') writes.push(request.url());
    });
    await page.goto(origin);
    await page.getByRole('heading', { name: 'Поиск по клиникам, врачам и услугам' }).waitFor();
    const query = page.locator('#hero-query');
    await query.fill('приём терапевта');
    await page.locator('#hero-search').getByRole('button', { name: 'Найти', exact: true }).click();
    await page.getByRole('heading', { name: /Результаты по запросу/ }).waitFor();
    await page.goto(origin + '/#clinics');
    const branches = page.locator('.v-clinic-result');
    assert.equal(await branches.count(), 5);
    await branches.nth(0).getByRole('button', { name: 'Сравнить' }).click();
    await branches.nth(1).getByRole('button', { name: 'Сравнить' }).click();
    await page.getByRole('button', { name: 'Сравнить (2)', exact: true }).click();
    await page.getByRole('dialog').getByRole('heading', { name: 'Сравнение клиник' }).waitFor();
    assert.equal(await page.getByRole('dialog').locator('h3').count(), 2);
    await page.keyboard.press('Escape');
    await branches.first().locator('h2 a').click();
    await page.locator('.vx-gallery-layout').waitFor();
    const schedule = page.locator('#vx-clinic-booking');
    const slot = schedule.locator('[data-action=v-clinic-slot]').first();
    for (const date of [1, 2, 3, 4, 5, 0]) {
      if (await slot.count()) break;
      await schedule.locator(`[data-offset="${date}"]`).click();
    }
    const time = await slot.getAttribute('data-time');
    await slot.click();
    await page.locator('#auth-phone').fill('+79991234567');
    await page.locator('#auth-form button[type=submit]').click();
    await page.locator('#auth-code').fill('000000');
    await page.locator('#code-form button[type=submit]').click();
    assert.equal(await page.locator('#booking-time').inputValue(), time);
    await page.locator('#booking-fullname').fill('Тестовый владелец');
    await page.locator('#booking-form button[type=submit]').click();
    await page.getByRole('heading', { name: 'Заявка сохранена в этой вкладке' }).waitFor();
    await page.getByText('Записи на приём', { exact: true }).click();
    assert.match(await page.getByRole('dialog').innerText(), new RegExp(time));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.deepEqual(errors, []);
    assert.deepEqual(writes, []);
    await page.close();
  }
});

test('physician profiles keep the exact branch, service and slot through booking and cancellation', async t => {
  const origin = await listen(t, createVetoraServer({ demo: true }));
  const browser = await chromium.launch();
  t.after(() => browser.close());

  for (const width of [390, 1440]) {
    const errors = [];
    const writes = [];
    const page = await pageFor(browser, width, errors);
    page.on('request', request => {
      if (request.method() !== 'GET') writes.push(request.url());
    });
    try {
      await page.goto(origin);
      await page.locator('#hero-query').waitFor();
      const fixture = await page.evaluate(() => {
        const { clinics, doctors } = window.VETORA_EXPERIENCE;
        const clinic = clinics.find(item => item.name === 'Клевер Лап · Парковый');
        const doctor = doctors.find(item => item.clinicId === clinic.id && item.name === 'Андрей Ветров');
        return { clinicId: clinic.id, clinicName: clinic.name, doctorId: doctor.id, doctorName: doctor.name,
          providerId: doctor.providerId, serviceIds: doctor.services };
      });
      assert.ok(fixture.serviceIds.length > 1);
      const profile = page.locator('[data-doctor-profile]');
      const dialog = page.getByRole('dialog');
      const query = page.locator('#hero-query');
      await query.fill(fixture.doctorName);
      await page.locator(`[data-suggest-kind="doctor"][data-suggest-id="${fixture.doctorId}"]`).click();
      await profile.getByRole('heading', { name: fixture.doctorName }).waitFor();
      await profile.getByRole('link', { name: fixture.clinicName }).waitFor();
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      assert.equal(await query.evaluate(node => document.activeElement === node), true);

      await page.goto(origin + '/#search?' + new URLSearchParams({ q: fixture.doctorName }));
      const searchCard = page.locator('[data-doctor-profile-card].doctor-card').first();
      await searchCard.locator('[data-doctor-profile-trigger]').filter({ has: page.locator('img') }).click();
      await profile.getByRole('heading', { name: fixture.doctorName }).waitFor();
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });

      await page.goto(origin + '/#clinic?' + new URLSearchParams({ clinic: fixture.clinicId }));
      const branchCard = page.locator('#vx-clinic-doctors [data-doctor-profile-card]').filter({ hasText: fixture.doctorName });
      const nameButton = branchCard.getByRole('button', { name: fixture.doctorName, exact: true });
      await nameButton.focus();
      await nameButton.press('Enter');
      await profile.getByRole('heading', { name: fixture.doctorName }).waitFor();
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      assert.equal(await nameButton.evaluate(node => document.activeElement === node), true);

      await page.goto(origin + '/#doctors?' + new URLSearchParams({ q: fixture.doctorName }));
      const directoryCard = page.locator(`[data-doctor-profile-card][data-v24-doctor="${fixture.doctorId}"]`);
      const photo = directoryCard.locator('[data-doctor-profile-trigger]').filter({ has: page.locator('img') });
      await photo.click();
      await profile.getByRole('heading', { name: fixture.doctorName }).waitFor();
      const service = profile.locator('#doctor-profile-service');
      const initialService = await service.inputValue();
      const selectedService = fixture.serviceIds.find(id => id !== initialService);
      assert.ok(selectedService);
      await service.selectOption(selectedService);
      const firstWindow = await page.evaluate(({ clinicId, providerId, serviceId }) => {
        const branch = window.VETORA_EXPERIENCE.clinics.find(item => item.id === clinicId);
        return branch.availability[serviceId].slots.find(slot => slot.doctorId === providerId && Date.parse(slot.startsAt) > Date.now());
      }, { ...fixture, serviceId: selectedService });
      assert.ok(firstWindow);
      await profile.locator(`[data-action="doctor-profile-date"][data-date="${firstWindow.localDate}"]`).waitFor();
      const exactSlot = profile.locator(`[data-action="doctor-profile-slot"][data-slot-id="${firstWindow.id}"]`);
      await exactSlot.waitFor();
      assert.equal(await exactSlot.getAttribute('data-date'), firstWindow.localDate);
      assert.equal(await exactSlot.getAttribute('data-time'), firstWindow.localTime);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);

      await exactSlot.click();
      await page.locator('#auth-phone').fill('+79991234567');
      await page.locator('#auth-form button[type=submit]').click();
      await page.locator('#auth-code').fill('000000');
      await page.locator('#code-form button[type=submit]').click();
      assert.match(await page.locator('#booking-doctor').textContent(), new RegExp(fixture.doctorName));
      assert.equal(await page.locator('#booking-service').inputValue(), selectedService);
      assert.equal(await page.locator('#booking-date').inputValue(), firstWindow.localDate);
      assert.equal(await page.locator('#booking-time').inputValue(), firstWindow.localTime);
      await page.locator('#booking-fullname').fill('Тестовый владелец');
      await page.locator('#booking-form button[type=submit]').click();
      await dialog.getByRole('heading', { name: 'Заявка сохранена в этой вкладке' }).waitFor();
      await page.keyboard.press('Escape');

      await photo.click();
      await service.selectOption(selectedService);
      assert.equal(await exactSlot.count(), 0);
      await page.keyboard.press('Escape');
      await page.locator('#header [data-action="account"]').first().click();
      await dialog.locator('[data-action="booking-view"]').click();
      await dialog.locator('[data-action="remove-appointment"]').click();
      await dialog.getByText('Запись отменена', { exact: true }).last().waitFor();
      await page.keyboard.press('Escape');

      await photo.click();
      await service.selectOption(selectedService);
      await exactSlot.waitFor();
      assert.deepEqual(errors, []);
      assert.deepEqual(writes, []);
    } finally {
      await page.close();
    }
  }
});

test('connected guest reads the CRM state for each receipt, including after reload and lost acknowledgement', async t => {
  const clinicId = '11111111-1111-4111-8111-111111111111';
  const locationId = '22222222-2222-4222-8222-222222222222';
  const serviceId = '33333333-3333-4333-8333-333333333333';
  const slotId = '44444444-4444-4444-8444-444444444444';
  const idempotencyKey = '55555555-5555-4555-8555-555555555555';
  const receiptToken = 'gbr_' + 't'.repeat(43);
  const receiptToken2 = 'gbr_' + 'u'.repeat(43);
  const secondSlotId = '66666666-6666-4666-8666-666666666666';
  const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(Date.now() + 86_400_000);
  const startsAt = new Date(localDate + 'T13:30:00+03:00').toISOString();
  const secondStartsAt = new Date(localDate + 'T15:00:00+03:00').toISOString();
  const expiresAt = new Date(Date.now() + 172_800_000).toISOString();
  const clinic = { clinicId, locationId, name: 'Тестовый филиал', address: 'Тестовый адрес', phone: null };
  const service = { serviceId, name: 'Консультация терапевта', supportedSpecies: ['CAT'], price: { kind: 'INFORMATIONAL', amount: '1200.00', currency: 'RUB' } };
  const publicPath = '/v1/public/clinic-catalog';
  const branchPath = `${publicPath}/${clinicId}/locations/${locationId}`;
  const commands = [];
  let published = false;
  let availabilityReads = 0;
  const contexts = new Map();
  const held = new Map();
  const status = new Map([[slotId, 'PENDING_CONFIRMATION'], [secondSlotId, 'PENDING_CONFIRMATION']]);
  const upstream = await listen(t, createServer(async (req, res) => {
    const send = (status, body) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
    if (req.url === publicPath) return send(200, { clinics: [clinic] });
    if (req.url === branchPath) return send(200, { ...clinic, services: [service] });
    if (req.url === `${branchPath}/services/${serviceId}/availability`) {
      availabilityReads++;
      return send(200, { slots: published ? [
        { slotId, expectedVersion: 3, startsAt, localDate, localTime: '13:30' },
        { slotId: secondSlotId, expectedVersion: 1, startsAt: secondStartsAt, localDate, localTime: '15:00' },
      ] : [] });
    }
    if (req.url === '/v1/guest/booking-status') {
      const id = held.get(req.headers['x-guest-receipt']);
      if (!id) return send(404, { code: 'GUEST_RECEIPT_INVALID' });
      return send(200, { slotId: id, status: status.get(id), aggregateVersion: 2,
        clinicName: clinic.name, address: clinic.address, serviceName: service.name,
        startsAt: id === slotId ? startsAt : secondStartsAt, timezone: 'Europe/Moscow', receiptExpiresAt: expiresAt });

    }
    if (req.method !== 'POST') return send(404, {});
    let body = '';
    for await (const chunk of req) body += chunk;
    commands.push({ path: req.url, method: req.method, body: JSON.parse(body), headers: req.headers });
    if (req.url === '/v1/guest/booking-contexts') {
      const token = [receiptToken, receiptToken2, 'gbr_' + 'v'.repeat(43)][contexts.size];
      contexts.set(token, Date.now());
      return send(201, { receiptToken: token, idempotencyKey, expiresAt });
    }
    if (req.url === '/v1/guest/booking-holds') {
      const token = req.headers['x-guest-receipt'];
      if (!(Date.now() - contexts.get(token) >= 1000)) return send(429, { code: 'GUEST_TRY_LATER' });
      const { slotId: id } = JSON.parse(body);
      held.set(token, id);
      if (id === slotId) {
        req.socket.destroy();
        return;
      }
      return send(201, { booking: { slotId: id, status: status.get(id) }, receiptExpiresAt: expiresAt });
    }
    return send(404, {});
  }));
  const origin = await listen(t, createVetoraServer({ catalogOrigin: upstream }));
  const invalid = await fetch(origin + '/api/guest/booking-contexts', {
    method: 'POST', headers: { Origin: 'https://elsewhere.invalid', 'Content-Type': 'application/json' }, body: '{}',
  });
  assert.equal(invalid.status, 403);
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const errors = [];
  const page = await pageFor(browser, 390, errors);
  await page.goto(origin + '/#clinic?clinic=' + locationId);
  await page.getByRole('heading', { name: clinic.name }).waitFor();
  assert.equal(await page.locator('#vx-clinic-reviews').count(), 0);
  assert.doesNotMatch(await page.locator('body').innerText(), /демо|прототип|создать аккаунт/i);
  const schedule = page.locator('#vx-clinic-booking');
  await schedule.getByText('На выбранную дату нет свободного времени', { exact: true }).waitFor();
  assert.equal(availabilityReads, 1);
  published = true;
  await schedule.getByRole('button', { name: 'Обновить расписание' }).click();
  const bookingSlot = schedule.getByRole('button', { name: '13:30', exact: true });
  await bookingSlot.click();
  assert.equal(availabilityReads, 2);
  const booking = page.getByRole('dialog');
  const dateAndTime = booking.locator('dl.booking-form-grid');
  assert.deepEqual(await dateAndTime.locator('dd').allTextContents(), [localDate.split('-').reverse().join('.'), '13:30']);
  await booking.getByRole('button', { name: 'Отменить', exact: true }).click();
  await booking.waitFor({ state: 'hidden' });
  assert.equal(await bookingSlot.evaluate(node => document.activeElement === node), true);
  assert.equal(commands.length, 0);
  await bookingSlot.click();
  async function submit() {
    await page.locator('#guest-fullname').fill('Тестовый владелец');
    await page.locator('#guest-phone').fill('+79991234567');
    await page.locator('#guest-pet').fill('Тест');
    assert.deepEqual(await page.locator('#guest-species option').allTextContents(), ['Выберите вид', 'Кошка']);
    await page.locator('#guest-species').selectOption('CAT');
    for (const checkbox of await page.getByRole('dialog').getByRole('checkbox').all()) await checkbox.check();
    await page.getByRole('button', { name: 'Отправить заявку' }).click();
  }
  await submit();
  await page.getByText('Ответ не получен. Проверьте статус этой заявки.').waitFor();
  assert.deepEqual(commands.map(command => command.path), ['/v1/guest/booking-contexts', '/v1/guest/booking-holds']);
  assert.deepEqual(commands[0].body, { clinicId, locationId, serviceId });
  assert.equal(commands[1].body.slotId, slotId);
  assert.equal(commands[1].body.expectedSlotVersion, 3);
  assert.equal(commands[1].headers['idempotency-key'], idempotencyKey);
  assert.equal(commands[1].headers['x-guest-receipt'], receiptToken);
  assert.equal(commands[1].headers.cookie, undefined);
  await page.keyboard.press('Escape');
  await schedule.getByRole('button', { name: '15:00', exact: true }).click();
  await submit();
  await page.getByText('Клиника ещё не подтвердила заявку', { exact: true }).waitFor();
  assert.equal(commands.length, 4);
  assert.equal(commands[3].body.slotId, secondSlotId);
  await page.reload();
  await page.getByRole('button', { name: 'Статус заявки', exact: true }).first().click();
  const select = page.locator('#guest-receipt');
  assert.equal(await select.locator('option').count(), 2);
  await select.selectOption({ label: 'Консультация терапевта · ' + localDate.split('-').reverse().join('.') + ' 13:30' });
  status.set(slotId, 'CONFIRMED');
  await page.getByRole('button', { name: 'Проверить статус' }).click();
  await page.getByText('Запись подтверждена клиникой', { exact: true }).waitFor();
  await page.locator('.guest-visit-summary').getByText('Тестовый адрес', { exact: true }).waitFor();
  status.set(slotId, 'CANCELLED');
  await page.getByRole('button', { name: 'Проверить статус' }).click();
  await page.getByText('Запись отменена', { exact: true }).waitFor();
  assert.equal(commands.length, 4);
  await page.keyboard.press('Escape');
  await schedule.getByRole('button', { name: '13:30', exact: true }).click();
  const contextResponse = page.waitForResponse(response => response.url().endsWith('/api/guest/booking-contexts'));
  const dismissedHold = page.waitForRequest(request => request.url().endsWith('/api/guest/booking-holds'), { timeout: 1700 })
    .then(() => true, error => {
      if (error.name !== 'TimeoutError') throw error;
      return false;
    });
  await submit();
  await contextResponse;
  await page.keyboard.press('Escape');
  assert.equal(await dismissedHold, false);
  assert.equal(commands.length, 5);
  assert.equal(commands[4].path, '/v1/guest/booking-contexts');
  assert.deepEqual(errors, []);
});
