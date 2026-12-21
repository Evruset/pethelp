const prefix = '/api/catalog';
const dayMs = 86_400_000;
const offsetMinutes = 180;
const timezone = 'Europe/Moscow';
const appointmentBlocks = [10 * 60, 13 * 60 + 30, 17 * 60];
const serviceSpacingMinutes = 50;
const timeMinutes = clock => {
  const [hour, minute] = clock.split(':').map(Number);
  return hour * 60 + minute;
};
const uuid = number => `dead0000-0000-4000-8000-${number.toString(16).padStart(12, '0')}`;

const services = [
  ['Первичный приём терапевта', 'therapy', 1900, 30],
  ['Вакцинация кошки', 'prevention', 2300, 30],
  ['УЗИ брюшной полости', 'diagnostics', 2700, 40],
  ['Консультация хирурга', 'surgery', 2100, 30],
  ['Осмотр стоматолога', 'dental', 2200, 30],
  ['Приём дерматолога', 'dermatology', 2400, 40],
  ['ЭХО сердца', 'cardiology', 3200, 40],
  ['Приём офтальмолога', 'eyes', 2600, 30],
  ['Консультация онколога', 'oncology', 3100, 45],
  ['Контрольное УЗИ', 'diagnostics', 2200, 30],
];

const networks = [
  {
    name: 'Лапория', city: 'Казань', scale: 'medium', hours: '09:00–20:00',
    branches: [['Клёновый', 'Вахитовский район', 'Клёновый проезд, 8']],
    serviceIndices: [0, 1, 2, 3, 4],
    staff: [
      ['Варвара Лунёва', 'Терапия и профилактика', ['therapy', 'prevention']],
      ['Илья Вересков', 'Ультразвуковая диагностика', ['diagnostics']],
      ['Марта Тихолес', 'Хирургия и стоматология', ['surgery', 'dental']],
    ],
  },
  {
    name: 'Клевер Лап', city: 'Санкт-Петербург', scale: 'large', hours: '09:00–21:00',
    branches: [
      ['Береговой', 'Петроградский район', 'Береговая аллея, 16'],
      ['Парковый', 'Выборгский район', 'Лисий бульвар, 27'],
      ['Садовый', 'Московский район', 'Садовый проезд, 4'],
    ],
    serviceIndices: [0, 1, 2, 3, 4, 5, 6, 9],
    staff: [
      ['Андрей Ветров', 'Терапия и профилактика', ['therapy', 'prevention']],
      ['Роман Ольхов', 'Кардиология и УЗИ', ['diagnostics', 'cardiology']],
      ['Кира Берестова', 'Дерматология', ['dermatology']],
      ['Павел Седолист', 'Хирургия и стоматология', ['surgery', 'dental']],
    ],
  },
  {
    name: 'Веториум Норд', city: 'Москва', scale: 'major', hours: '08:00–22:00',
    branches: [
      ['Центральный', 'район Хамовники', 'Площадь Созвездий, 11'],
      ['Речной', 'район Строгино', 'Проезд Речных Огней, 19'],
      ['Хвойный', 'район Сокол', 'Хвойная аллея, 30'],
      ['Маячный', 'район Марьино', 'Бульвар Маяков, 14'],
      ['Северный', 'Бутырский район', 'Орбитальная улица, 6'],
    ],
    serviceIndices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    staff: [
      ['Ника Снежина', 'Терапия и профилактика', ['therapy', 'prevention']],
      ['Арсен Лазорев', 'Хирургия и онкология', ['surgery', 'oncology']],
      ['Яна Яснопольская', 'Кардиология и диагностика', ['diagnostics', 'cardiology']],
      ['Денис Маяков', 'Стоматология и хирургия', ['dental', 'surgery']],
      ['Алёна Озернова', 'Дерматология и офтальмология', ['dermatology', 'eyes']],
    ],
  },
];

const clinicPictures = [0, 3, 4, 5, 6, 7, 8, 1, 2];
let picture = 0;
let portrait = 0;
const branches = networks.flatMap((network, networkIndex) => {
  const clinicId = uuid(100 + networkIndex);
  const doctors = network.staff.map(([name, specialty, areas]) => {
    const image = portrait++;
    return { doctorId: uuid(200 + image), name, specialty, areas, photo: image, experience: 5 + (image * 3) % 15 };
  });
  return network.branches.map(([label, district, street], branchIndex) => {
    const photo = picture++;
    return {
      summary: { clinicId, locationId: uuid(1000 + photo), name: `${network.name} · ${label}`,
        network: network.name, scale: network.scale, city: network.city, district,
        address: `${network.city}, ${district} · условный адрес: ${street}`, phone: null, photo: clinicPictures[photo] },
      hours: network.hours,
      branchIndex,
      branchCount: network.branches.length,
      doctors,
      services: network.serviceIndices.map(index => {
        const [name, area, price, minutes] = services[index];
        return { serviceId: uuid(10000 + photo * 100 + index), name, area, minutes,
          price: { amount: (price + networkIndex * 210 + branchIndex * 40).toFixed(2), currency: 'RUB' } };
      }),
    };
  });
});

