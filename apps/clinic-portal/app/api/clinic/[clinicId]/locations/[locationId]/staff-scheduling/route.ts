import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { canAccessClinicLocation, getClinicSession } from '@/lib/auth/clinic-session';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const adminActions = new Set(['LINK', 'SET_HOURS', 'RESOLVE']);

type Context = { params: Promise<{ clinicId: string; locationId: string }> };

async function forward(request: Request, { params }: Context): Promise<NextResponse> {
  const { clinicId, locationId } = await params;
  const session = await getClinicSession();
  const headers = { 'Cache-Control': 'no-store' };
  const isAdmin = session?.roles.includes('CLINIC_ADMIN');
  const isPhysician = session?.roles.includes('CLINIC_VETERINARIAN');
  const denied = () => NextResponse.json({ code: 'LOCATION_SCOPE_DENIED' }, { status: 403, headers });
  const invalid = () => NextResponse.json({ code: 'INVALID_REQUEST' }, { status: 400, headers });

  if (!session || !UUID.test(clinicId) || !UUID.test(locationId)
      || !canAccessClinicLocation(session, clinicId, locationId) || (!isAdmin && !isPhysician)) return denied();

  const upstreamHeaders = new Headers({ Authorization: `Bearer ${session.token}`, Accept: 'application/json' });
  let requestBody: string | undefined;
  let preview = false;
  if (request.method === 'POST') {
    const payload = await request.json().catch(() => null) as { action?: unknown } | null;
    const key = request.headers.get('Idempotency-Key');
    if (typeof payload?.action !== 'string') return invalid();
    preview = payload.action === 'PREVIEW';
    if (payload.action === 'REQUEST') {
      if (!isPhysician) return denied();
    } else {
      if (!preview && !adminActions.has(payload.action)) return invalid();
      if (!isAdmin) return denied();
    }
    if (preview) {
      const { action, ...input } = payload;
      requestBody = JSON.stringify(input);
    } else {
      if (!key || !UUID.test(key)) return invalid();
      upstreamHeaders.set('Idempotency-Key', key);
      requestBody = JSON.stringify(payload);
    }
    upstreamHeaders.set('Content-Type', 'application/json');
  }

  const suppliedCorrelation = request.headers.get('X-Correlation-ID');
  const correlationId = suppliedCorrelation && UUID.test(suppliedCorrelation) ? suppliedCorrelation : randomUUID();
  upstreamHeaders.set('X-Correlation-ID', correlationId);
  const responseHeaders = { ...headers, 'X-Correlation-ID': correlationId };

  try {
    const url = new URL(`/v1/clinic/${clinicId}/locations/${locationId}/staff-scheduling${preview ? '/preview' : ''}`, process.env.VETHELP_API_BASE_URL);
    const upstream = await fetch(url, { method: request.method, headers: upstreamHeaders, body: requestBody, cache: 'no-store' });
    if (upstream.status === 204) return new NextResponse(null, { status: 204, headers: responseHeaders });
    return NextResponse.json(await upstream.json(), { status: upstream.status, headers: responseHeaders });
  } catch {
    return NextResponse.json({ code: 'BACKEND_UNAVAILABLE' }, { status: 503, headers: responseHeaders });
  }
}

export const GET = forward;
export const POST = forward;
