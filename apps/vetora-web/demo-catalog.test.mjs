import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { chromium } from '../clinic-portal/node_modules/playwright/index.mjs';
import { createDemoCatalogReader } from './demo-catalog.mjs';
import { createVetoraServer } from './server.mjs';

const root = '/api/catalog';
const details = ({ clinicId, locationId }) => `${root}/${clinicId}/locations/${locationId}`;

test('demo data keeps branch, service, physician and future slot scopes consistent', async () => {
  const now = new Date('2026-11-24T13:00:00.000Z');
  const read = createDemoCatalogReader({ now: () => now });
  const result = path => read(path, new URLSearchParams());
  const { data: { clinics } } = await result(root);
  assert.equal(clinics.length, 9);
  assert.deepEqual(['medium', 'large', 'major'].map(scale => clinics.filter(clinic => clinic.scale === scale).length), [1, 3, 5]);
  assert.deepEqual(clinics.map(({ city, district }) => [city, district]), [
    ['Казань', 'Вахитовский район'],
    ['Санкт-Петербург', 'Петроградский район'],
    ['Санкт-Петербург', 'Выборгский район'],
    ['Санкт-Петербург', 'Московский район'],
    ['Москва', 'район Хамовники'],
    ['Москва', 'район Строгино'],
    ['Москва', 'район Сокол'],
    ['Москва', 'район Марьино'],
    ['Москва', 'Бутырский район'],
  ]);
  assert.ok(clinics.every(({ address, city, district, phone }) =>
    address.startsWith(`${city}, ${district} · условный адрес: `) && phone === null));
  assert.equal(new Set(clinics.map(clinic => clinic.photo)).size, clinics.length);
  const identities = new Set();
  const appointmentsByDoctorDay = new Map();
  const timezoneOffset = 3 * 60 * 60 * 1000;
  const minutesOf = time => {
    const [hour, minute] = time.split(':').map(Number);
    return hour * 60 + minute;
  };
  for (const summary of clinics) {
    const { data: clinic } = await result(details(summary));
    const [opening, closing] = clinic.hours.split('–').map(minutesOf);
    const allIds = new Set(clinic.services.map(service => service.serviceId));
    for (const doctor of clinic.doctors) {
      identities.add(doctor.doctorId);
      assert.ok(doctor.serviceIds.every(id => allIds.has(id)));
    }
    for (const service of clinic.services) {
      const path = `${details(clinic)}/services/${service.serviceId}/availability`;
      const { data: { slots } } = await result(path);
      assert.ok(slots.length, service.name);
      const countsByDoctorDay = new Map();
      for (const slot of slots) {
        const doctor = clinic.doctors.find(doctor => doctor.doctorId === slot.doctorId);
        assert.ok(doctor?.serviceIds.includes(service.serviceId));
        const start = Date.parse(slot.startsAt);
        assert.ok(start > now.getTime());
        assert.equal(slot.id, `${service.serviceId}:${doctor.doctorId}:${slot.startsAt}`);
        const civil = new Date(start + timezoneOffset).toISOString();
        const date = civil.slice(0, 10);
        const minute = minutesOf(civil.slice(11, 16));
        assert.ok(date >= '2026-11-24' && date <= '2026-11-30', 'Only seven local dates are offered');
        assert.ok(minute >= opening && minute + service.minutes <= closing, 'Entire visit fits within opening hours');
        const key = `${doctor.doctorId}:${date}`;
        const appointments = appointmentsByDoctorDay.get(key) || [];
        appointments.push({ start: minute, end: minute + service.minutes, branch: clinic.locationId });
        appointmentsByDoctorDay.set(key, appointments);
        if (date > '2026-11-24') countsByDoctorDay.set(key, (countsByDoctorDay.get(key) || 0) + 1);
      }
      assert.ok(countsByDoctorDay.size > 0);
      assert.ok([...countsByDoctorDay.values()].every(count => count === 3), 'Each full service shift has three windows');
      const doctorId = slots[0].doctorId;
      const scoped = await read(path, new URLSearchParams({ doctorId }));
      assert.deepEqual(scoped.data.slots, slots.filter(slot => slot.doctorId === doctorId));
      assert.equal((await read(path, new URLSearchParams({ doctorId: 'unknown' }))).status, 404);
    }
  }
  for (const appointments of appointmentsByDoctorDay.values()) {
    assert.equal(new Set(appointments.map(visit => visit.branch)).size, 1, 'One branch per physician and local date');
    appointments.sort((a, b) => a.start - b.start);
    for (let i = 1; i < appointments.length; i++) {
      assert.ok(appointments[i - 1].end <= appointments[i].start, 'A physician’s services cannot overlap');
    }
  }
  assert.equal(identities.size, 12);
  assert.equal((await result(details({ ...clinics[0], locationId: clinics[1].locationId }))).status, 404);
  assert.throws(() => createVetoraServer({ demo: true, catalogOrigin: 'http://127.0.0.1:3368' }));
});