const byLocationId = new Map(branches.map(branch => [branch.summary.locationId, branch]));
const knownScales = new Set(networks.map(network => network.scale));
const normalize = value => value.toLocaleLowerCase('ru-RU').replaceAll('ё', 'е');
const ok = data => ({ status: 200, data });
const missing = { status: 404, data: { code: 'NOT_FOUND' } };

function slotsFor(branch, service, doctorId, now) {
  const eligible = branch.doctors.filter(doctor => doctor.areas.includes(service.area));
  if (doctorId && !eligible.some(doctor => doctor.doctorId === doctorId)) return undefined;
  const localDay = Math.floor((now.getTime() + offsetMinutes * 60_000) / dayMs);
  const slots = [];
  const [opening, closing] = branch.hours.split('–').map(timeMinutes);
  for (let day = localDay; day < localDay + 7; day++) {
    for (const doctor of eligible) {
      if ((doctor.photo + day) % branch.branchCount !== branch.branchIndex) continue;
      if (doctorId && doctorId !== doctor.doctorId) continue;
      const assignments = branch.services.filter(item => doctor.areas.includes(item.area));
      const offset = assignments.indexOf(service) * serviceSpacingMinutes + doctor.photo % 3 * 10;
      for (const block of appointmentBlocks) {
        const startMinutes = block + offset;
        if (startMinutes < opening || startMinutes + service.minutes > closing) continue;
        const start = day * dayMs + (startMinutes - offsetMinutes) * 60_000;
        if (start <= now.getTime()) continue;
        const startsAt = new Date(start).toISOString();
        slots.push({ id: `${service.serviceId}:${doctor.doctorId}:${startsAt}`, startsAt, doctorId: doctor.doctorId, doctorName: doctor.name });
      }
    }
  }
  return slots.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export function demoExperience(now = new Date()) {
  return branches.map(branch => ({
    ...branch.summary,
    hours: branch.hours,
    services: branch.services,
    doctors: branch.doctors.map(doctor => ({
      ...doctor,
      serviceIds: branch.services.filter(service => doctor.areas.includes(service.area)).map(service => service.serviceId),
    })),
    availability: Object.fromEntries(branch.services.map(service => [
      service.serviceId,
      { slots: slotsFor(branch, service, undefined, now).map(slot => {
        const civil = new Date(Date.parse(slot.startsAt) + offsetMinutes * 60_000).toISOString();
        return { ...slot, localDate: civil.slice(0, 10), localTime: civil.slice(11, 16) };
      }) },
    ])),
  }));
}

export function createDemoCatalogReader({ now = () => new Date() } = {}) {
  return async (pathname, params) => {
    if (pathname === prefix) return ok({ clinics: branches.map(branch => branch.summary) });
    if (pathname === `${prefix}/services`) {
      const query = params.get('q')?.trim();
      if (!query || query.length > 100 || params.getAll('q').length !== 1) {
        return { status: 400, data: { code: 'INVALID_CATALOG_QUERY' } };
      }
      const scale = params.get('scale');
      if (scale && !knownScales.has(scale)) return { status: 400, data: { code: 'INVALID_CATALOG_SCALE' } };
      const terms = normalize(query).split(/\s+/);
      const offers = branches.filter(branch => !scale || branch.summary.scale === scale).flatMap(({ summary, services }) =>
        services.filter(service => terms.every(term => normalize(service.name).includes(term)))
          .map(({ serviceId, name, price }) => ({
            clinicId: summary.clinicId, locationId: summary.locationId, clinicName: summary.name,
            address: summary.address, serviceId, name, price,
          })));
      return ok({ offers: offers.slice(0, 50), hasMore: offers.length > 50 });
    }

    const match = /^\/api\/catalog\/([a-f\d-]+)\/locations\/([a-f\d-]+)(?:\/services\/([a-f\d-]+)\/availability)?$/.exec(pathname);
    if (!match) return missing;
    const [, clinicId, locationId, serviceId] = match;
    const branch = byLocationId.get(locationId);
    if (!branch || branch.summary.clinicId !== clinicId) return missing;
    if (!serviceId) {
      return ok({ ...branch.summary, hours: branch.hours,
        doctors: branch.doctors.map(({ areas, ...doctor }) => ({
          ...doctor, serviceIds: branch.services.filter(service => areas.includes(service.area)).map(service => service.serviceId),
        })),
        services: branch.services.map(({ serviceId, name, price, minutes }) => ({ serviceId, name, price, minutes })),
      });
    }
    const service = branch.services.find(item => item.serviceId === serviceId);
    if (!service) return missing;
    const slots = slotsFor(branch, service, params.get('doctorId'), now());
    return slots ? ok({ timezone, slots }) : missing;
  };
}
