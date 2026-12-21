import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { canAccessClinicLocation, getClinicSession } from '@/lib/auth/clinic-session';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type Context = { params: Promise<{ clinicId: string; locationId: string; slotId: string }> };

export async function POST(request: Request, { params }: Context): Promise<NextResponse> {
  const { clinicId, locationId, slotId } = await params;
  const session = await getClinicSession();
  const headers = { 'Cache-Control': 'no-store' };
  if (!session?.roles.includes('CLINIC_ADMIN') || ![clinicId, locationId, slotId].every((id) => UUID.test(id))
      || !canAccessClinicLocation(session, clinicId, locationId)) {
    return NextResponse.json({ code: 'LOCATION_SCOPE_DENIED' }, { status: 403, headers });
  }

  const key = request.headers.get('Idempotency-Key');
  const version = request.headers.get('If-Match')?.trim().replace(/^W\//, '').replace(/^"|"$/g, '');
  if (!key || !UUID.test(key) || !version || !/^[1-9][0-9]*$/.test(version)) {
    return NextResponse.json({ code: 'INVALID_REQUEST' }, { status: 400, headers });
  }

  const suppliedCorrelation = request.headers.get('X-Correlation-ID');
  const correlationId = suppliedCorrelation && UUID.test(suppliedCorrelation) ? suppliedCorrelation : randomUUID();
  const responseHeaders = { ...headers, 'X-Correlation-ID': correlationId };
  try {
    const path = `/v1/clinic/${clinicId}/locations/${locationId}/schedule/slots/${slotId}/reopen`;
    const upstream = await fetch(new URL(path, process.env.VETHELP_API_BASE_URL), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.token}`,
        Accept: 'application/json',
        'Idempotency-Key': key,
        'If-Match': version,
        'X-Correlation-ID': correlationId,
      },
      cache: 'no-store',
    });
    const retryAfter = upstream.headers.get('Retry-After');
    return NextResponse.json(await upstream.json(), {
      status: upstream.status,
      headers: retryAfter ? { ...responseHeaders, 'Retry-After': retryAfter } : responseHeaders,
    });
  } catch {
    return NextResponse.json({ code: 'BACKEND_UNAVAILABLE' }, { status: 503, headers: responseHeaders });
  }
}
