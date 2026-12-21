import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '../clinic-portal/node_modules/playwright/index.mjs';
import { createVetoraServer } from './server.mjs';

const reference = process.argv[2];
assert(reference, 'Usage: npm run verify -- /path/to/Vetora_Iteration_35_Booking_Flow.html');
const source = await readFile(reference, 'utf8');
const assetPattern = /data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)/g;
const assetKey = (base64) => `${base64.length}:${base64.slice(0, 48)}:${base64.slice(-48)}`;
const assetFiles = new Map();
const assetKeys = {};
function canonicalAsset(whole, format, base64) {
  const bytes = Buffer.from(base64, 'base64');
  const digest = createHash('sha256').update(bytes).digest('hex');
  const file = `${digest.slice(0, 24)}.${format === 'jpeg' ? 'jpg' : format}`;
  assetFiles.set(file, digest);
  const key = assetKey(base64);
  assert(!assetKeys[key] || assetKeys[key] === file, 'Asset signature collision');
  assetKeys[key] = file;
  return `media/${file}`;
}
const normalizedSource = source.replace(assetPattern, canonicalAsset);
const styles = [...normalizedSource.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(match => match[1]);
const expectedCss = styles.join('\n\n').trimEnd() + '\n';
assert.equal(await readFile(new URL('./src/styles.css', import.meta.url), 'utf8'), expectedCss);
const outerBody = markup => markup.match(/<body>([\s\S]*?)<\/body>/)[1]
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
  .replace(/\n{2,}/g, '\n')
  .trim();
assert.equal(outerBody(await readFile(new URL('./src/index.html', import.meta.url), 'utf8')), outerBody(normalizedSource));
const scripts = [...normalizedSource.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(match => match[1]);
const dataStart = scripts[0].indexOf('\n');
const finalScript = scripts.at(-1);
const appStart = finalScript.indexOf('\n', finalScript.indexOf('Object.assign(window.VETORA_EMBEDDED_ASSETS'));
const expectedScripts = {
  'assets.js': [scripts[0].slice(0, dataStart), ...scripts.slice(1, -1), finalScript.slice(0, appStart)].join('\n') + '\n',
  'catalog.js': scripts[0].slice(dataStart).trim() + '\n',
};
for (const [file, body] of Object.entries(expectedScripts)) {
  assert.equal(await readFile(new URL(`./src/${file}`, import.meta.url), 'utf8'), body, file);
}
const actualFiles = await readdir(new URL('./src/media/', import.meta.url));
assert.deepEqual(actualFiles.sort(), [...assetFiles.keys()].sort());
for (const file of actualFiles) {
  const digest = createHash('sha256').update(await readFile(new URL(`./src/media/${file}`, import.meta.url))).digest('hex');
  assert.equal(digest, assetFiles.get(file), file);
}

const evidenceDir = resolve(process.env.VETORA_WEB_EVIDENCE ?? '/tmp/vetora-i35-parity');
await mkdir(evidenceDir, { recursive: true });
const server = createVetoraServer({ reference: true }).listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = `http://127.0.0.1:${server.address().port}/`;
const referenceUrl = pathToFileURL(resolve(reference));
const browser = await chromium.launch({ args: ['--disable-lcd-text', '--disable-gpu'] });
const report = {
  referenceSha256: createHash('sha256').update(source).digest('hex'),
  cssBlocks: styles.length,
  exactCss: true,
  exactTemplates: true,
  rasterTolerance: { maxChannelDifference: 4, maxPixelFraction: 0.001 },
  identicalAssets: actualFiles.length,
  mapWidget: 'Both pages use the same deterministic frame response. Frame attributes are compared.',
  checks: [],
  failures: [],
};

function snapshot({ assetAliases, debugIndex }) {
  const known = new Map();
  function normalize(input) {
    if (!input) return input;
    return input.replace(/data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)/g, (whole, base64) => {
      if (!known.has(whole)) {
        const key = `${base64.length}:${base64.slice(0, 48)}:${base64.slice(-48)}`;
        known.set(whole, assetAliases[key] ? `media/${assetAliases[key]}` : whole);
      }
      return known.get(whole);
    }).replace(/(?:https?:\/\/|file:\/\/\/)[^\s"'()]*?\/media\//g, 'media/');
  }
  function summarize(value) {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
    return hash >>> 0;
  }
  function stylesOf(element, pseudo, verbose) {
    const style = getComputedStyle(element, pseudo);
    if (pseudo && ['none', 'normal'].includes(style.content)) return null;
    const properties = [...style].sort().map(property => [property, normalize(style.getPropertyValue(property))]);
    return verbose ? Object.fromEntries(properties) : summarize(properties.map(([, value]) => value).join('\0'));
  }
  const roots = ['.skip', '#header', '#main', '#footer', '#toast', '#dialog'].map(selector => document.querySelector(selector));
  return roots.flatMap(root => [root, ...root.querySelectorAll('*')]).map((element, index) => {
    if (debugIndex !== undefined && index !== debugIndex) return null;
    const verbose = debugIndex === index;
    const bounds = element.getBoundingClientRect();
    return {
      tag: element.tagName,
      attrs: Array.from(element.attributes, attr => [attr.name, normalize(attr.value)]),
      directText: Array.from(element.childNodes, node => node.nodeType === Node.TEXT_NODE ? node.nodeValue : '').join(''),
      rect: [bounds.x, bounds.y, bounds.width, bounds.height],
      value: ['INPUT', 'SELECT', 'TEXTAREA'].includes(element.tagName) ? element.value : undefined,
      checked: element.tagName === 'INPUT' ? element.checked : undefined,
      styles: [stylesOf(element, null, verbose), stylesOf(element, '::before', verbose), stylesOf(element, '::after', verbose)],
    };
  });
}

async function settle(page, showToast) {
  await page.mouse.move(0, 0);
  await page.evaluate(async showToast => {
    if (!showToast) document.querySelector('#toast').classList.remove('visible');
    await document.fonts.ready;
    const images = [...document.images].filter(image => image.getClientRects().length);
    for (const image of images) image.loading = 'eager';
    await Promise.all(images.map(image => image.decode().catch(() => undefined)));
    for (const animation of document.getAnimations()) {
      if (Number.isFinite(animation.effect?.getComputedTiming().endTime)) animation.finish();
    }
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, showToast);
}

async function compare(pages, raster, width, name) {
  await Promise.all(pages.map(page => settle(page, name === 'booking-cancelled')));
  const states = await Promise.all(pages.map(page => page.evaluate(snapshot, { assetAliases: assetKeys })));
  const [expected, actual] = states;
  assert.equal(actual.length, expected.length, `${width}px ${name}: node count`);
  const different = actual.findIndex((node, index) => JSON.stringify(node) !== JSON.stringify(expected[index]));
  if (different >= 0) {
    const before = expected[different];
    const after = actual[different];
    const keys = Object.keys(before).filter(key => JSON.stringify(before[key]) !== JSON.stringify(after[key]));
    if (keys.includes('styles')) {
      const diagnostics = await Promise.all(pages.map(page => page.evaluate(snapshot, { assetAliases: assetKeys, debugIndex: different })));
      for (const [index, baseline] of diagnostics[0][different].styles.entries()) {
        const rendered = diagnostics[1][different].styles[index];
        if (!baseline || !rendered) continue;
        for (const name of Object.keys(baseline)) {
          if (baseline[name] !== rendered[name]) console.error(name, baseline[name], rendered[name]);
        }
      }
    }
    assert.fail(`${width}px ${name}: ${before.tag} ${JSON.stringify(before.attrs).slice(0, 160)} at ${different} differs in ${keys.join(', ')}\n${JSON.stringify([before, after]).slice(0, 1200)}`);
  }
  const screenshots = await Promise.all(pages.map(page => page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' })));
  let rasterDelta = { count: 0, maxChannelDifference: 0 };
  if (!screenshots[0].equals(screenshots[1])) {
    const pixels = await raster.evaluate(async images => {
      const [before, after] = await Promise.all(images.map(source => {
        const image = new Image();
        image.src = 'data:image/png;base64,' + source;
        return image.decode().then(() => image);
      }));
      const { width, height } = before;
      if (width !== after.width || height !== after.height) {
        return { dimensions: [[width, height], [after.width, after.height]] };
      }
      const canvas = new OffscreenCanvas(width, height);
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(before, 0, 0);
      const a = context.getImageData(0, 0, width, height).data;
      context.clearRect(0, 0, width, height);
      context.drawImage(after, 0, 0);
      const b = context.getImageData(0, 0, width, height).data;
      let count = 0, maxChannelDifference = 0, left = width, right = 0, top = height, bottom = 0;
      for (let i = 0; i < a.length; i += 4) {
        if (a[i] === b[i] && a[i+1] === b[i+1] && a[i+2] === b[i+2] && a[i+3] === b[i+3]) continue;
        count++;
        maxChannelDifference = Math.max(maxChannelDifference, ...[0, 1, 2, 3].map(channel => Math.abs(a[i+channel] - b[i+channel])));
        const x = (i / 4) % width, y = Math.floor(i / 4 / width);
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
      return { count, maxChannelDifference, fraction: count / (width * height), left, top, right, bottom };
    }, screenshots.map(bytes => bytes.toString('base64')));
    rasterDelta = pixels;
    // PNG compositing can round translucent edges differently when the same image is loaded as a file.
    if (pixels.dimensions || pixels.maxChannelDifference > report.rasterTolerance.maxChannelDifference || pixels.fraction > report.rasterTolerance.maxPixelFraction) {
      const paths = [`${width}-${name}-reference.png`, `${width}-${name}-implementation.png`];
      await Promise.all(paths.map((path, index) => writeFile(resolve(evidenceDir, path), screenshots[index])));
      assert.fail(`${width}px ${name}: raster differs ${JSON.stringify(pixels)} (${paths.join(', ')})`);
    }
  }
  if (['home', 'booking-form', 'booking-success', 'booking-detail'].includes(name)) {
    await writeFile(resolve(evidenceDir, `${width}-${name}.png`), screenshots[1]);
  }
  report.checks.push({ width, name, nodes: actual.length, rasterDelta });
}

const fixedTime = new Date('2026-11-23T07:00:00+03:00');
const click = (selector) => (page) => page.locator(selector).first().click();
const fill = (selector, value) => (page) => page.locator(selector).fill(value);
const pathName = (route) => route.split('?')[0];
const direct = ['home', 'search?q=приём', 'search?q=неизвестнаяуслуга', 'clinics', 'clinic?clinic=vd-sokol', 'doctors', 'services', 'favorites', 'map', 'about'];
const authorized = ['home', 'pets', 'pet?clinic=barney', 'notifications'];

async function run(width) {
  const contexts = await Promise.all(Array.from({ length: 2 }, () => browser.newContext({
    viewport: { width, height: 960 },
    locale: 'ru-RU',
    timezoneId: 'Europe/Moscow',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  })));
  const raster = await browser.newPage();
  try {
    const errors = [];
    const pages = await Promise.all(contexts.map(async context => {
      await context.route('https://**/*', route => {
        if (new URL(route.request().url()).hostname === 'yandex.ru') {
          return route.fulfill({ contentType: 'text/html', body: '<!doctype html><style>body{margin:0;background:#e7eff1}</style>' });
        }
        return route.abort();
      });
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      page.on('pageerror', error => errors.push(error.message));
      await page.clock.setFixedTime(fixedTime);
      await page.addInitScript(() => {
        Math.random = () => 0.42;
        const nativeTimeout = window.setTimeout.bind(window);
        // Keep transient feedback visible until its comparison rather than racing screenshot capture.
        window.setTimeout = (callback, delay, ...args) => nativeTimeout(callback, delay === 2600 ? 120000 : delay, ...args);
      });
      return page;
    }));
    const both = action => Promise.all(pages.map(action));
    const compareState = async (name, ...actions) => {
      for (const action of actions) await both(action);
      await compare(pages, raster, width, name);
    };
    await Promise.all(pages.map((page, index) => page.goto((index ? origin : referenceUrl.href) + '#home')));
    const navigate = (route) => both(page => page.evaluate(async route => {
      if (location.hash !== '#' + route) {
        await new Promise(resolve => {
          window.addEventListener('hashchange', resolve, { once: true });
          location.hash = route;
        });
      }
    }, route));
    for (const [index, route] of direct.entries()) {
      await navigate(route);
      await compare(pages, raster, width, route.startsWith('search') ? `search-${index}` : pathName(route));
    }

    await navigate('home');
    await compareState('region-picker', click('#header [data-action="region"]'));
    await both(page => page.keyboard.press('Escape'));
    await compareState('search-suggestions', fill('#hero-query', 'терапевт'));
    await both(page => page.keyboard.press('Escape'));
    await navigate('clinics');
    await compareState('clinic-filters', click('[data-action="v-filter-expand"]'));
    await compareState('clinic-map', click('[data-action="v-toggle-map"]'));
    await both(click('[data-action="v-toggle-map"]'));
    await compareState('clinic-comparison', click('[data-action="v-compare"]'), click('[data-action="v-compare-open"]'));
    await both(page => page.keyboard.press('Escape'));
    await navigate('clinic?clinic=vd-sokol');
    await compareState('clinic-gallery', click('[data-action="v-gallery"]'));
    await both(page => page.keyboard.press('Escape'));
    await navigate('doctors');
    await compareState('doctor-question', click('[data-action="v24-ask"]'));
    await both(page => page.keyboard.press('Escape'));
    await compareState('doctor-detail', click('[data-action="doctor"]'));
    await both(page => page.keyboard.press('Escape'));
    await navigate('about');
    await compareState('registration', click('#main [data-action="register"]'));
    await both(page => page.keyboard.press('Escape'));

    await navigate('clinic?clinic=vd-sokol');
    await compareState('booking-login', click('[data-action="v-clinic-slot"]:enabled'));
    await compareState('booking-code', fill('#auth-phone', '+79991234567'), click('#auth-form button[type="submit"]'));
    await compareState('booking-form', fill('#auth-code', '000000'), click('#code-form button[type="submit"]'));
    await compareState('booking-invalid', click('#booking-form button[type="submit"]'));
    await both(async page => {
      await page.locator('#booking-form [name="fullName"]').fill('Владелец Тестовый');
      assert.equal((await page.locator('#booking-phone').inputValue()).replace(/\D/g, ''), '79991234567');
      const time = page.locator('#booking-time');
      const choice = await time.locator('option[value]:not([value=""])').first().getAttribute('value');
      assert(choice);
      await time.selectOption(choice);
    });
    await compareState('booking-success', click('#booking-form button[type="submit"]'));
    await compareState('booking-detail', click('[data-action="booking-success-open"]'));
    await compareState('booking-list', click('[data-action="booking-back"]'));
    await compareState('booking-detail-from-list', click('[data-action="booking-view"]'));
    await compareState('booking-cancelled', click('[data-action="remove-appointment"]'));
    await both(page => page.keyboard.press('Escape'));
    for (const route of authorized) {
      await navigate(route);
      await compare(pages, raster, width, `signed-in-${pathName(route)}`);
    }
    await compareState('notice-settings', click('[data-action="notice-settings"]'));
    await both(page => page.keyboard.press('Escape'));
    await navigate('pets');
    await compareState('pet-add', click('[data-action="add-pet"]'));
    await both(page => page.keyboard.press('Escape'));
    await navigate('pet?clinic=barney');
    await compareState('pet-medical', click('[data-action="medical"]'));
    await both(page => page.keyboard.press('Escape'));
    await compareState('pet-remove', click('[data-action="remove-pet"]'));
    assert.deepEqual(errors, []);
    console.log(`${width}px: ${report.checks.filter(check => check.width === width).length} states matched`);
  } finally {
    await Promise.all([...contexts.map(context => context.close()), raster.close()]);
  }
}

try {
  const widths = process.env.VETORA_WEB_WIDTHS?.split(',').map(Number) ?? [360, 390, 768, 1024, 1440, 1920];
  await Promise.all([0, 1].map(async offset => {
    for (const width of widths.filter((_, index) => index % 2 === offset)) {
      try {
        await run(width);
      } catch (error) {
        report.failures.push({ width, message: error.message });
        console.error(error.stack);
      }
    }
  }));
  assert.equal(report.failures.length, 0, 'Visual parity comparisons failed');
} finally {
  report.checks.sort((a, b) => a.width - b.width);
  await writeFile(resolve(evidenceDir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
  server.close();
}
