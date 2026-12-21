import type {ClinicCatalogHandoff} from '@/clinics/clinic-catalog-api';
export type BookingClinic=ClinicCatalogHandoff&{name:string;address:string;phone:string|null};
export type DirectoryClinic={id:string;name:string;address:string;official:string;checkedAt:string;region?:string};
export type ApprovedClinicPhoto={uri:string;source:string;credit:string;permissionEvidence:string};
const assetUri=(value:any):string=>typeof value==='string'?value:value.uri??value.default;
// Exact branch sources and user permission confirmation: dev/vetora-home-refresh/photos.json.
export const approvedClinicPhotos:Record<string,ApprovedClinicPhoto>={
  'bk-mitino':{uri:assetUri(require('../../assets/vetora-home/clinics/bk-mitino.jpg')),source:"https://www.bkvet.ru/contacts/mitino/",credit:"Фото: Белый Клык — Митино",permissionEvidence:"User confirmed permission for BK/Svoy Doctor clinic photographs in this chat on 2026-11-02; no independent licence verification."},
  'bk-presnya':{uri:assetUri(require('../../assets/vetora-home/clinics/bk-presnya.jpg')),source:"https://www.bkvet.ru/contacts/presnya/",credit:"Фото: Белый Клык — Пресня",permissionEvidence:"User confirmed permission for BK/Svoy Doctor clinic photographs in this chat on 2026-11-02; no independent licence verification."},
  'bk-krylatskoe':{uri:assetUri(require('../../assets/vetora-home/clinics/bk-krylatskoe.jpg')),source:"https://www.bkvet.ru/contacts/krylatskoe/",credit:"Фото: Белый Клык — Крылатское",permissionEvidence:"User confirmed permission for BK/Svoy Doctor clinic photographs in this chat on 2026-11-02; no independent licence verification."},
  'sd-kuzminki':{uri:assetUri(require('../../assets/vetora-home/clinics/sd-kuzminki.jpg')),source:"https://www.svoydoctor.ru/vladeltsam/filialy/filial-kuzminki/",credit:"Фото: Свой Доктор — Кузьминки",permissionEvidence:"User confirmed permission for BK/Svoy Doctor clinic photographs in this chat on 2026-11-02; no independent licence verification."},
  'sd-biryulevo':{uri:assetUri(require('../../assets/vetora-home/clinics/sd-biryulevo.jpg')),source:"https://www.svoydoctor.ru/vladeltsam/filialy/filial-biryulevo/",credit:"Фото: Свой Доктор — Бирюлёво",permissionEvidence:"User confirmed permission for BK/Svoy Doctor clinic photographs in this chat on 2026-11-02; no independent licence verification."},
  'sd-chertanovo':{uri:assetUri(require('../../assets/vetora-home/clinics/sd-chertanovo.jpg')),source:"https://www.svoydoctor.ru/vladeltsam/filialy/filial-chertanovo/",credit:"Фото: Свой Доктор — Чертаново",permissionEvidence:"User confirmed permission for BK/Svoy Doctor clinic photographs in this chat on 2026-11-02; no independent licence verification."},
  'sd-krasnogorsk':{uri:assetUri(require('../../assets/vetora-home/clinics/sd-krasnogorsk.jpg')),source:"https://www.svoydoctor.ru/vladeltsam/filialy/filial-krasnogorsk/",credit:"Фото: Свой Доктор — Красногорск",permissionEvidence:"User confirmed permission for BK/Svoy Doctor clinic photographs in this chat on 2026-11-02; no independent licence verification."},
  'sd-mytishchi':{uri:assetUri(require('../../assets/vetora-home/clinics/sd-mytishchi.jpg')),source:"https://www.svoydoctor.ru/vladeltsam/filialy/filial-mytishchi/",credit:"Фото: Свой Доктор — Мытищи",permissionEvidence:"User confirmed permission for BK/Svoy Doctor clinic photographs in this chat on 2026-11-02; no independent licence verification."},
};
export const directoryClinics:DirectoryClinic[]=[
  {
    "id": "bk-mitino",
    "name": "Белый Клык — Митино",
    "address": "Москва, Митинская улица, 55, корпус 1",
    "official": "https://www.bkvet.ru/contacts/mitino/",
    "checkedAt": "2026-11-02",
    "region": "Москва"
  },
  {
    "id": "bk-presnya",
    "name": "Белый Клык — Пресня",
    "address": "Москва, Красная Пресня, 6/2",
    "official": "https://www.bkvet.ru/contacts/presnya/",
    "checkedAt": "2026-11-02",
    "region": "Москва"
  },
  {
    "id": "bk-krylatskoe",
    "name": "Белый Клык — Крылатское",
    "address": "Москва, Крылатская улица, 5",
    "official": "https://www.bkvet.ru/contacts/krylatskoe/",
    "checkedAt": "2026-11-02",
    "region": "Москва"
  },
  {
    "id": "sd-kuzminki",
    "name": "Свой Доктор — Кузьминки",
    "address": "Москва, Жигулёвская улица, 6, корпус 2",
    "official": "https://www.svoydoctor.ru/vladeltsam/filialy/filial-kuzminki/",
    "checkedAt": "2026-11-02",
    "region": "Москва"
  },
  {
    "id": "sd-biryulevo",
    "name": "Свой Доктор — Бирюлёво",
    "address": "Москва, Медынская улица, 5А, корпус 1",
    "official": "https://www.svoydoctor.ru/vladeltsam/filialy/filial-biryulevo/",
    "checkedAt": "2026-11-02",
    "region": "Москва"
  },
  {
    "id": "sd-chertanovo",
    "name": "Свой Доктор — Чертаново",
    "address": "Москва, Россошанская улица, 4, корпус 1",
    "official": "https://www.svoydoctor.ru/vladeltsam/filialy/filial-chertanovo/",
    "checkedAt": "2026-11-02",
    "region": "Москва"
  },
  {
    "id": "sd-krasnogorsk",
    "name": "Свой Доктор — Красногорск",
    "address": "Московская область, Красногорск, улица Карбышева, 20",
    "official": "https://www.svoydoctor.ru/vladeltsam/filialy/filial-krasnogorsk/",
    "checkedAt": "2026-11-02",
    "region": "Московская область"
  },
  {
    "id": "sd-mytishchi",
    "name": "Свой Доктор — Мытищи",
    "address": "Московская область, Мытищи, Новомытищинский проспект, 76А",
    "official": "https://www.svoydoctor.ru/vladeltsam/filialy/filial-mytishchi/",
    "checkedAt": "2026-11-02",
    "region": "Московская область"
  }
];
export type HomeClinic={kind:'booking';key:string;clinic:BookingClinic}|{kind:'directory';key:string;clinic:DirectoryClinic};
export function homeClinics(bookable:BookingClinic[],query:string,includeBookable=true):HomeClinic[]{const term=query.trim().toLocaleLowerCase('ru-RU');return [...(includeBookable?bookable.map(clinic=>({kind:'booking' as const,key:'booking:'+clinic.locationId,clinic})):[]),...directoryClinics.map(clinic=>({kind:'directory' as const,key:'directory:'+clinic.id,clinic}))].filter(row=>`${row.clinic.name} ${row.clinic.address}`.toLocaleLowerCase('ru-RU').includes(term));}
export function verifiedClinicPhoto(id:string,registry=approvedClinicPhotos){const photo=registry[id];return photo?.permissionEvidence.trim()?photo:undefined;}

/** Reuse an editorial photo only when both the real branch name and address agree. */
export function verifiedPhotoForClinic(clinic:{name:string;address:string}){
  const normalize=(value:string)=>value.normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU');
  const matches=directoryClinics.filter(branch=>normalize(branch.name)===normalize(clinic.name)&&normalize(branch.address)===normalize(clinic.address));
  return matches.length===1?verifiedClinicPhoto(matches[0].id):undefined;
}
