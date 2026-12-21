const locations = [
  ['msk-sosny', 'Звери и Сосны', 'Москва, Сосновая аллея, 12', 'VACCINATION'],
  ['msk-klever', 'Клевер и Лапы', 'Москва, Липовый переулок, 7', 'ULTRASOUND'],
  ['spb-verbena', 'Вербена Вет', 'Санкт-Петербург, Вербная улица, 16', 'VACCINATION'],
  ['spb-fonar', 'Лапы у Фонаря', 'Санкт-Петербург, Фонарный переулок, 8', 'DENTISTRY'],
  ['kzn-lipa', 'Липа Вет', 'Казань, Липовая улица, 10', 'ULTRASOUND'],
  ['kzn-luna', 'Лунная Лапа', 'Казань, Лунный переулок, 6', 'DENTISTRY'],
];

const id = (prefix, number) => `${prefix}-0000-4000-8000-${String(number).padStart(12, '0')}`;

module.exports = locations.map(([key, name, address, extraService], index) => ({
  key: 'clinic-' + key,
  name,
  address,
  extraService,
  clinicId: id('d1000000', index + 1),
  locationId: id('d1100000', index + 1),
  employeeId: id('d1300000', index + 1),
  serviceIds: [id('d1200000', index * 2 + 1), id('d1200000', index * 2 + 2)],
}));
