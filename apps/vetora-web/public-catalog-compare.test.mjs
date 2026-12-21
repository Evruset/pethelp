import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { chromium } from '../clinic-portal/node_modules/playwright/index.mjs';
import { createVetoraServer } from './server.mjs';

const upstreamPath = '/v1/public/clinic-catalog';
const clinicId = randomUUID();
const clinics = ['Северная', 'Южная', 'Западная', 'Восточная'].map(street => ({
  clinicId, locationId: randomUUID(), name: 'Vetora', address: `ул. ${street}`, phone: null,
}));
const services = ['1000.00', '1500.00', '1700.00', '1900.00'].map(amount => ({
  serviceId: randomUUID(), name: 'Осмотр', price: { kind: 'INFORMATIONAL', amount, currency: 'RUB' },
}));

async function listen(t, server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  return `http://127.0.0.1:${server.address().port}`;
}

test('compares exact branches across clinic and service search, with scoped partial failures', async t => {
  const requests = [];
  let retries = 0;
  const upstream = createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    requests.push([request.method, url.pathname]);
    const send = (status, body) => response.writeHead(status, { 'Content-Type': 'application/json' })
      .end(JSON.stringify(body));
    if (url.pathname === upstreamPath) return send(200, { clinics });
    if (url.pathname === `${upstreamPath}/services`) {
      const { locationId, address, name } = clinics[1];
      return send(200, { hasMore: false, offers: [
        { clinicId, locationId, address, clinicName: name, ...services[1] },
      ] });
    }
    const index = clinics.findIndex(clinic =>
      url.pathname === `${upstreamPath}/${clinic.clinicId}/locations/${clinic.locationId}`);
    if (index < 0 || index === 1) return send(404, {});
    if (index === 2 && retries++ === 0) return send(502, {});
    return send(200, { ...clinics[index], services: [services[index]] });
  });
  const catalogOrigin = await listen(t, upstream);
  const site = await listen(t, createVetoraServer({ catalogOrigin }));
  const browser = await chromium.launch();
  t.after(() => browser.close());

  for (const width of [390, 1440]) {
    requests.length = 0;
    retries = 0;
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(site + '/catalog');
    const toggle = index => page.getByRole('button', { name: `Сравнить: Vetora, ${clinics[index].address}` });
    const open = page.getByRole('button', { name: 'Открыть сравнение' });
    await toggle(0).click();
    assert.equal(await open.isDisabled(), true);
    await page.getByRole('searchbox').fill('осмотр');
    await toggle(1).click();
    await page.getByRole('button', { name: 'Сбросить поиск' }).click();
    await toggle(2).click();
    assert.equal(await toggle(3).isDisabled(), true);
    assert.equal(await toggle(1).getAttribute('aria-pressed'), 'true');
    await page.getByText('Выбрано филиалов: 3 из 3').waitFor();

    await open.click();
    const dialog = page.getByRole('dialog', { name: 'Сравнение клиник' });
    await dialog.getByText(/Осмотр · 1[\s\u00a0]000,00/).waitFor();
    await dialog.getByText('Этот филиал больше недоступен в каталоге.').waitFor();
    await dialog.getByRole('button', { name: 'Повторить загрузку' }).click();
    await dialog.getByText(/Осмотр · 1[\s\u00a0]700,00/).waitFor();
    const requestedLocations = requests.filter(([, path]) => path.includes('/locations/')).map(([, path]) => path);
    for (const clinic of clinics.slice(0, 3)) {
      assert.ok(requestedLocations.includes(`${upstreamPath}/${clinic.clinicId}/locations/${clinic.locationId}`));
    }
    assert.ok(!requestedLocations.some(path => path.endsWith(clinics[3].locationId)));
    assert.equal(await dialog.evaluate(node => node.scrollWidth > node.clientWidth), false);
    await page.screenshot({ path: `/tmp/vetora-compare-${width}.png` });
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await open.evaluate(node => node === document.activeElement), true);
    await open.click();
    await dialog.getByRole('link', { name: 'Открыть клинику: Vetora, ул. Северная' }).click();
    await dialog.waitFor({ state: 'hidden' });
    await page.getByRole('heading', { name: 'Услуги и цены' }).waitFor();
    await page.getByRole('link', { name: 'К списку клиник' }).click();
    assert.equal(await open.isEnabled(), true);
    await page.getByRole('button', { name: 'Сбросить выбор' }).click();
    assert.equal(await open.isVisible(), false);
    assert.equal(await toggle(3).isEnabled(), true);
    assert.deepEqual(errors, []);
    assert.ok(requests.every(([method]) => method === 'GET'));
    await page.close();
  }
});
