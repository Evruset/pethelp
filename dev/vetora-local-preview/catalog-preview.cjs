const { createHash } = require('node:crypto');
const fixtures = require('./clinic-fixtures.cjs');
const moscow = require('./moscow-clinics.json');
const regions = require('./regional-clinics.cjs');
const { clinicPhotos, portraits } = require('./catalog-images.json');

const media = filename => '/media/' + filename;
const firstNames = ['Алиса', 'Михаил', 'Ирина', 'Матвей', 'Вера', 'Антон', 'Нина', 'Кирилл', 'Агата', 'Марк', 'Майя', 'Ярослав'];
const surnames = ['Светличн', 'Вересов', 'Рябцев', 'Кедров', 'Лунев', 'Яров', 'Ольхов', 'Ласточкин', 'Ясенев', 'Калинов', 'Северин', 'Тихорецк', 'Ветров', 'Соснин', 'Боров', 'Горницк'];
const adjectivalSurnames = new Set(['Светличн', 'Тихорецк', 'Горницк']);
const specialtyProfiles = {
  THERAPIST: ['Терапевт', 'therapy', 'Профиль для проверки первичного приёма и повторных консультаций.'],
  PREVENTIVE: ['Ветеринар по профилактике', 'vaccination', 'Профиль для проверки записи на профилактические услуги.'],
  IMAGING: ['Ветеринарный диагност', 'diagnostic', 'Профиль для проверки записи на диагностические исследования.'],
  DENTIST: ['Ветеринарный стоматолог', 'dental', 'Профиль для проверки записи на стоматологическую консультацию.'],
  CARDIOLOGIST: ['Кардиолог', 'cardiology', 'Профиль для проверки поиска и записи по кардиологии.'],
  DERMATOLOGIST: ['Дерматолог', 'dermatology', 'Профиль для проверки поиска и записи по дерматологии.'],
  SURGEON: ['Хирург', 'surgery', 'Профиль для проверки сценария записи к хирургу.'],
};
const serviceSpecialties = { VACCINATION: 'PREVENTIVE', ULTRASOUND: 'IMAGING', DENTISTRY: 'DENTIST' };

function stableId(key) {
  const hex = createHash('sha256').update('vetora-local-preview/' + key).digest('hex');
  return [hex.slice(0, 8), hex.slice(8, 12), '4' + hex.slice(13, 16), 'a' + hex.slice(17, 20), hex.slice(20, 32)].join('-');
}

function portrait(index, woman) {
  const variants = woman ? portraits.women : portraits.men;
  return media(variants[index % variants.length]);
}

function makeDoctor(key, index, specialtyCode) {
  const firstName = firstNames[index % firstNames.length];
  const stem = surnames[Math.floor(index / firstNames.length) % surnames.length];
  const suffix = adjectivalSurnames.has(stem)
    ? (index % 2 ? 'ий' : 'ая')
    : (index % 2 ? '' : 'а');
  const [specialty, area, description] = specialtyProfiles[specialtyCode];
  return {
    doctorId: stableId('physician/' + key),
    name: firstName + ' ' + stem + suffix,
    specialtyCode,
    specialty,
    areas: [area],
    serviceIds: [],
    experience: 4 + index % 16,
    illustration: portrait(Math.floor(index / 2), index % 2 === 0),
    fictional: true,
    description,
  };
}

function visuals(index, fullGallery = false) {
  const photo = fullGallery ? (index % 2) * 2 : index % clinicPhotos.length;
  const photoCount = fullGallery ? clinicPhotos.length : 3;
  return {
    image: media(clinicPhotos[photo]),
    photos: Array.from({ length: photoCount }, (_, offset) => media(clinicPhotos[(photo + offset * 3) % clinicPhotos.length])),
  };
}

const pilotLocation = '2c273c71-6c32-4cda-85e9-afe86e261512';
const riverLocation = '91000000-0000-4000-8000-000000000003';
const syntheticDescriptions = {
  'clinic-msk-sosny': 'Приём кошек и собак, первичная консультация и профилактическая вакцинация.',
  'clinic-msk-klever': 'Первичный приём и УЗИ брюшной полости кошек и собак.',
  'clinic-spb-verbena': 'Первичный приём и вакцинация кошек и собак.',
  'clinic-spb-fonar': 'Первичный приём и стоматологическая консультация для кошек и собак.',
  'clinic-kzn-lipa': 'Первичный осмотр и запись на УЗИ брюшной полости.',
  'clinic-kzn-luna': 'Первичный осмотр и консультация ветеринарного стоматолога.',
  pilot: 'Базовый филиал для проверки первичного приёма в каталоге и очереди CRM.',
  river: 'Первичный приём и вакцинация кошек и собак.',
  garden: 'Филиал на Большой Полянке с первичными и повторными приёмами.',
  leningrad: 'Филиал на Ленинградском проспекте с отдельным расписанием и очередью.',
};
const supplemental = [
  ...fixtures.map(fixture => ({
    ...fixture,
    city: fixture.address.split(',')[0],
  })),
  { key: 'pilot', locationId: pilotLocation, city: 'Москва', extraService: 'GENERAL_VISIT' },
  { key: 'river', locationId: riverLocation, city: 'Москва', extraService: 'VACCINATION' },
].map((clinic, index) => ({
  ...clinic,
  doctors: [
    { ...makeDoctor(clinic.key + '/general', index * 2, 'THERAPIST'), serviceCode: 'GENERAL_VISIT' },
    { ...makeDoctor(clinic.key + '/specialty', index * 2 + 1, serviceSpecialties[clinic.extraService] || 'THERAPIST'), serviceCode: clinic.extraService },
  ],
}));

const syntheticDetails = [
  ...supplemental,
  { key: 'garden', locationId: '91000000-0000-4000-8000-000000000001', city: 'Москва', district: 'ЦАО' },
  { key: 'leningrad', locationId: '91000000-0000-4000-8000-000000000002', city: 'Москва', district: 'САО' },
].map(({ key, locationId, city, district }, index) => ({
  locationId, city, district, phone: null,
  region: city === 'Казань' ? 'Республика Татарстан' : city,
  synthetic: true,
  hours: 'По расписанию приёмов',
  description: syntheticDescriptions[key],
  ...visuals(index, true),
}));

const listings = [...moscow, ...regions].map(({ key, ...source }, index) => ({
  ...source,
  clinicId: stableId('directory/clinic/' + key),
  locationId: stableId('directory/location/' + key),
  phone: source.phone || null,
  services: [],
  listingOnly: true,
  reviewedOn: '2026-11-30',
  ...visuals(index),
  doctors: [
    makeDoctor(key + '/general', 24 + index * 2, 'THERAPIST'),
    makeDoctor(key + '/specialty', 25 + index * 2, ['DERMATOLOGIST', 'CARDIOLOGIST', 'IMAGING', 'SURGEON'][index % 4]),
  ],
}));

module.exports = { stableId, supplemental, specialtyProfiles, syntheticDetails, listings, portrait };
