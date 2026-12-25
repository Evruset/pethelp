import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { createPublicCatalogReader } from './public-catalog.mjs';
import { createGuestBridge } from './guest-bridge.mjs';
import { createDemoCatalogReader, demoExperience } from './demo-catalog.mjs';

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};
const files = new Set(['/index.html', '/styles.css', '/assets.js', '/catalog.js', '/app.js', '/public-catalog.html', '/public-catalog.js', '/experience.js', '/experience.css']);
const demoMedia = new Set(['/demo-media/demo-clinics.png', '/demo-media/demo-doctors.png']);
const mediaPath = /^\/media\/[a-f\d]{24}\.(jpg|png|webp)$/;
const policy = [
  "default-src 'none'",
  "script-src 'self'",
  "connect-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  'frame-src https://yandex.ru',
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

async function connectedExperience(read, preview) {
  const params = new URLSearchParams();
  const result = await read('/api/catalog', params);
  if (result.status !== 200) return { mode: 'connected', unavailable: true, branches: [] };

  const branches = [];
  const profiles = Array.isArray(preview) ? preview : preview?.branches;
  const localDetails = new Map(preview?.details?.map(detail => [detail.locationId, detail]));
  const clinics = result.data.clinics.slice(0, 50);
  // Bound concurrent branch reads while retaining independently published branches.
  for (let i = 0; i < clinics.length; i += 6) {
    const batch = await Promise.all(clinics.slice(i, i + 6).map(async clinic => {
      const detail = await read(`/api/catalog/${clinic.clinicId}/locations/${clinic.locationId}`, params);
      if (detail.status === 404) return null;
      if (detail.status !== 200) return { ...clinic, services: [], unavailable: true };
      const branch = { ...detail.data, ...localDetails.get(clinic.locationId) };
      // The local fixtures use city-prefixed addresses without changing the public API.
      if (preview) {
        const city = branch.address.split(',')[0].trim();
        if (['Москва', 'Санкт-Петербург', 'Казань'].includes(city)) branch.city = city;
      }
      const fixture = profiles?.find(item => item.locationId === branch.locationId);
      if (!fixture) return branch;
      const services = branch.services.map(service => {
        const area = fixture.serviceAreas?.[service.serviceId];
        return area ? { ...service, area } : service;
      });
      const availability = await Promise.all(services.map(async service => {
        const snapshot = await read(`/api/catalog/${branch.clinicId}/locations/${branch.locationId}/services/${service.serviceId}/availability`, params);
        return [service.serviceId, snapshot.status === 200 ? snapshot.data : null];
      }));
      return {
        ...branch, services, doctors: fixture.doctors, slotDoctors: fixture.slotDoctors,
        availability: Object.fromEntries(availability.filter(([, snapshot]) => snapshot)),
      };
    }));
    branches.push(...batch.filter(Boolean));
  }
  return { mode: 'connected', previewDoctors: Boolean(preview), branches: [...branches, ...(preview?.listings || [])] };
}

export function createVetoraServer({ catalogOrigin, demo = false, reference = false, preview } = {}) {
  if (Number(demo) + Number(reference) > 1) throw Error('Demo and reference modes are mutually exclusive');
  if (typeof catalogOrigin === 'string') catalogOrigin = catalogOrigin.trim() || undefined;
  if (!demo && !reference) catalogOrigin ??= 'http://127.0.0.1:3368';
  if (demo && catalogOrigin) throw Error('Demo catalog and connected catalog cannot share a runtime');
  if (preview && (demo || reference || process.env.NODE_ENV !== 'development' || catalogOrigin !== 'http://127.0.0.1:3379')) {
    throw Error('Preview physicians require the isolated local catalog');
  }
  if (reference && catalogOrigin) throw Error('Reference mode cannot use a connected catalog');
  const readPublicCatalog = demo ? createDemoCatalogReader() : createPublicCatalogReader(catalogOrigin);
  const guestBridge = !reference && !demo ? createGuestBridge(catalogOrigin) : null;
  const useExperience = !reference;
  return createServer(async (request, response) => {
    response.setHeader('Content-Security-Policy', policy);
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('X-Content-Type-Options', 'nosniff');

    function finish(status) {
      response.writeHead(status).end();
    }

    const queryStart = request.url.indexOf('?');
    const pathname = queryStart === -1 ? request.url : request.url.slice(0, queryStart);
    if (guestBridge && pathname.startsWith('/api/guest/')) {
      await guestBridge(request, response, pathname);
      return;
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.setHeader('Allow', 'GET, HEAD');
      return finish(405);
    }
    let script;
    if (pathname === '/catalog-mode.js') script = `window.VETORA_DEMO_CATALOG = ${demo};\n`;
    if (pathname === '/experience-data.js' && useExperience) {
      const data = demo ? { mode: 'demo', branches: demoExperience() } : await connectedExperience(readPublicCatalog, preview);
      script = `window.VETORA_EXPERIENCE_DATA = ${JSON.stringify(data)};\n`;
    }
    if (script) {
      response.writeHead(200, { 'Content-Type': contentTypes['.js'], 'Cache-Control': 'no-store' })
        .end(request.method === 'HEAD' ? undefined : script);
      return;
    }
    if (pathname === '/api/catalog' || pathname.startsWith('/api/catalog/')) {
      const { status, data } = await readPublicCatalog(pathname, new URLSearchParams(queryStart === -1 ? '' : request.url.slice(queryStart + 1)));
      response.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      }).end(request.method === 'HEAD' ? undefined : JSON.stringify(data));
      return;
    }

    const isHome = pathname === '/' || pathname === '/index.html';
    if (useExperience && isHome) {
      const source = await readFile(new URL('./src/index.html', import.meta.url), 'utf8').catch(() => null);
      if (!source) return finish(500);
      const html = source
        .replace(/<title>[^<]*<\/title>/, '<title>Vetora — ветеринарные клиники и запись</title>')
        .replace('<link rel="stylesheet" href="styles.css">', '<link rel="stylesheet" href="styles.css"><link rel="stylesheet" href="experience.css">')
        .replace('<script defer src="catalog.js"></script>',
          '<script defer src="experience-data.js"></script><script defer src="experience.js"></script>');
      response.writeHead(200, { 'Content-Type': contentTypes['.html'], 'Cache-Control': 'no-store' })
        .end(request.method === 'HEAD' ? undefined : html);
      return;
    }
    const file = pathname === '/catalog' ? '/public-catalog.html' : isHome ? '/index.html' : pathname;
    if (useExperience && file === '/catalog.js') return finish(404);
    const allowedMedia = mediaPath.test(file) || demoMedia.has(file);
    if (!files.has(file) && !allowedMedia) return finish(404);

    const target = new URL(`./src${file}`, import.meta.url);
    let size;
    try {
      size = (await stat(target)).size;
    } catch (error) {
      return finish(error.code === 'ENOENT' ? 404 : 500);
    }
    response.writeHead(200, {
      'Content-Type': contentTypes[extname(file)],
      'Content-Length': size,
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(target).on('error', () => response.destroy()).pipe(response);
  });
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:').href) {
  const host = process.env.VETORA_WEB_HOST ?? '127.0.0.1';
  const port = Number(process.env.VETORA_WEB_PORT ?? 8175);
  const previewFile = process.env.VETORA_LOCAL_PREVIEW_PROFILES;
  const preview = previewFile ? JSON.parse(await readFile(previewFile,'utf8')) : undefined;
  createVetoraServer({
    catalogOrigin: process.env.VETORA_CATALOG_ORIGIN,
    preview,
    demo: process.env.VETORA_DEMO_CATALOG === 'true',
  }).listen(port, host, () => {
    console.log(`Vetora → http://${host}:${port}/`);
  });
}
