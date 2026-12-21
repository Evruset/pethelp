const routes = new Map([
  ['/api/guest/booking-contexts', 'POST'],
  ['/api/guest/booking-holds', 'POST'],
  ['/api/guest/booking-status', 'GET'],
]);

const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;
const receipt = /^gbr_[A-Za-z0-9_-]{43}$/;

export function createGuestBridge(origin) {
  if (!origin) return null;
  const api = new URL(origin);
  return async function guest(request, response, path) {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    const finish = (status, body) => response.writeHead(status).end(JSON.stringify(body));
    const method = routes.get(path);
    if (!method || request.url !== path) return finish(404, { code: 'NOT_FOUND' });
    if (method !== request.method) {
      response.setHeader('Allow', method);
      return finish(405, { code: 'METHOD_NOT_ALLOWED' });
    }
    const target = request.headers.host;
    const sameOrigin = [`http://${target}`, `https://${target}`].includes(request.headers.origin);
    const fetchSite = request.headers['sec-fetch-site'];
    if (fetchSite === 'cross-site' || (method === 'POST' && (!sameOrigin || (fetchSite && fetchSite !== 'same-origin')))) {
      return finish(403, { code: 'INVALID_ORIGIN' });
    }
    const headers = { Accept: 'application/json' };
    if (!path.endsWith('booking-contexts')) {
      const token = request.headers['x-guest-receipt'];
      if (!receipt.test(token || '')) return finish(400, { code: 'INVALID_REQUEST' });
      headers['X-Guest-Receipt'] = token;
    }
    if (path.endsWith('booking-holds')) {
      const key = request.headers['idempotency-key'];
      if (!uuid.test(key || '')) return finish(400, { code: 'INVALID_REQUEST' });
      headers['Idempotency-Key'] = key;
    }
    let body;
    if (method === 'POST') {
      if (request.headers['content-type'] !== 'application/json') return finish(415, { code: 'INVALID_REQUEST' });
      if (Number(request.headers['content-length']) > 4096) return finish(413, { code: 'INVALID_REQUEST' });
      try {
        const chunks = [];
        let bytes = 0;
        for await (const chunk of request.iterator({ destroyOnReturn: false })) {
          bytes += chunk.length;
          if (bytes > 4096) {
            response.setHeader('Connection', 'close');
            return finish(413, { code: 'INVALID_REQUEST' });
          }
          chunks.push(chunk);
        }
        body = Buffer.concat(chunks);
        headers['Content-Type'] = 'application/json';
      } catch {
        return finish(400, { code: 'INVALID_REQUEST' });
      }
    }

    try {
      const result = await fetch(new URL(path.replace('/api/', '/v1/'), api), {
        method, body, headers, redirect: 'error', signal: AbortSignal.timeout(5000),
      });
      const data = await result.json();
      return finish(result.status, result.ok ? data : { code: data.code || 'GUEST_REQUEST_FAILED' });
    } catch {
      return finish(502, { code: 'GUEST_UNAVAILABLE' });
    }
  };
}
