import type {HomeClinic} from './clinic-directory';
import {matchesCatalogRegion,type CatalogRegion} from '@/clinics/catalog-region';
export type HomeRegion=CatalogRegion;
export function inHomeRegion(row:HomeClinic,region:HomeRegion){return region==='all'||(row.kind==='directory'?row.clinic.region===(region==='mo'?'Московская область':'Москва'):matchesCatalogRegion(row.clinic.address,region));}
export const homeSpecialties=[{id:'therapy',title:'Терапевт',icon:'therapy'},{id:'surgery',title:'Хирург',icon:'surgery'},{id:'diagnostic',title:'Врач УЗИ',icon:'diagnostic'},{id:'dental',title:'Стоматолог',icon:'dental'},{id:'dermatology',title:'Дерматолог',icon:'care'},{id:'cardiology',title:'Кардиолог',icon:'therapy'}] as const;
export const referenceHomePrices=[
  {
    "id": "sd-kuzminki-therapy",
    "title": "Первичный приём терапевта",
    "network": "Свой Доктор",
    "amount": 2100,
    "url": "https://www.svoydoctor.ru/vladeltsam/tseny/price-list/",
    "checkedAt": "2026-11-05"
  },
  {
    "id": "sd-kuzminki-diagnostic-abdomen",
    "title": "УЗИ брюшной полости",
    "network": "Свой Доктор",
    "amount": 4350,
    "url": "https://www.svoydoctor.ru/vladeltsam/tseny/price-list/",
    "checkedAt": "2026-11-05"
  },
  {
    "id": "sd-kuzminki-microchip",
    "title": "Электронное чипирование",
    "network": "Свой Доктор",
    "amount": 2000,
    "url": "https://www.svoydoctor.ru/vladeltsam/tseny/price-list/",
    "checkedAt": "2026-11-05"
  },
  {
    "id": "sd-kuzminki-vaccine-cat",
    "title": "Поливалентная вакцинация",
    "network": "Свой Доктор",
    "amount": 2500,
    "url": "https://www.svoydoctor.ru/vladeltsam/tseny/price-list/",
    "checkedAt": "2026-11-05"
  },
  {
    "id": "sd-kuzminki-checkup-standard",
    "title": "Чек-ап «Стандартный»",
    "network": "Свой Доктор",
    "amount": 3900,
    "url": "https://www.svoydoctor.ru/vladeltsam/tseny/price-list/",
    "checkedAt": "2026-11-05"
  },
  {
    "id": "bk-mitino-dental-consult",
    "title": "Приём стоматолога",
    "network": "Белый Клык",
    "amount": 7300,
    "url": "https://bkvet.ru/prices/",
    "checkedAt": "2026-11-05"
  }
] as const;
