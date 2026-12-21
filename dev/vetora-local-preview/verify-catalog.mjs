import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from '../../apps/clinic-portal/node_modules/playwright/index.mjs';

const origin = 'http://127.0.0.1:8175';
const evidence = process.argv[2];
const submitGuest = process.argv.includes('--guest');
const script = await (await fetch(origin + '/experience-data.js')).text();
const { branches } = JSON.parse(script.replace(/^window\.VETORA_EXPERIENCE_DATA = /, '').trimEnd().slice(0, -1));
const imported = branches.filter(branch => branch.listingOnly);
const synthetic = branches.filter(branch => branch.synthetic);
const districts = [...new Set(imported.filter(branch => branch.city === 'Москва').map(branch => branch.district))];
const regional = imported.filter(branch => branch.city !== 'Москва');
const doctors = branches.flatMap(branch => branch.doctors);
assert.equal(imported.length, 57);
assert.equal(synthetic.length, 10);
assert.equal(districts.length, 12);
assert.equal(new Set(regional.map(branch => branch.region)).size, 13);
assert.equal(new Set(branches.map(branch => branch.locationId)).size, 67);
assert.equal(new Set(doctors.map(doctor => doctor.doctorId)).size, 138);
assert.ok(doctors.every(doctor => doctor.fictional));
assert.ok(branches.every(branch => branch.description && branch.doctors.length >= 2));
assert.ok(synthetic.every(branch => new Set(branch.photos).size === 8));
assert.ok(imported.every(branch => new Set(branch.photos).size === 3));
assert.ok(imported.every(branch => branch.sourceUrl && branch.phone && branch.address && !branch.services.length && !branch.availability));
const assets = new Set(branches.flatMap(branch => [...branch.photos, ...branch.doctors.map(doctor => doctor.illustration)]));
for (const url of assets) {
  const response = await fetch(origin + url, { method: 'HEAD' });
  assert.equal(response.status, 200, url);
  assert.match(response.headers.get('content-type'), /^image\//);
}

const apiCatalog = await (await fetch(origin + '/api/catalog')).json();
assert.equal(apiCatalog.clinics.length, 10);
assert.ok(apiCatalog.clinics.every(clinic => synthetic.some(branch => branch.locationId === clinic.locationId)));
const sourced = imported.find(branch => branch.district === 'ЦАО');
assert.equal((await fetch(origin + '/api/catalog/' + sourced.clinicId + '/locations/' + sourced.locationId)).status, 404);
console.log('PASS 67 cards, 57 sourced branches, 24 Moscow branches in 12 okrugs, 33 branches in 13 other subjects, 138 marked fictional profiles');
console.log('PASS ' + assets.size + ' local image files, sourced listings absent from the booking API');

const browser = await chromium.launch();
const errors = [];
async function open(width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  page.setDefaultTimeout(15000);
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://yandex.ru/**', route => route.fulfill({ body: 'Карта' }));
  return page;
}
async function capture(page, filename, fullPage = false) {
  if (evidence && !evidence.startsWith('--')) await page.screenshot({ path: resolve(evidence, filename), fullPage });
}
function path(page, params) {
  return origin + '/#' + page + '?' + new URLSearchParams(params);
}

try {
  const page = await open(1440);
  for (const district of districts) {
    await page.goto(path('clinics', { region: 'okrug:' + district }));
    await page.locator('article[data-listing-only]').first().waitFor();
    const cards = await page.locator('article[data-listing-only]').evaluateAll(elements => elements.map(el => el.dataset.clinicCard));
    const expected = imported.filter(branch => branch.district === district).map(branch => branch.locationId);
    assert.deepEqual(cards.sort(), expected.sort(), district);
  }
  await page.goto(path('clinics', { region: 'Ставропольский край' }));
  await page.locator('article[data-listing-only]').filter({ hasText: 'Ставрополь' }).waitFor();
  await capture(page, '14-expanded-catalog-region.png');

  await page.goto(path('clinic', { clinic: sourced.locationId, region: 'okrug:' + sourced.district }));
  await page.getByRole('heading', { name: sourced.name, exact: true }).waitFor();
  assert.equal(await page.locator('.vetora-clinic-source a').getAttribute('href'), sourced.sourceUrl);
  assert.equal(await page.locator('#vx-clinic-booking').count(), 0);
  await page.locator('[data-illustrated-gallery] [data-index="1"]').click();
  assert.equal(await page.locator('.vx-photo-feature img').getAttribute('src'), sourced.photos[1]);
  await capture(page, '15-expanded-catalog-moscow.png', true);
  await page.locator('#vx-clinic-doctors [data-doctor-profile-trigger]').first().click();
  const modal = page.getByRole('dialog');
  await modal.locator('.vetora-fictional-doctor').waitFor();
  assert.equal(await modal.locator('.doctor-profile-schedule').count(), 0);
  await capture(page, '16-expanded-catalog-fictional-doctor.png');
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Назад', exact: true }).click();
  assert.equal(new URL(page.url()).hash.includes('okrug'), true);

  const mobile = await open(390);
  const farEast = imported.find(branch => branch.city === 'Владивосток');
  await mobile.goto(path('clinic', { clinic: farEast.locationId }));
  await mobile.locator('.vetora-clinic-source').waitFor();
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await capture(mobile, '17-expanded-catalog-mobile.png', true);
  await mobile.close();
  console.log('PASS Chromium: all 12 okrug filters, regional filter, source links, gallery, fictional profile, external-only booking, mobile layout');

  const branch = synthetic.find(item => item.name === 'Липа Вет');
  await page.goto(path('clinic', { clinic: branch.locationId }));
  const photos = page.locator('.vx-photo-mini-grid');
  assert.equal(await photos.getByRole('button').count(), 8);
  await photos.getByRole('button', { name: 'Все фото' }).click();
  const photoDialog = page.getByRole('dialog', { name: 'Иллюстрации клиники' });
  assert.equal(await photoDialog.locator('.v17-gallery-grid button').count(), 8);
  await page.keyboard.press('Escape');
  await page.getByRole('navigation', { name: 'Разделы карточки клиники' })
    .getByRole('button', { name: /^Запись/ }).click();
  assert.equal(await page.evaluate(() => document.activeElement.id), 'vx-clinic-booking');
  console.log('PASS full clinic gallery and section navigation to the slot picker');
  const doctor = branch.doctors.find(item => item.specialtyCode === 'IMAGING');
  await page.locator('#vx-clinic-doctors').getByRole('button', { name: doctor.name, exact: true }).click();
  const slot = modal.locator('[data-action="doctor-profile-slot"]').first();
  const id = await slot.getAttribute('data-slot-id');
  assert.equal(branch.slotDoctors[id], doctor.doctorId);
  await slot.click();
  const form = page.locator('#guest-booking-form');
  await form.getByText(doctor.name, { exact: true }).waitFor();
  console.log('PASS exact generated doctor opens the guest form for the selected slot');

  if (submitGuest) {
    await form.locator('#guest-fullname').fill('Проверка Каталога');
    await form.locator('#guest-phone').fill('+70000000289');
    await form.locator('#guest-pet').fill('Сойка');
    await form.locator('#guest-species').selectOption('CAT');
    for (const checkbox of await form.getByRole('checkbox').all()) await checkbox.check();
    const reply = page.waitForResponse(response => response.url() === origin + '/api/guest/booking-holds');
    await form.getByRole('button', { name: 'Отправить заявку' }).click();
    const response = await reply;
    assert.equal(response.ok(), true, 'Guest response ' + response.status());
    const { booking } = await response.json();
    assert.equal(booking.slotId, id);
    assert.equal(booking.status, 'PENDING_CONFIRMATION');

    await page.goto('http://127.0.0.1:3318/api/dev/local-session#profile=clinic-kzn-lipa');
    await page.waitForURL(/\/queue$/);
    const row = page.getByRole('row').filter({ hasText: 'Сойка' });
    await row.getByRole('button', { name: /Решить заявку/ }).first().click();
    await page.getByRole('dialog').getByRole('heading', { name: 'Заявка · Сойка' }).waitFor();
    await capture(page, '18-expanded-catalog-crm.png');
    console.log('PASS synthetic PENDING_CONFIRMATION request for the selected doctor slot in the exact CRM branch');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
