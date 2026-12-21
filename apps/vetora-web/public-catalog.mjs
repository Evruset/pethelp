const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const identifier = new RegExp(`^${uuid}$`, 'i');
const base = '/api/catalog';
const detailRoute = new RegExp(`^${base}/(${uuid})/locations/(${uuid})(?:/services/(${uuid})/availability)?$`, 'i');
const upstreamPath = '/v1/public/clinic-catalog';
// Preserve the existing public exclusion for the named Север demo branch.
const hiddenLocation = '93fd4a80-2160-4c9d-b858-9cb2ba33ea3f';

function clinicFields(row) {
  if (!row || typeof row.clinicId !== 'string' || !identifier.test(row.clinicId) ||
      typeof row.locationId !== 'string' || !identifier.test(row.locationId) ||
      typeof row.name !== 'string' || typeof row.address !== 'string' ||
      (row.phone !== null && typeof row.phone !== 'string')) {
    throw new Error('INVALID_PUBLIC_CLINIC');
  }
  return { clinicId: row.clinicId.toLowerCase(), locationId: row.locationId.toLowerCase(),
    name: row.name, address: row.address, phone: row.phone };
}

function serviceFields(row) {
  const price = row?.price;
  const species = row?.supportedSpecies;
  if (!row || typeof row.serviceId !== 'string' || !identifier.test(row.serviceId) ||
      typeof row.name !== 'string' || price?.kind !== 'INFORMATIONAL' ||
      typeof price.amount !== 'string' || !/^\d{1,10}\.\d{2}$/.test(price.amount) ||
      typeof price.currency !== 'string' || !/^[A-Z]{3}$/.test(price.currency)) {
    throw new Error('INVALID_PUBLIC_SERVICE');
  }
  if (species != null && (!Array.isArray(species) || species.some(item => !['DOG', 'CAT', 'OTHER'].includes(item)) ||
      new Set(species).size !== species.length)) {
    throw new Error('INVALID_PUBLIC_SPECIES');
  }
  return { serviceId: row.serviceId.toLowerCase(), name: row.name,
    ...(species === undefined ? {} : { supportedSpecies: species }),
    price: { amount: price.amount, currency: price.currency } };
}

export function createPublicCatalogReader(origin) {
  const api = origin ? new URL(origin) : null;
  if (api && (!['http:', 'https:'].includes(api.protocol) || api.username || api.password ||
      api.pathname !== '/' || api.search || api.hash)) {
    throw new Error('VETORA_CATALOG_ORIGIN must be an HTTP(S) origin');
  }

  return async function read(pathname, searchParams) {
    const search = pathname === `${base}/services`;
    const query = search ? searchParams.get('q')?.trim() : undefined;
    if (search && (!query || query.length > 100 || searchParams.getAll('q').length !== 1)) {
      return { status: 400, data: { code: 'INVALID_CATALOG_QUERY' } };
    }
    const match = detailRoute.exec(pathname);
    if (pathname !== base && !match && !search) return { status: 404, data: { code: 'NOT_FOUND' } };
    const [clinicId, locationId, serviceId] = match ? match.slice(1).map(id => id?.toLowerCase()) : [];
    if (locationId === hiddenLocation) return { status: 404, data: { code: 'NOT_FOUND' } };
    if (!api) return { status: 503, data: { code: 'CATALOG_UNAVAILABLE' } };

    const path = match ? `${upstreamPath}/${clinicId}/locations/${locationId}${serviceId ? `/services/${serviceId}/availability` : ''}` : upstreamPath;
    const url = new URL(search ? `${upstreamPath}/services` : path, api);
    if (search) url.searchParams.set('q', query);
    try {
      const result = await fetch(url, {
        headers: { Accept: 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      if (result.status === 404 && match) return { status: 404, data: { code: 'NOT_FOUND' } };
      if (!result.ok) throw new Error('PUBLIC_CATALOG_UNAVAILABLE');
      const raw = await result.json();
      if (serviceId) {
        const slots = raw.slots.map(slot => {
          if (!identifier.test(slot.slotId) || !Number.isInteger(slot.expectedVersion) || slot.expectedVersion < 1 ||
              !Number.isFinite(Date.parse(slot.startsAt)) || !/^\d{4}-\d{2}-\d{2}$/.test(slot.localDate) ||
              !/^\d{2}:\d{2}$/.test(slot.localTime)) throw new Error('INVALID_PUBLIC_AVAILABILITY');
          return { id: slot.slotId, expectedVersion: slot.expectedVersion, startsAt: slot.startsAt,
            localDate: slot.localDate, localTime: slot.localTime };
        });
        return { status: 200, data: { slots } };
      }
      if (search) {
        if (typeof raw.hasMore !== 'boolean') throw new Error('INVALID_PUBLIC_SEARCH');
        const offers = raw.offers.map(row => {
          const clinic = clinicFields({ ...row, name: row.clinicName, phone: null });
          const service = serviceFields(row);
          return { clinicId: clinic.clinicId, clinicName: clinic.name,
            locationId: clinic.locationId, address: clinic.address, ...service };
        }).filter(offer => offer.locationId !== hiddenLocation);
        return { status: 200, data: { offers, hasMore: raw.hasMore } };
      }
      if (!match) {
        const clinics = raw.clinics.map(clinicFields).filter(row => row.locationId !== hiddenLocation);
        return { status: 200, data: { clinics } };
      }

      const clinic = clinicFields(raw);
      if (clinic.clinicId !== clinicId || clinic.locationId !== locationId) {
        throw new Error('PUBLIC_CLINIC_SCOPE_MISMATCH');
      }
      const services = raw.services.map(serviceFields);
      return { status: 200, data: { ...clinic, services } };
    } catch {
      return { status: 502, data: { code: 'CATALOG_UNAVAILABLE' } };
    }
  };
}
