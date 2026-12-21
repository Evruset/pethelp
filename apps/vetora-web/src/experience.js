(() => {
  'use strict';

  const category = id => ({
    diagnostics: 'diagnostic', prevention: 'vaccination', eyes: 'ophthalmology',
  })[id] || id;

  const clinicImages = [
    'assets/vetora17/clinic-garden.webp',
    'assets/vetora17/clinic-reception.webp',
    'assets/vetora17/clinic-examination.webp',
    'assets/vetora17/clinic-pets.webp',
    'assets/vetora17/clinic-reception-wide.webp',
    'assets/vetora17/clinic-exam-diagnostic.webp',
    'assets/vetora17/clinic-pets-entrance.webp',
    'assets/vetora17/clinic-garden-detail.webp',
    'assets/vetora-ref-clinic-0.webp',
  ];
  const physicianImages = Object.keys(window.VETORA_EMBEDDED_ASSETS)
    .filter(path => path.startsWith('assets/vetora18/') && path.includes('doctor'));
  const { branches, mode, unavailable, previewDoctors } = window.VETORA_EXPERIENCE_DATA;
  const demo = mode === 'demo';
  const localities = field => [...new Set(branches.map(branch => branch[field]).filter(Boolean))]
    .sort((left, right) => left.localeCompare(right, 'ru'));
  const cities = localities('city');
  const regions = localities('region').filter(region => !cities.includes(region));
  const districts = demo ? [] : localities('district').filter(district =>
    branches.some(branch => branch.city === 'Москва' && branch.district === district));
  const media = value => typeof value === 'string' && /^\/media\/[a-f0-9]{24}\.(?:webp|jpg|png)$/.test(value) ? value : '';
  const website = value => {
    if (!value) return '';
    try {
      const url = new URL(value);
      return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
    } catch {
      return '';
    }
  };
  const availabilityRequests = new Map();
  const clinics = [];
  const doctors = [];

  for (const branch of branches) {
    const { clinicId, locationId, name, address, phone, network, district, city, scale, hours, photo, services, availability } = branch;
    const suppliedPhotos = Array.isArray(branch.photos) ? branch.photos.map(media).filter(Boolean) : [];
    const cover = media(branch.image) || suppliedPhotos[0];
    const image = cover || (demo ? clinicImages[photo] : 'assets/vetora-library/clinic.png');
    const photos = cover ? [...new Set([cover, ...suppliedPhotos])] :
      demo ? [image, ...clinicImages.filter(item => item !== image)] : [image];
    const listingOnly = Boolean(branch.listingOnly);
    const url = website(branch.website);
    clinics.push({
      id: locationId, clinicId, name, address, phone, network: network || name,
      location: district || '', area: city || '', city, region: branch.region, district, hours: hours || 'Уточняется', scale,
      image, photos, imgCredit: cover ? 'Иллюстрация клиники' : demo ? 'Фото клиники' : 'Иконка клиники',
      illustrated: Boolean(cover), listingOnly,
      url, bookingUrl: website(branch.bookingUrl) || url,
      sourceUrl: website(branch.sourceUrl), sourceLabel: branch.sourceLabel, reviewedOn: branch.reviewedOn,
      description: branch.description, synthetic: Boolean(branch.synthetic),
      email: typeof branch.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(branch.email) ? branch.email : '',
      directions: Array.isArray(branch.directions) ? branch.directions : [],
      isDemo: demo,
      services: (listingOnly ? [] : services || []).map(service => ({
        id: service.serviceId, title: service.name, category: category(service.area || 'uncategorized'),
        price: Number(service.price.amount), detail: '', currency: service.price.currency,
        species: service.supportedSpecies,
      })),
      availability: availability || {}, slotDoctors: branch.slotDoctors || {}, unavailable: Boolean(branch.unavailable),
    });
    for (const doctor of branch.doctors || []) {
      doctors.push({
        id: locationId + ':' + doctor.doctorId, providerId: doctor.doctorId, clinicId: locationId,
        name: doctor.name, title: doctor.specialty, categories: doctor.areas.map(category),
        services: listingOnly ? [] : doctor.serviceIds || [], experience: doctor.experience,
        fictional: Boolean(doctor.fictional), description: doctor.description,
        image: media(doctor.illustration) || media(doctor.image) ||
          physicianImages[doctor.photo % physicianImages.length] || 'assets/vetora-library/veterinarian.png',
      });
    }
  }

  function slots(clinic, serviceId, date, physicianId = '') {
    const doctor = doctors.find(item => item.id === physicianId);
    const snapshot = clinic?.availability?.[serviceId];
    if (!snapshot || clinic.listingOnly) return [];
    return snapshot.slots.filter(slot =>
      (!date || slot.localDate === date) && Date.parse(slot.startsAt) > Date.now() &&
      (!physicianId || (doctor && doctor.providerId === (slot.doctorId || clinic.slotDoctors[slot.id]))));
  }

  async function request(path, options) {
    const response = await fetch(path, { ...options, cache: 'no-store' });
    const body = await response.json();
    if (!response.ok) throw Object.assign(new Error(body.code), { status: response.status });
    return body;
  }

  function pathFor(clinic) {
    return `/api/catalog/${clinic.clinicId}/locations/${clinic.id}`;
  }

  async function availabilityFor(clinic, id, refresh = false) {
    const key = clinic.id + ':' + id;
    if (availabilityRequests.has(key)) return availabilityRequests.get(key);
    if (!refresh && clinic.availability[id]) return clinic.availability[id];
    const task = request(`${pathFor(clinic)}/services/${id}/availability`)
      .then(snapshot => (clinic.availability[id] = snapshot))
      .finally(() => availabilityRequests.delete(key));
    availabilityRequests.set(key, task);
    return task;
  }

  async function recheck(clinic, service, slot, species) {
    const [branch, snapshot] = await Promise.all([
      request(pathFor(clinic)), availabilityFor(clinic, service.id, true),
    ]);
    const current = branch.services.find(item => item.serviceId === service.id);
    if (!current || Number(current.price.amount) !== service.price || current.price.currency !== service.currency) {
      throw new Error('PRICE_CHANGED');
    }
    if (current.supportedSpecies != null && !current.supportedSpecies.includes(species)) {
      throw new Error('SPECIES_CHANGED');
    }
    if (!snapshot.slots.some(item => item.id === slot.id &&
      item.expectedVersion === slot.expectedVersion && Date.parse(item.startsAt) > Date.now())) {
      throw new Error('SLOT_CHANGED');
    }
  }

  function guest(endpoint, data, receipt) {
    const headers = {};
    if (data) headers['Content-Type'] = 'application/json';
    if (receipt) headers['X-Guest-Receipt'] = receipt.receiptToken;
    if (data && receipt) headers['Idempotency-Key'] = receipt.idempotencyKey;
    return request('/api/guest/' + endpoint, {
      method: data ? 'POST' : 'GET', headers, body: data ? JSON.stringify(data) : undefined,
    });
  }

  async function guestStatus(receipt, validStatuses) {
    const state = await guest('booking-status', undefined, receipt);
    if (state?.slotId !== receipt.slotId || !validStatuses.includes(state.status) ||
        !Number.isInteger(state.aggregateVersion) || state.aggregateVersion < 1 ||
        !Number.isFinite(Date.parse(state.startsAt)) || !Number.isFinite(Date.parse(state.receiptExpiresAt)) ||
        !['clinicName', 'address', 'serviceName', 'timezone'].every(key => typeof state[key] === 'string')) {
      throw new Error('INVALID_GUEST_STATUS');
    }
    new Intl.DateTimeFormat('ru-RU', { timeZone: state.timezone });
    return state;
  }

  window.VETORA_EXPERIENCE = { mode, demo, unavailable, previewDoctors, clinics, doctors, cities, regions, districts, slots, availabilityFor, recheck, guest, guestStatus };
})();
