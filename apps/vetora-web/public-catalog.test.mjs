import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { createVetoraServer } from './server.mjs';

const clinicId = '11111111-1111-4111-8111-111111111111';
const locationId = '22222222-2222-4222-8222-222222222222';
const excludedId = '93fd4a80-2160-4c9d-b858-9cb2ba33ea3f';
const serviceId = '33333333-3333-4333-8333-333333333333';
const clinic = { clinicId, locationId, name: 'Ветклиника', address: 'Тверская улица, 10', phone: null };
const localPath = `/api/catalog/${clinicId}/locations/${locationId}`;
const backendPath = '/v1/public/clinic-catalog';
const service = { serviceId, name: 'Приём', price: { kind: 'INFORMATIONAL', amount: '800.50', currency: 'RUB' } };

async function listen(testContext, server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  testContext.after(() => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  return `http://127.0.0.1:${server.address().port}`;
}

function upstream(handler) {
  return createServer((request, response) => {
    const [status, data] = handler(request);
    response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data));
  });
}

test('forwards only published reads and projects exact branch/service fields', async t => {
  const paths = [];
  const catalogOrigin = await listen(t, upstream(request => {
    paths.push(request.url);
    assert.equal(request.headers.authorization, undefined);
    assert.equal(request.headers.cookie, undefined);
    if (request.url === backendPath) {
      return [200, { clinics: [{ ...clinic, ignored: 1 }, { ...clinic, locationId: excludedId }] }];
    }
    return [200, { ...clinic, services: [{ ...service, ignored: 1 }] }];
  }));
  const site = await listen(t, createVetoraServer({ catalogOrigin }));
  const headers = { Authorization: 'Bearer test', Cookie: 'session=test' };
  const list = await fetch(site + '/api/catalog?ignored=1', { headers });
  const detail = await fetch(site + localPath);
  const hidden = await fetch(site + `/api/catalog/${clinicId}/locations/${excludedId}`);
  assert.equal(list.status, 200);
  assert.deepEqual(await list.json(), { clinics: [clinic] });
  assert.equal(detail.status, 200);
  assert.deepEqual(await detail.json(), { ...clinic, services: [{
    serviceId, name: service.name, price: { amount: '800.50', currency: 'RUB' },
  }] });
  assert.equal(hidden.status, 404);
  assert.deepEqual(paths, [backendPath, `${backendPath}/${clinicId}/locations/${locationId}`]);
});

test('handles invalid branch identity, missing location and upstream errors', async t => {
  let reply = [200, { ...clinic, locationId: excludedId, services: [] }];
  const catalogOrigin = await listen(t, upstream(() => reply));
  const site = await listen(t, createVetoraServer({ catalogOrigin }));
  assert.equal((await fetch(site + localPath)).status, 502);
  reply = [404, { message: 'upstream details' }];
  const missing = await fetch(site + localPath);
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { code: 'NOT_FOUND' });
  reply = [500, { message: 'upstream details' }];
  const failed = await fetch(site + '/api/catalog');
  assert.equal(failed.status, 502);
  assert.deepEqual(await failed.json(), { code: 'CATALOG_UNAVAILABLE' });
  assert.equal((await fetch(site + '/api/catalog/not-a-uuid/locations/not-a-uuid')).status, 404);
});

test('normal entry shows connected catalog and the archived reference requires explicit mode', async t => {
  const catalogOrigin = await listen(t, upstream(() => [200, { clinics: [] }]));
  const site = await listen(t, createVetoraServer({ catalogOrigin }));
  assert.equal((await fetch(site + '/')).status, 200);
  assert.equal((await fetch(site + '/experience-data.js')).status, 200);
  const archive = await listen(t, createVetoraServer({ reference: true }));
  assert.equal((await fetch(archive + '/')).status, 200);
  assert.equal((await fetch(archive + '/catalog')).status, 200);
  assert.throws(() => createVetoraServer({ demo: true, reference: true }));
  assert.throws(() => createVetoraServer({ reference: true, catalogOrigin: 'http://127.0.0.1:3368' }));
  assert.equal((await fetch(site + '/api/catalog')).status, 200);
  assert.equal((await fetch(site + '/api/catalog', { method: 'POST' })).status, 405);
  assert.equal((await fetch(site + '/v1/guest/booking-holds', { method: 'POST' })).status, 405);
  assert.equal((await fetch(site + '/v1/health')).status, 404);
});

test('blank catalog origin retains the public entry point without archive fixtures', async t => {
  const site = await listen(t, createVetoraServer({ catalogOrigin: ' ' }));
  const html = await (await fetch(site)).text();
  assert.match(html, /experience-data\.js/);
  assert.equal((await fetch(site + '/catalog.js')).status, 404);
});

test('isolated physician and reference directory fixtures cannot attach to other runtimes', () => {
  const preview = { branches: [], details: [], listings: [{ clinicId, locationId, listingOnly: true }] };
  assert.throws(() => createVetoraServer({ catalogOrigin: 'http://127.0.0.1:3368', preview }), /isolated local catalog/);
  assert.throws(() => createVetoraServer({ reference: true, preview }), /isolated local catalog/);
  assert.throws(() => createVetoraServer({ demo: true, preview }), /isolated local catalog/);
});

test('proxies only a single validated service query and returns public offers', async t => {
  const calls = [];
  const catalogOrigin = await listen(t, upstream(request => {
    calls.push(request.url);
    return [200, { hasMore: true, offers: [
      { ...clinic, ...service, clinicName: clinic.name, ignored: 'unpublished' },
      { ...clinic, ...service, clinicName: clinic.name, locationId: excludedId },
    ] }];
  }));
  const site = await listen(t, createVetoraServer({ catalogOrigin }));
  const route = site + '/api/catalog/services';
  for (const query of ['', '?q=', '?q=a&q=b', '?q=' + 'a'.repeat(101)]) {
    assert.equal((await fetch(route + query)).status, 400);
  }
  const terms = 'приём & %';
  const response = await fetch(route + '?' + new URLSearchParams({ q: terms, upstream: 'ignore' }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { hasMore: true, offers: [{
    clinicId, clinicName: clinic.name, locationId, address: clinic.address,
    serviceId, name: service.name, price: { amount: '800.50', currency: 'RUB' },
  }] });
  assert.deepEqual(calls, [backendPath + '/services?' + new URLSearchParams({ q: terms })]);
  assert.equal((await fetch(route + '?q=service', { method: 'POST' })).status, 405);
});