test('synthetic preview runs from search to slot selection with generated photos and no writes', async t => {
  const server = createVetoraServer({ demo: true }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const url = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(url + '/catalog.js')).status, 404);
  assert.equal((await fetch(url + '/app.js')).status, 200);
  assert.equal((await fetch(url + '/v1/guest/booking-holds', { method: 'POST' })).status, 405);
  for (const path of ['/demo-media/demo-clinics.png', '/demo-media/demo-doctors.png']) {
    assert.equal((await fetch(url + path, { method: 'HEAD' })).status, 200);
  }
  const browser = await chromium.launch();
  t.after(() => browser.close());
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(7000);
    const errors = [], writes = [], failed = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => {
      if (request.method() !== 'GET') writes.push(request.url());
    });
    page.on('response', response => { if (response.status() >= 400) failed.push(response.url()); });
    await page.goto(url + '/catalog');
    assert.equal(await page.getByText('Деморежим Vetora.', { exact: true }).count(), 0);
    const branches = page.locator('#catalog-results article');
    await branches.nth(8).waitFor();
    assert.equal(await branches.count(), 9);
    await page.screenshot({ path: `/tmp/vetora-synthetic-catalog-${width}.png` });
    await branches.nth(0).getByRole('button', { name: /Сравнить/ }).click();
    await branches.nth(1).getByRole('button', { name: /Сравнить/ }).click();
    await page.getByRole('button', { name: 'Открыть сравнение' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('.demo-branch-photo').nth(1).waitFor();
    await dialog.getByRole('button', { name: 'Закрыть' }).click();
    await page.getByRole('button', { name: 'Сбросить выбор' }).click();
    const query = page.getByRole('searchbox');
    await query.fill('санкт петербург выборгский');
    await branches.getByText('Клевер Лап · Парковый', { exact: true }).waitFor();
    assert.equal(await branches.count(), 1);
    await page.getByRole('button', { name: 'Сбросить поиск' }).click();
    const scale = page.getByRole('combobox', { name: 'Масштаб клиники' });
    await scale.selectOption('major');
    assert.equal(await branches.count(), 5);
    await query.fill('приём терапевта');
    const offers = page.locator('#service-offers article');
    await offers.nth(4).waitFor();
    assert.equal(await offers.count(), 5);
    await offers.getByRole('link').first().click();
    await page.getByRole('heading', { name: 'Врачи филиала' }).waitFor();
    assert.equal(await page.locator('.demo-doctor-photo').count(), 5);
    const availability = page.locator('#demo-time-buttons button').first();
    await availability.waitFor();
    await page.getByRole('button', { name: 'Посмотреть время: Ника Снежина' }).click();
    await page.locator('#demo-time-buttons button').first().click();
    await page.getByText(/Вы выбрали время:.*Ника Снежина/).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.screenshot({ path: `/tmp/vetora-synthetic-demo-${width}.png`, fullPage: true });
    assert.deepEqual(errors, []);
    assert.deepEqual(writes, []);
    assert.deepEqual(failed, []);
    await page.close();
  }
});
