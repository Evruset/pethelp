/* Vetora UI shared by the Iteration 35 reference, demo and connected catalog. */
(() => {
'use strict';
const experience = window.VETORA_EXPERIENCE;
const { clinics, doctors } = experience || window.VETORA_DATA;
// Fixtures from the archived visual reference are kept outside the running catalog.
// V23: Old v18 image override removed; doctor photography is assigned below after all profiles are created.
// Extra clinics and prices below are explicitly fictional fixtures for design review.
const vetoraDemoClinics=[{"id":"vd-sokol","network":"Vetora","name":"Ветора Лапа — Сокол","address":"Москва, район Сокол · адрес уточняется","url":"","imgCredit":"Фото клиники","priceUrl":"","sourceScope":"Сведения о клинике","services":[{"id":"therapy-demo","title":"Первичный приём терапевта","category":"therapy","price":1700,"detail":"Первичная консультация, сбор анамнеза, осмотр; исследования отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"surgery-demo","title":"Консультация хирурга","category":"surgery","price":2290,"detail":"Осмотр хирурга без стоимости операции.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"diagnostic-demo","title":"УЗИ брюшной полости","category":"diagnostic","price":2580,"detail":"УЗИ; заключение; консультация другого врача отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"radiology-demo","title":"Рентген (одна проекция)","category":"radiology","price":1800,"detail":"Одна проекция без седации и дополнительных снимков.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"dermatology-demo","title":"Приём дерматолога","category":"dermatology","price":2190,"detail":"Осмотр кожи и шерсти; анализы отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"ophthalmology-demo","title":"Приём офтальмолога","category":"ophthalmology","price":2580,"detail":"Осмотр глаз; специальные тесты по показаниям.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"cardiology-demo","title":"Приём кардиолога","category":"cardiology","price":2900,"detail":"Консультация; ЭХО/ЭКГ отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"dietetics-demo","title":"Консультация диетолога","category":"dietetics","price":1990,"detail":"Разбор рациона и рекомендации по кормлению.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"dental-demo","title":"Приём стоматолога","category":"dental","price":2300,"detail":"Консультация и осмотр полости рта без лечения.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"traumatology-demo","title":"Приём травматолога","category":"traumatology","price":2690,"detail":"Осмотр опорно-двигательного аппарата.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"neurology-demo","title":"Приём невролога","category":"neurology","price":3280,"detail":"Первичная неврологическая консультация.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"orthopedics-demo","title":"Приём ортопеда","category":"orthopedics","price":2700,"detail":"Осмотр суставов, план диагностики.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"pulmonology-demo","title":"Приём пульмонолога","category":"pulmonology","price":2890,"detail":"Первичная оценка дыхательной системы.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"reproduction-demo","title":"Консультация репродуктолога","category":"reproduction","price":2680,"detail":"Сбор анамнеза, осмотр, рекомендации.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"endosurgery-demo","title":"Консультация эндохирурга","category":"endosurgery","price":3200,"detail":"Осмотр и выбор метода вмешательства.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"intensive-demo","title":"Консультация реаниматолога","category":"intensive","price":3380,"detail":"Оценка состояния; лечение и стационар отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"anesthesia-demo","title":"Консультация анестезиолога","category":"anesthesia","price":2200,"detail":"Оценка анестезиологических рисков.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"inpatient-demo","title":"Стационар (сутки)","category":"inpatient","price":5590,"detail":"Базовое размещение; препараты и процедуры отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true}],"city":"Москва","hours":"09:00–22:00","location":"Сокол","area":"nw","phone":"","image":"media/4957a2e8b20ab5186ff99c16.webp","verifiedAt":"","priceVerifiedAt":"","priceScope":"demo","isDemo":true,"score":4.6,"reviews":81},{"id":"vd-arbat","network":"Vetora","name":"Ветора Питомец — Арбат","address":"Москва, район Арбат · адрес уточняется","url":"","imgCredit":"Фото клиники","priceUrl":"","sourceScope":"Сведения о клинике","services":[{"id":"therapy-demo","title":"Первичный приём терапевта","category":"therapy","price":1830,"detail":"Первичная консультация, сбор анамнеза, осмотр; исследования отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"surgery-demo","title":"Консультация хирурга","category":"surgery","price":2420,"detail":"Осмотр хирурга без стоимости операции.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"diagnostic-demo","title":"УЗИ брюшной полости","category":"diagnostic","price":2710,"detail":"УЗИ; заключение; консультация другого врача отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"radiology-demo","title":"Рентген (одна проекция)","category":"radiology","price":1930,"detail":"Одна проекция без седации и дополнительных снимков.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"dermatology-demo","title":"Приём дерматолога","category":"dermatology","price":2320,"detail":"Осмотр кожи и шерсти; анализы отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"ophthalmology-demo","title":"Приём офтальмолога","category":"ophthalmology","price":2710,"detail":"Осмотр глаз; специальные тесты по показаниям.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"cardiology-demo","title":"Приём кардиолога","category":"cardiology","price":3030,"detail":"Консультация; ЭХО/ЭКГ отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"oncology-demo","title":"Приём онколога","category":"oncology","price":3410,"detail":"Первичный осмотр; цитология и анализы отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"dental-demo","title":"Приём стоматолога","category":"dental","price":2430,"detail":"Консультация и осмотр полости рта без лечения.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"traumatology-demo","title":"Приём травматолога","category":"traumatology","price":2820,"detail":"Осмотр опорно-двигательного аппарата.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"neurology-demo","title":"Приём невролога","category":"neurology","price":3410,"detail":"Первичная неврологическая консультация.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"orthopedics-demo","title":"Приём ортопеда","category":"orthopedics","price":2830,"detail":"Осмотр суставов, план диагностики.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"pulmonology-demo","title":"Приём пульмонолога","category":"pulmonology","price":3020,"detail":"Первичная оценка дыхательной системы.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"reproduction-demo","title":"Консультация репродуктолога","category":"reproduction","price":2810,"detail":"Сбор анамнеза, осмотр, рекомендации.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"endocrinology-demo","title":"Приём эндокринолога","category":"endocrinology","price":3020,"detail":"Первичная консультация; лабораторные тесты отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"intensive-demo","title":"Консультация реаниматолога","category":"intensive","price":3510,"detail":"Оценка состояния; лечение и стационар отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"anesthesia-demo","title":"Консультация анестезиолога","category":"anesthesia","price":2330,"detail":"Оценка анестезиологических рисков.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"inpatient-demo","title":"Стационар (сутки)","category":"inpatient","price":5720,"detail":"Базовое размещение; препараты и процедуры отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true}],"city":"Москва","hours":"08:00–23:00","location":"Арбат","area":"center","phone":"","image":"media/f7b2a29309b05d5a9d0a00ef.webp","verifiedAt":"","priceVerifiedAt":"","priceScope":"demo","isDemo":true,"score":4.7,"reviews":130},{"id":"vd-yasenevo","network":"Vetora","name":"Добрый Ветеринар — Ясенево","address":"Москва, район Ясенево · адрес уточняется","url":"","imgCredit":"Фото клиники","priceUrl":"","sourceScope":"Сведения о клинике","services":[{"id":"therapy-demo","title":"Первичный приём терапевта","category":"therapy","price":1960,"detail":"Первичная консультация, сбор анамнеза, осмотр; исследования отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"surgery-demo","title":"Консультация хирурга","category":"surgery","price":2550,"detail":"Осмотр хирурга без стоимости операции.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"diagnostic-demo","title":"УЗИ брюшной полости","category":"diagnostic","price":2840,"detail":"УЗИ; заключение; консультация другого врача отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"radiology-demo","title":"Рентген (одна проекция)","category":"radiology","price":2060,"detail":"Одна проекция без седации и дополнительных снимков.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"dermatology-demo","title":"Приём дерматолога","category":"dermatology","price":2450,"detail":"Осмотр кожи и шерсти; анализы отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"ophthalmology-demo","title":"Приём офтальмолога","category":"ophthalmology","price":2840,"detail":"Осмотр глаз; специальные тесты по показаниям.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"cardiology-demo","title":"Приём кардиолога","category":"cardiology","price":3160,"detail":"Консультация; ЭХО/ЭКГ отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"dietetics-demo","title":"Консультация диетолога","category":"dietetics","price":2250,"detail":"Разбор рациона и рекомендации по кормлению.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"oncology-demo","title":"Приём онколога","category":"oncology","price":3540,"detail":"Первичный осмотр; цитология и анализы отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"dental-demo","title":"Приём стоматолога","category":"dental","price":2560,"detail":"Консультация и осмотр полости рта без лечения.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"traumatology-demo","title":"Приём травматолога","category":"traumatology","price":2950,"detail":"Осмотр опорно-двигательного аппарата.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"neurology-demo","title":"Приём невролога","category":"neurology","price":3540,"detail":"Первичная неврологическая консультация.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"orthopedics-demo","title":"Приём ортопеда","category":"orthopedics","price":2960,"detail":"Осмотр суставов, план диагностики.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"pulmonology-demo","title":"Приём пульмонолога","category":"pulmonology","price":3150,"detail":"Первичная оценка дыхательной системы.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"reproduction-demo","title":"Консультация репродуктолога","category":"reproduction","price":2940,"detail":"Сбор анамнеза, осмотр, рекомендации.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"endosurgery-demo","title":"Консультация эндохирурга","category":"endosurgery","price":3460,"detail":"Осмотр и выбор метода вмешательства.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"endocrinology-demo","title":"Приём эндокринолога","category":"endocrinology","price":3150,"detail":"Первичная консультация; лабораторные тесты отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"intensive-demo","title":"Консультация реаниматолога","category":"intensive","price":3640,"detail":"Оценка состояния; лечение и стационар отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"anesthesia-demo","title":"Консультация анестезиолога","category":"anesthesia","price":2460,"detail":"Оценка анестезиологических рисков.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"inpatient-demo","title":"Стационар (сутки)","category":"inpatient","price":5850,"detail":"Базовое размещение; препараты и процедуры отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true}],"city":"Москва","hours":"Круглосуточно","location":"Ясенево","area":"south","phone":"","image":"media/15aecf4fc06fc10d24cc086c.webp","verifiedAt":"","priceVerifiedAt":"","priceScope":"demo","isDemo":true,"score":4.7,"reviews":179},{"id":"vd-khimki","network":"Vetora","name":"ЗооМедика — Химки","address":"Московская область, Химки · адрес уточняется","url":"","imgCredit":"Фото клиники","priceUrl":"","sourceScope":"Сведения о клинике","services":[{"id":"therapy-demo","title":"Первичный приём терапевта","category":"therapy","price":2090,"detail":"Первичная консультация, сбор анамнеза, осмотр; исследования отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"surgery-demo","title":"Консультация хирурга","category":"surgery","price":2680,"detail":"Осмотр хирурга без стоимости операции.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"diagnostic-demo","title":"УЗИ брюшной полости","category":"diagnostic","price":2970,"detail":"УЗИ; заключение; консультация другого врача отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"radiology-demo","title":"Рентген (одна проекция)","category":"radiology","price":2190,"detail":"Одна проекция без седации и дополнительных снимков.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"dermatology-demo","title":"Приём дерматолога","category":"dermatology","price":2580,"detail":"Осмотр кожи и шерсти; анализы отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"cardiology-demo","title":"Приём кардиолога","category":"cardiology","price":3290,"detail":"Консультация; ЭХО/ЭКГ отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"dietetics-demo","title":"Консультация диетолога","category":"dietetics","price":2380,"detail":"Разбор рациона и рекомендации по кормлению.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"oncology-demo","title":"Приём онколога","category":"oncology","price":3670,"detail":"Первичный осмотр; цитология и анализы отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"dental-demo","title":"Приём стоматолога","category":"dental","price":2690,"detail":"Консультация и осмотр полости рта без лечения.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"traumatology-demo","title":"Приём травматолога","category":"traumatology","price":3080,"detail":"Осмотр опорно-двигательного аппарата.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"neurology-demo","title":"Приём невролога","category":"neurology","price":3670,"detail":"Первичная неврологическая консультация.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"orthopedics-demo","title":"Приём ортопеда","category":"orthopedics","price":3090,"detail":"Осмотр суставов, план диагностики.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"reproduction-demo","title":"Консультация репродуктолога","category":"reproduction","price":3070,"detail":"Сбор анамнеза, осмотр, рекомендации.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"endosurgery-demo","title":"Консультация эндохирурга","category":"endosurgery","price":3590,"detail":"Осмотр и выбор метода вмешательства.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"endocrinology-demo","title":"Приём эндокринолога","category":"endocrinology","price":3280,"detail":"Первичная консультация; лабораторные тесты отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"intensive-demo","title":"Консультация реаниматолога","category":"intensive","price":3770,"detail":"Оценка состояния; лечение и стационар отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"anesthesia-demo","title":"Консультация анестезиолога","category":"anesthesia","price":2590,"detail":"Оценка анестезиологических рисков.","scope":"demo_price","additional":"","applies":"","isDemo":true},{"id":"inpatient-demo","title":"Стационар (сутки)","category":"inpatient","price":5980,"detail":"Базовое размещение; препараты и процедуры отдельно.","scope":"demo_price","additional":"","applies":"","isDemo":true}],"city":"Московская область","hours":"10:00–21:00","location":"Химки","area":"mo","phone":"","image":"media/7a81571d52fddf253de36ab8.webp","verifiedAt":"","priceVerifiedAt":"","priceScope":"demo","isDemo":true,"score":4.8,"reviews":228}];
const vetoraStaticMap='media/203330b0dde61457dee922cc.webp';
if (!experience) clinics.push(...vetoraDemoClinics);
if (!experience) doctors.forEach((d,i)=>{d.clinicId=clinics[i%clinics.length].id;d.experience=6+(i*3)%19;d.demoRating=(4.6+(i%4)*.1).toFixed(1);d.demoReviewCount=24+(i*11)%140;});

const vetoraReferenceClinic={...vetoraDemoClinics[0],id:'vd-tailhelp',name:'Хвостатая помощь',
 network:'Ветеринарная клиника',address:'Москва, Складочная улица, 1, стр. 9',
 location:'Савёловская',image:'assets/vetora17/clinic-garden.webp',
 hours:'Ежедневно 10:00–23:00',phone:'',isDemo:true,score:4.8,reviews:128,
 services:vetoraDemoClinics[0].services.map(s=>({...s,price:s.category==='therapy'?1500:s.price}))};
if (!experience) clinics.unshift(vetoraReferenceClinic);
// Vetora 17 — additional fictional locations with photographic assets.
const vetora17Clinics=[{"id": "vd-north-star", "name": "Северная Лапа — Аэропорт", "address": "Москва, район Аэропорт · адрес уточняется", "location": "Аэропорт", "image": "assets/vetora17/clinic-garden.webp", "score": 4.8}, {"id": "vd-paw-town", "name": "Лапа и Город — Академическая", "address": "Москва, Академический район · адрес уточняется", "location": "Академическая", "image": "assets/vetora17/clinic-pets.webp", "score": 4.7}, {"id": "vd-soft-paw", "name": "Тёплые Лапы — Проспект Мира", "address": "Москва, район Мещанский · адрес уточняется", "location": "Проспект Мира", "image": "assets/vetora17/clinic-reception.webp", "score": 4.9}, {"id": "vd-health-pet", "name": "Здоровый Хвост — Таганская", "address": "Москва, Таганский район · адрес уточняется", "location": "Таганская", "image": "assets/vetora17/clinic-examination.webp", "score": 4.8}, {"id": "vd-bluepaw", "name": "Синяя Лапа — Белорусская", "address": "Москва, район Беговой · адрес уточняется", "location": "Белорусская", "image": "assets/vetora17/clinic-garden-detail.webp", "score": 4.6}, {"id": "vd-moonpet", "name": "Луна и Питомцы — Тушино", "address": "Москва, район Южное Тушино · адрес уточняется", "location": "Сходненская", "image": "assets/vetora17/clinic-pets-entrance.webp", "score": 4.8}, {"id": "vd-silvervet", "name": "Серебряный Вет — Измайлово", "address": "Москва, район Измайлово · адрес уточняется", "location": "Измайловская", "image": "assets/vetora17/clinic-reception-wide.webp", "score": 4.7}, {"id": "vd-kindpaw", "name": "Добрые Лапки — Крылатское", "address": "Москва, район Крылатское · адрес уточняется", "location": "Крылатское", "image": "assets/vetora17/clinic-exam-diagnostic.webp", "score": 4.9}];
if (!experience) vetora17Clinics.forEach((fixture,i)=>{
 const sample=vetoraDemoClinics[i%vetoraDemoClinics.length];
 const c={...sample,...fixture,network:'Vetora',area:['nw','south','center','center','center','nw','center','nw'][i],
  isDemo:true,phone:'',reviews:38+i*17,sourceScope:'Сведения о клинике',
  imgCredit:'Фото клиники',
  services:sample.services.map((v,j)=>({...v,id:'v17-'+i+'-'+j,isDemo:true})),
  photos:[fixture.image,'assets/vetora17/clinic-reception.webp',
   'assets/vetora17/clinic-examination.webp','assets/vetora17/clinic-pets.webp',
   'assets/vetora17/clinic-garden.webp','assets/vetora17/clinic-reception-wide.webp',
   'assets/vetora17/clinic-exam-diagnostic.webp','assets/vetora17/clinic-pets-entrance.webp',
   'assets/vetora17/clinic-garden-detail.webp']};
 clinics.push(c);
});

const refGallery=["assets/vetora17/clinic-garden.webp","assets/vetora17/clinic-reception.webp","assets/vetora17/clinic-examination.webp","assets/vetora17/clinic-pets.webp","assets/vetora17/clinic-reception-wide.webp","assets/vetora17/clinic-exam-diagnostic.webp","assets/vetora17/clinic-pets-entrance.webp","assets/vetora17/clinic-garden-detail.webp","assets/vetora-ref-clinic-0.webp","assets/vetora-ref-clinic-1.webp","assets/vetora-ref-clinic-2.webp","assets/vetora-ref-clinic-3.webp","assets/vetora-ref-clinic-4.webp","assets/vetora-ref-clinic-5.webp","assets/vetora-ref-clinic-6.webp","assets/vetora-ref-clinic-7.webp","assets/vetora-ref-clinic-8.webp"];
if (!experience) {

const vxReferenceOrder=['therapy','surgery','diagnostic','radiology','dermatology','ophthalmology','cardiology','dietetics','oncology','dental','traumatology','neurology','orthopedics','pulmonology','reproduction','endosurgery','endocrinology','intensive','anesthesia','inpatient','vaccination'];
const vxRichServiceExamples={
 therapy:['Первичный приём терапевта','Повторный приём терапевта','Первичный приём гастроэнтеролога','Первичный приём дерматолога','Первичный приём инфекциониста','Первичный приём пульмонолога','Первичный приём стоматолога','Первичный приём кардиолога','Первичный приём эндокринолога','Первичный приём онколога','Первичный приём невролога','Приём врача общей практики','Консультация по питанию','Контрольный осмотр после лечения','Консультация по профилактике','Первичный осмотр щенка','Первичный осмотр котёнка','Приём животных старшего возраста','Осмотр перед вакцинацией','Осмотр перед операцией','Повторная консультация по анализам','Оценка общего состояния пациента','Приём врача по записи','Профилактический осмотр'],
 surgery:['Первичный приём хирурга','Осмотр перед вмешательством','Хирургическая обработка раны','Снятие швов','Перевязка после операции','Консультация по стерилизации','Повторный приём хирурга','Контроль после операции'],
 diagnostic:['УЗИ брюшной полости','УЗИ мочевого пузыря','УЗИ сердца','УЗИ печени и желчного пузыря','УЗИ почек','УЗИ репродуктивных органов','УЗИ мягких тканей','Подготовка к УЗИ'],
 radiology:['Рентген грудной клетки','Рентген конечности','Рентген брюшной полости','Рентген позвоночника','Рентген суставов','Второй снимок','Контрастное рентгенологическое исследование','Расшифровка исследования'],
 dermatology:['Первичный приём дерматолога','Повторный приём дерматолога','Осмотр кожных покровов','Соскоб кожи','Трихограмма','Цитология кожи','Отоскопия','Подбор плана ухода'],
 ophthalmology:['Первичный приём офтальмолога','Повторный приём офтальмолога','Исследование роговицы','Тест Ширмера','Тонометрия глаза','Осмотр глазного дна','Промывание слёзного канала','Офтальмологический контроль'],
 cardiology:['Первичный приём кардиолога','Повторный приём кардиолога','ЭКГ','ЭХО-КГ','Измерение давления','Кардиомониторинг','Оценка сердечного ритма','Приём по результатам обследования'],
 dietetics:['Первичный приём диетолога','План питания','Коррекция рациона','Расчёт нормы кормления','Консультация по снижению веса','Консультация по лечебному корму'],
 oncology:['Первичный приём онколога','Повторный приём онколога','Оценка новообразования','Цитология образования','Контроль после терапии','План обследования'],
 dental:['Первичный приём стоматолога','Осмотр ротовой полости','Ультразвуковая чистка зубов','Удаление зубного камня','Стоматологический рентген','Контроль после чистки'],
 traumatology:['Первичный приём травматолога','Контроль травмы','Наложение повязки','Снятие фиксирующей повязки','Осмотр после ушиба','Консультация после перелома'],
 neurology:['Первичный приём невролога','Повторный приём невролога','Оценка неврологического статуса','Контроль терапии','Осмотр при нарушении походки','Неврологическая консультация'],
 orthopedics:['Первичный приём ортопеда','Повторный приём ортопеда','Оценка походки','Осмотр суставов','Ортопедический контроль','Консультация по реабилитации'],
 pulmonology:['Первичный приём пульмонолога','Осмотр дыхательной системы','Аускультация','Контроль дыхания','Пульсоксиметрия','Повторный приём'],
 reproduction:['Консультация по репродукции','Подготовка к вязке','УЗИ беременности','Контроль беременности','Первичный приём репродуктолога','Повторный приём'],
 endosurgery:['Консультация по эндохирургии','Подготовка к лапароскопии','Осмотр перед эндоскопией','Эндоскопическое исследование','Контроль после операции','Повторный приём'],
 endocrinology:['Первичный приём эндокринолога','Повторный приём эндокринолога','Консультация по диабету','Контроль гормональной терапии','Интерпретация анализов','Эндокринологический осмотр'],
 intensive:['Консультация реаниматолога','Наблюдение в ОРИТ','Интенсивная терапия','Мониторинг состояния','Кислородная поддержка','Контроль после стабилизации'],
 anesthesia:['Осмотр анестезиолога','Анестезиологическая консультация','Оценка анестезиологического риска','Седация','Мониторинг при анестезии','Контроль после анестезии'],
 inpatient:['Стационар дневной','Стационар ночной','Наблюдение после операции','Мониторинг в стационаре','Медицинский уход','Кормление и наблюдение'],
 vaccination:['Вакцинация комплексная','Вакцинация против бешенства','Повторная вакцинация','Осмотр перед прививкой','Выдача записи о прививке','Вакцинация котёнка']
};
// Names, prices, photos and slots are explicitly demo fixtures, not clinic records.
for(const [cat,names] of Object.entries(vxRichServiceExamples)){
 names.forEach((title,i)=>{if(vetoraReferenceClinic.services.some(s=>s.title===title))return;
 vetoraReferenceClinic.services.push({id:'vx-'+cat+'-'+i,title,category:cat,price:800+(vxReferenceOrder.indexOf(cat)*125)+(i%9)*170,detail:'Стоимость услуги. Исследования и материалы оплачиваются дополнительно.',scope:'demo_price',additional:'Отдельно оплачиваются назначенные исследования и материалы',applies:'Стоимость от',isDemo:true});});
}

// Eight fictional doctor profiles for the reference clinic; images reused from existing self-contained assets.
// Vetora 17: eight distinct fictional clinic professionals, not clones of catalog identities.
const refDoctorBios=[["Наталья Белова", "Ветеринарный терапевт", "Терапия, профилактика и помощь взрослым питомцам."], ["Дмитрий Волков", "Ветеринарный хирург", "Хирургические консультации и послеоперационное наблюдение."], ["Анна Корнеева", "Ветеринарный дерматолог", "Заболевания кожи, аллергии и подбор диагностики."], ["Виктор Соколов", "Ветеринарный кардиолог", "Консультации при заболеваниях сердца у собак и кошек."], ["Марина Игнатьева", "Ветеринарный стоматолог", "Профилактика и лечение заболеваний полости рта."], ["Алексей Семёнов", "Врач ультразвуковой диагностики", "УЗИ органов брюшной полости, контрольные исследования."], ["Екатерина Крылова", "Ветеринарный онколог", "Диагностика новообразований и план наблюдения."], ["Сергей Васильев", "Ветеринарный анестезиолог", "Оценка рисков и подготовка к оперативному лечению."]];
for(let i=0;i<8;i++){
 const original=doctors[i];
 const [name,title,description]=refDoctorBios[i];
 const refCategories=[['therapy'],['surgery'],['dermatology'],['cardiology'],['dental'],['diagnostic'],['oncology'],['anesthesia']];
 doctors.push({...original,categories:refCategories[i],id:'vx-ref-doctor-'+i,clinicId:'vd-tailhelp',name,title,description,
  image:'assets/vetora17/doctor-team-'+String(i+1).padStart(2,'0')+'.webp',
  experience:6+i*2,isDemo:true});
}
// Additional high-resolution portrait profiles, placed first in the doctors directory.
const vetora17Doctors=[
 {name:'Анастасия Орлова',title:'Ветеринарный терапевт',image:'assets/vetora17/doctor-female-young.webp',clinicId:'vd-north-star',categories:['therapy'],experience:11,description:'Профилактика и лечение распространённых заболеваний собак и кошек.'},
 {name:'Михаил Громов',title:'Ветеринарный хирург',image:'assets/vetora17/doctor-male.webp',clinicId:'vd-paw-town',categories:['surgery'],experience:16,description:'Хирургические консультации, малотравматичные операции и реабилитация.'},
 {name:'Ольга Лебедева',title:'Ветеринарный кардиолог',image:'assets/vetora17/doctor-female-senior.webp',clinicId:'vd-soft-paw',categories:['cardiology'],experience:19,description:'Диагностика заболеваний сердца и наблюдение питомцев старшего возраста.'}
];
vetora17Doctors.forEach((v,i)=>doctors.unshift({
 ...doctors[i+1],...v,id:'v17-doc-'+i,isDemo:true,demoRating:'4.8',
 demoReviewCount:65+i*16
}));


/* V23 doctor photo audit: override all previously rejected images here, after the 43 profiles exist.
   The photo source is shared by directory cards, clinic team cards and doctor-detail dialogs. */
const VETORA_V23_DOCTOR_PHOTOS = {"f_mature":"media/75692f2a8a81450cd04d3c09.webp","f_curly":"media/27c73346d1aee35bf4e9181b.webp","f_cat":"media/31b688c447b001eefb61055a.webp","f_dog":"media/e146e1992fb2826500fda8af.webp","f_glasses":"media/03e069198c2294f7aebe593f.webp","f_senior":"media/b9cba405e037888a0e4a12ac.webp","f_therapist":"media/798d72b6d80794f5f4e5aba8.webp","m_senior":"media/0afadc9550d387f2ec7554a3.webp","m_surgeon":"media/0d6f97a75005514750c125cf.webp","m_other":"media/a465b360e00d4d3c5b29f79e.webp","m_clinic":"media/48e8065f97dc2257ce1bbb6e.webp"};
const VETORA_V23_DOCTOR_ASSIGNMENTS = {"v17-doc-0":"f_curly","demo-vet-01":"f_cat","demo-vet-02":"m_surgeon","demo-vet-03":"f_dog","demo-vet-04":"m_other","demo-vet-05":"f_glasses","demo-vet-06":"m_senior","demo-vet-07":"f_mature","demo-vet-08":"m_clinic","demo-vet-09":"m_surgeon","demo-vet-10":"f_senior","demo-vet-11":"m_other","demo-vet-12":"f_therapist","demo-vet-13":"m_senior","demo-vet-14":"f_curly","demo-vet-15":"m_clinic","demo-vet-16":"f_cat","demo-vet-17":"m_surgeon","demo-vet-18":"f_dog","demo-vet-19":"f_glasses","demo-vet-20":"m_other","demo-vet-21":"f_mature","demo-vet-22":"m_senior","demo-vet-23":"f_senior","demo-vet-24":"m_clinic","demo-vet-25":"f_therapist","demo-vet-26":"f_curly","demo-vet-27":"m_surgeon","demo-vet-28":"f_cat","demo-vet-29":"m_other","demo-vet-30":"f_dog","demo-vet-31":"f_glasses","demo-vet-32":"m_senior","vx-ref-doctor-0":"f_mature","vx-ref-doctor-1":"m_clinic","vx-ref-doctor-2":"f_senior","vx-ref-doctor-3":"m_surgeon","vx-ref-doctor-4":"f_therapist","vx-ref-doctor-5":"m_other","vx-ref-doctor-6":"f_curly","vx-ref-doctor-7":"m_senior"};
for (const doctor of doctors) {
  const photoId = VETORA_V23_DOCTOR_ASSIGNMENTS[doctor.id];
  if (photoId) doctor.image = VETORA_V23_DOCTOR_PHOTOS[photoId];
}
window.VETORA_V23_PHOTO_AUDIT = {
  totalProfiles: doctors.length,
  replacedProfiles: doctors.filter(d => VETORA_V23_DOCTOR_ASSIGNMENTS[d.id]).length,
  retainedApprovedProfiles: ['v17-doc-2','v17-doc-1'],
  unresolvedProfiles: doctors.filter(d => !d.image || (!VETORA_V23_DOCTOR_ASSIGNMENTS[d.id] && !['v17-doc-2','v17-doc-1'].includes(d.id))).map(d => d.name)
};

}
const vx={reviewTab:'2',trustTab:'2',galleryExpanded:false};
const dirUI={filters:true,map:true,openNow:false,daySlots:false,onlyDemo:false,compare:new Set(),day:1,weekStart:0,category:'all',clinicType:'all',metro:'all',page:1,sort:'default'};
const doctorUI={page:1,clinic:'all',sort:'popular',date:'any',urgency:'any',metro:'all',near:false,home:false,schedules:{},visitModes:{}};
const serviceUI={open:'therapy',page:1,sort:'popular'};
const detailUI={tab:'overview',photo:0,month:0,weekStart:0,selectedDay:1,serviceByClinic:{}};

const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const v18PhotoMap={"assets/vetora17/doctor-female-senior.webp":"assets/vetora18/v18-doctor-female-senior.webp","assets/vetora17/doctor-female-young.webp":"assets/vetora18/v18-doctor-female-young.webp","assets/vetora17/doctor-male.webp":"assets/vetora18/v18-doctor-male.webp","assets/vetora17/doctor-team-01.webp":"assets/vetora18/v18-doctor-team-01.webp","assets/vetora17/doctor-team-02.webp":"assets/vetora18/v18-doctor-team-02.webp","assets/vetora17/doctor-team-03.webp":"assets/vetora18/v18-doctor-team-03.webp","assets/vetora17/doctor-team-04.webp":"assets/vetora18/v18-doctor-team-04.webp","assets/vetora17/doctor-team-05.webp":"assets/vetora18/v18-doctor-team-05.webp","assets/vetora17/doctor-team-06.webp":"assets/vetora18/v18-doctor-team-06.webp","assets/vetora17/doctor-team-07.webp":"assets/vetora18/v18-doctor-team-07.webp","assets/vetora17/doctor-team-08.webp":"assets/vetora18/v18-doctor-team-08.webp"};
const asset=path=>window.VETORA_EMBEDDED_ASSETS?.[v18PhotoMap[path]||path]||window.VETORA_EMBEDDED_ASSETS?.[path]||path;
const normalize=s=>String(s||'').toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/\s+/g,' ').trim();
const money=n=>Number.isFinite(n)?new Intl.NumberFormat('ru-RU').format(n)+' ₽':'Цена уточняется';
const dateInMoscow = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(new Date());
const maxDay = experience?.demo ? 6 : experience?.previewDoctors ? 13 : 360;
const connected = experience?.mode==='connected';
const profilesWithSchedule = experience?.demo || experience?.previewDoctors || Boolean(experience?.doctors.length);
const formatServicePrice = service => !service || !Number.isFinite(service.price) ? 'Цена уточняется'
  : experience && service.currency ? new Intl.NumberFormat('ru-RU',{style:'currency',currency:service.currency}).format(service.price)
  : money(service.price);
const icons={
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  external:'<path d="M14 4h6v6M20 4l-9 9"/><path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  home:'<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9Z"/><path d="M9 21v-8h6v8"/>',
  clinic:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 7v6m-3-3h6M8 21v-4h8v4"/>',
  doctors:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 7h4m-2-2v4"/>',
  services:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h4"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M8 15h3m3 0h2m-8 3h6"/>',
  paw:'<path d="M12 12c-1.9 0-2.7 1.2-4.3 2.3-1.3.9-2.2 1.8-2.2 3.1 0 1.5 1.1 2.4 2.4 2.4 1.4 0 2.4-.8 4.1-.8s2.7.8 4.1.8c1.3 0 2.4-.9 2.4-2.4 0-1.3-.9-2.2-2.2-3.1C14.7 13.2 13.9 12 12 12Z"/><ellipse cx="5.5" cy="9" rx="1.4" ry="2"/><ellipse cx="10" cy="6.5" rx="1.4" ry="2"/><ellipse cx="15" cy="6.5" rx="1.4" ry="2"/><ellipse cx="19.5" cy="9" rx="1.4" ry="2"/>',
  'medical-cross':'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 7v10M7 12h10"/>',
  therapy:'<path d="M5 3v5a6 6 0 0 0 12 0V3M3 3h4m8 0h4"/><path d="M11 14v2a4 4 0 0 0 8 0v-2"/><circle cx="19" cy="12" r="2"/>',
  surgery:'<path d="m3 21 7-7m-3-3 6 6"/><path d="m10 12 8-9 3 3-9 8-2-2Z"/><path d="m18 3 3 3"/>',
  diagnostic:'<rect x="3" y="3" width="18" height="14" rx="2"/><path d="M6 10h2l2-3 3 6 2-3h3M9 21h6m-3-4v4"/>',
  dental:'<path d="M7 3c-2.8 0-4 2.1-4 4.5 0 2.8 1.5 5.4 2.3 8.1l1.1 4c.4 1.4 1.8 1.6 2.3.1l1.1-4.1c.3-1.1 2.1-1.1 2.4 0l1.1 4.1c.5 1.5 1.9 1.3 2.3-.1l1.1-4c.8-2.7 2.3-5.3 2.3-8.1C21 5.1 19.8 3 17 3c-2.3 0-3.2 1.2-5 1.2S9.3 3 7 3Z"/>',
  dermatology:'<path d="M3 7c3-3 6-3 9 0s6 3 9 0M3 12c3-3 6-3 9 0s6 3 9 0M3 17c3-3 6-3 9 0s6 3 9 0"/><circle cx="7" cy="4" r="1"/><circle cx="17" cy="20" r="1"/>',
  cardiology:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/><path d="M4.4 12h4l2-3 3 7 2-4h4"/>',
  vaccination:'<path d="m3 21 6-6m-2-3 5 5m-2-8 5 5m-3-3 7-7m-3-1 6 6M18 2l4 4"/>',
  ophthalmology:'<path d="M2 12s3.7-6 10-6 10 6 10 6-3.7 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  neurology:'<path d="M12 5a4 4 0 0 0-7.6 1.7A4.8 4.8 0 0 0 4.5 15 4 4 0 0 0 12 18.4V5ZM12 5a4 4 0 0 1 7.6 1.7 4.8 4.8 0 0 1-.1 8.3A4 4 0 0 1 12 18.4"/><path d="M9 8c-2 0-3 1-3 3m3 3c-1-1-2.5-1-4-.5M15 8c2 0 3 1 3 3m-3 3c1-1 2.5-1 4-.5M12 5v15"/>',
  oncology:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><circle cx="5" cy="4.5" r="1.5"/><circle cx="19" cy="5.5" r="1.5"/><path d="M5 17l-2 2m14 2 2-2"/>',
  orthopedics:'<path d="M7 5a3 3 0 0 0-5 2 3 3 0 0 0 4 3l8 8a3 3 0 0 0 3 4 3 3 0 0 0 2-5 3 3 0 0 0-3-4L8 5a3 3 0 0 0-1 0Z"/><path d="m8 8 8 8"/>',
  all:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'
};
const categoryIcons=Object.freeze({therapy:'therapy',surgery:'surgery',diagnostic:'diagnostic',dental:'dental',dermatology:'dermatology',cardiology:'cardiology',vaccination:'vaccination',ophthalmology:'ophthalmology',neurology:'neurology',oncology:'oncology',orthopedics:'orthopedics',all:'all'});
const navIcons=Object.freeze({home:'home',clinics:'clinic',doctors:'doctors',services:'services'});
const svg=(id,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[id]||icons.arrow}</svg>`;
const image=(i,cls='')=>`<img class="${cls}" src="${asset(`assets/original-${i}.${i===3?'webp':i>=14&&i!==17?'jpg':'png'}`)}" alt="" aria-hidden="true">`;

const vetoraIcon=(id,cls='')=>`<img class="${cls}" src="${asset('assets/vetora-library/'+id+'.png')}" alt="" aria-hidden="true" loading="lazy" decoding="async">`;
const medicalAssetMap=Object.freeze({
  therapy:'therapy',surgery:'surgery',diagnostic:'ultrasound',dental:'dentistry',
  dermatology:'dermatology',cardiology:'cardiology',vaccination:'vaccination',
  ophthalmology:'ophthalmology',neurology:'neurology',oncology:'oncology',
  orthopedics:'traumatology',all:'general_care'
});
const medicalIcon=(id,cls='')=>vetoraIcon(medicalAssetMap[id]||'general_care',cls);
const mobileNavIcon=Object.freeze({home:'home',clinics:'clinic',doctors:'veterinarian',services:'medical_conclusion'});
const sectionIconMap=Object.freeze({
  'Популярные специалисты':'specialist','Популярные услуги':'medical_conclusion',
  'Услуги и цены':'invoice','Специалисты клиники':'veterinarian',
  'Направления':'general_care','Ветаптеки':'clinic'
});
function serviceIconId(s){
  const t=normalize((s.id||'')+' '+(s.title||''));
  if(/узи|ультразвук|ultrasound|abdomen/.test(t))return 'ultrasound';
  if(/рентген|radiol|x-ray/.test(t))return 'radiology';
  if(/вакцин|привив|vaccin/.test(t))return 'vaccination';
  if(/чипир|микрочип|microchip/.test(t))return 'pet_passport';
  if(/стомат|зуб|dental/.test(t))return 'dentistry';
  if(/лаборатор|анализ|кров/.test(t))return 'lab_tests';
  if(/стерилиз|кастрац|операц|хирург/.test(t))return 'surgery';
  if(/осмотр|прием|checkup/.test(t))return 'general_care';
  const k={therapy:'therapy',surgery:'surgery',diagnostic:'diagnostics',
    dental:'dentistry',dermatology:'dermatology',cardiology:'cardiology',
    vaccination:'vaccination',ophthalmology:'ophthalmology',neurology:'neurology',
    oncology:'oncology',orthopedics:'traumatology'};
  return k[s.category]||'general_care';
}
const categoryList=[['therapy','Терапия'],['surgery','Хирургия'],['diagnostic','УЗИ и диагностика'],['dental','Стоматология'],['dermatology','Дерматология'],['cardiology','Кардиология'],['vaccination','Вакцинация'],['ophthalmology','Офтальмология'],['neurology','Неврология'],['oncology','Онкология'],['orthopedics','Травматология'],['all','Все направления']];
categoryList.push(...[
 ['radiology','Рентген'],['dietetics','Диетология'],['traumatology','Травматология'],
 ['pulmonology','Пульмонология'],['reproduction','Репродукция'],['endosurgery','Эндохирургия'],
 ['endocrinology','Эндокринология'],['intensive','Реанимация и интенсивная терапия'],
 ['anesthesia','Анестезиология'],['inpatient','Стационар']
]);
if(connected)categoryList.push(['uncategorized','Другие услуги']);
const catName=id=>categoryList.find(x=>x[0]===id)?.[1]||'Все направления';
const demoIcon={radiology:'radiology',dietetics:'dietetics',traumatology:'traumatology',pulmonology:'pulmonology',reproduction:'reproduction',endosurgery:'surgery',endocrinology:'endocrinology',intensive:'inpatient',anesthesia:'general_care',inpatient:'inpatient',orthopedics:'orthopedics'};
const categoryImage=id=>vetoraIcon(demoIcon[id]||medicalAssetMap[id]||'general_care','category-image');
const v25ClinicRating=c=>4.85+((Math.max(0,clinics.findIndex(x=>x.id===c.id))*3)%15)/100;
const v25RatingText=c=>v25ClinicRating(c).toFixed(2).replace('.',',');
const v25RatingReviews=c=>(Math.max(35,Number(c.reviews)||0)+(Math.max(0,clinics.indexOf(c))*11));
const displayRating=c=>connected?'':`<span class="v-demo-rating v25-demo-rating" title="Рейтинг клиники">★ ${v25RatingText(c)} · ${v25RatingReviews(c)} отзывов</span>`;
const clinicIsOpen=c=>{if(/круглосуточно/i.test(c.hours))return true;const t=[...String(c.hours).matchAll(/(\d{2}):(\d{2})/g)];if(t.length<2)return false;const moscow=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());const [h,m]=moscow.split(':').map(Number);const now=h*60+m;return now>=Number(t[0][1])*60+Number(t[0][2])&&now<Number(t[1][1])*60+Number(t[1][2]);};
const formDay=n=>{const date=experience?new Date(dateInMoscow()+'T12:00:00'):new Date();date.setHours(12,0,0,0);date.setDate(date.getDate()+n);return date;};
const isoDay=n=>{const d=formDay(n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const weekdays=['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
function availableVisitSlots(clinic, serviceId, date, physicianId=''){
 return experience.slots(clinic,serviceId,date,physicianId).filter(slot=>
  !appointments.some(visit=>visit.status!=='cancelled'&&visit.slotId===slot.id));
}
function demoSlots(c,day=0,serviceId='',doctorId=''){
 if (experience) {
  const service = serviceId || detailUI.serviceByClinic[c.id] || state.service;
  const selected = c.services.find(item => item.id === service) || c.services[0];
  return [...new Set(availableVisitSlots(c,selected?.id,isoDay(day),doctorId).map(slot=>slot.localTime))].sort();
 }
const index=clinics.indexOf(c),now=new Date();return [0,1,2,3,4,5,6].map(i=>{const start=10+((index+i+day)%10);const mm=i%2?'30':'00';return String(start).padStart(2,'0')+':'+mm;}).sort().filter(t=>day>0||Number(t.slice(0,2))*60+Number(t.slice(3))>now.getHours()*60+now.getMinutes()+30);}
function bookingNote(){return '';}

const areas=experience?[['all','Все города'],...experience.cities.map(city=>[city,city]),
 ...experience.regions.map(region=>[region,region]),...experience.districts.map(okrug=>['okrug:'+okrug,'Москва · '+okrug])]:
 [['all','Москва, все районы'],['center','Центр Москвы'],['nw','Северо-запад Москвы'],['west','Запад Москвы'],['se','Юго-восток Москвы'],['south','Юг Москвы'],['mo','Московская область']];
const matchesTerritory=(clinic,area)=>area==='all'||(experience
 ? clinic.city===area||clinic.region===area||(clinic.city==='Москва'&&'okrug:'+clinic.district===area)
 : clinic.area===area);
const state={page:'home',q:'',category:'all',area:'all',network:'all',sort:'default',service:'',clinic:'',region:'all',homeLimit:6,mapClinic:'',demoSession:false};
let pendingBooking=null;
let bookingPanelPetId='',bookingPanelSelectedId='';
let favorites=new Set();try{favorites=new Set(JSON.parse(sessionStorage.getItem('vetora-v2-favorites')||'[]').filter(id=>clinics.some(c=>c.id===id)));}catch{}
let appointments=[];
try {const saved=JSON.parse(sessionStorage.getItem('vetora-appointments-v1')||'[]');if(Array.isArray(saved))appointments=saved.filter(a=>a&&typeof a==='object'&&typeof a.id==='string');}catch{}
function persistAppointments(){try{sessionStorage.setItem('vetora-appointments-v1',JSON.stringify(appointments));return true;}catch{return false;}}
let trigger=null, toastTimer, focusAfterRoute=null;
const navItems=[['home','Главная'],['clinics','Клиники'],['doctors','Врачи'],['services','Услуги']];
const brand=()=>`<a class="brand" href="#home" aria-label="Vetora — главная">${image(0)}<span>Vetora</span></a>`;

// Vetora v14 — unified local search: clinics, doctors, services and specializations.
// Only data already present in the prototype is indexed; no server requests.
const searchTerms={
 therapy:'терапевт терапия терапевтический прием осмотр врач',
 surgery:'хирургия хирург операция операции', diagnostic:'узи узи диагностика ультразвук ультразвуковой обследование',
 dental:'стоматология стоматолог зубы зубной',dermatology:'дерматология дерматолог кожа шерсть зуд аллергия',
 cardiology:'кардиология кардиолог сердце эхо экг',vaccination:'вакцинация вакцина прививка прививки',
 ophthalmology:'офтальмология офтальмолог глаз зрение',neurology:'неврология невролог мозг нервы',
 oncology:'онкология онколог опухоль',orthopedics:'травматология ортопедия ортопед кости суставы'
};
const searchKinds=[['specialty','Специальности'],['clinic','Клиники'],['doctor','Врачи'],['service','Услуги']];
const searchLabel={specialty:'Направление',clinic:'Клиника',doctor:'Врач',service:'Услуга'};
function searchCatalog(area='all'){
 const available=publicClinics().filter(c=>matchesTerritory(c,area)),result=[];
 const allDoctors=experience?doctors.filter(d=>available.some(c=>c.id===d.clinicId)):state.region==='mo'?[]:doctors;
 for(const [id,title] of categoryList.filter(x=>x[0]!=='all'))result.push({kind:'specialty',id,title,sub:allDoctors.filter(d=>d.categories.includes(id)).length+' специалистов',raw:normalize(title+' '+searchTerms[id]),icon:medicalAssetMap[id]||'general_care'});
 for(const c of available)result.push({kind:'clinic',id:c.id,title:c.name,sub:c.address,raw:normalize([c.name,c.network,c.address,c.location,c.city,c.region,...(c.directions||[]),...c.services.map(s=>s.title+' '+(searchTerms[s.category]||''))].join(' ')),image:c.image});
 for(const d of allDoctors){
  const branch=profilesWithSchedule?clinics.find(c=>c.id===d.clinicId)?.name:'';
  result.push({kind:'doctor',id:d.id,title:d.name,sub:[d.title,branch,d.fictional?'Вымышленный профиль':''].filter(Boolean).join(' · '),raw:normalize([d.name,d.title,d.description,branch,...d.categories.map(k=>catName(k)+' '+(searchTerms[k]||''))].join(' ')),image:d.image});
 }
 const servicesById=new Map();
 for(const c of available)for(const s of c.services){
  if(!servicesById.has(s.id))servicesById.set(s.id,{kind:'service',id:s.id,title:s.title,sub:catName(s.category),category:s.category,price:s.price,providers:new Set(),raw:normalize(s.title+' '+s.detail+' '+catName(s.category)+' '+(searchTerms[s.category]||'')),icon:serviceIconId(s)});
  const item=servicesById.get(s.id);item.providers.add(c.id);item.price=Math.min(item.price,s.price);
 }
 for(const x of servicesById.values()){x.sub=x.providers.size+' клин. · от '+money(x.price);result.push(x);}
 return result;
}
function searchRank(item,query){
 const q=normalize(query);if(!q)return item.kind==='specialty'?50:item.kind==='clinic'?30:10;
 const title=normalize(item.title),tokens=q.split(' ').filter(Boolean);
 if(tokens.some(t=>!item.raw.includes(t)))return 0;
 if(title===q)return 130;
 if(title.startsWith(q))return 115;
 if(title.split(/[^а-яa-z0-9]+/i).some(w=>w.startsWith(q)))return 100;
 if(title.includes(q))return 90;
 return 40;
}
function findSearch(query='',area='all'){
 return searchCatalog(area).map(item=>({...item,rank:searchRank(item,query)})).filter(x=>x.rank>0).sort((a,b)=>b.rank-a.rank||a.title.localeCompare(b.title,'ru'));
}
function searchGroups(query,area){const found=findSearch(query,area),groups={};for(const [k] of searchKinds)groups[k]=found.filter(x=>x.kind===k);return groups;}
const searchIcon=item=>item.kind==='clinic'?vetoraIcon('clinic','search-item-icon'):item.kind==='doctor'?`<img class="search-item-photo" src="${esc(asset(item.image))}" alt="">`:vetoraIcon(item.icon||'general_care','search-item-icon');
function markQuery(text,query){
 const str=String(text||'');const q=normalize(query);if(!q)return esc(str);
 const i=normalize(str).indexOf(q);if(i<0)return esc(str);
 return esc(str.slice(0,i))+'<mark>'+esc(str.slice(i,i+q.length))+'</mark>'+esc(str.slice(i+q.length));
}
let activeSearchOption=-1;
let searchOpen=false,areaOpen=false;
function smartSearchForm(){return `<form class="search smart-search" id="hero-search" role="search" autocomplete="off">
 <div class="smart-search-field"><label class="field-shell" for="hero-query">${svg('search')}<input type="search" name="q" id="hero-query" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="hero-suggestions" aria-label="Клиника, услуга или врач" placeholder="Клиника, услуга или врач" autocomplete="off" value="${esc(state.q)}"><button class="search-clear" type="button" data-action="search-clear" aria-label="Очистить поиск" ${state.q?'':'hidden'}>${svg('close')}</button></label>
 <div class="search-suggestions" id="hero-suggestions" role="listbox" aria-label="Поисковые подсказки" hidden></div></div>
 <div class="smart-area-field"><input type="hidden" id="hero-area" name="area" value="${esc(state.area)}"><button type="button" id="hero-area-button" class="smart-area-trigger" aria-expanded="false" aria-haspopup="listbox" aria-controls="hero-area-list" aria-label="Выбрать район или территорию"><span class="smart-area-title">${esc(areas.find(a=>a[0]===state.area)?.[1]||areas[0][1])}</span>${svg('down')}</button>
 <div class="search-area-list" id="hero-area-list" role="listbox" aria-label="Территории поиска" hidden>${areas.map(([id,name])=>`<button type="button" role="option" data-area-select="${esc(id)}" aria-selected="${state.area===id}"><span>${esc(name)}</span>${state.area===id?svg('check'):''}</button>`).join('')}</div></div>
 <button class="btn primary" type="submit">Найти</button></form>`;}
function closeSearchPanels(){searchOpen=false;areaOpen=false;activeSearchOption=-1;const suggest=$('#hero-suggestions'),list=$('#hero-area-list'),input=$('#hero-query'),area=$('#hero-area-button');if(suggest)suggest.hidden=true;if(list)list.hidden=true;if(input){input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');}if(area)area.setAttribute('aria-expanded','false');}
function showSearchSuggestions(){
 const box=$('#hero-suggestions'),input=$('#hero-query');if(!box||!input)return;
 const query=input.value.trim(),area=$('#hero-area')?.value||'all',groups=searchGroups(query,area);
 const parts=[];let count=0;
 for(const [kind,title] of searchKinds){const items=groups[kind];if(!items.length)continue;
  const subset=items.slice(0,kind==='clinic'?4:kind==='specialty'?3:kind==='doctor'?4:4);
  parts.push(`<div class="suggest-heading" role="presentation"><span>${title}</span><span>${items.length}</span></div>`);
  for(const item of subset){parts.push(`<button id="suggest-${count}" type="button" class="suggest-option" role="option" aria-selected="false" data-suggest-kind="${kind}" data-suggest-id="${esc(item.id)}" data-suggest-category="${esc(item.category||'')}">${searchIcon(item)}<span class="suggest-main"><strong>${markQuery(item.title,query)}</strong><small>${esc(item.sub)}</small></span>${svg('arrow')}</button>`);count++;}
 }
 if(!count)parts.push(`<div class="search-no-hits">Совпадений не найдено. Проверьте запрос или выберите другую территорию.</div>`);
 else parts.push(`<button type="button" class="suggest-all" data-suggest-kind="all">${svg('search')}<span>Показать все результаты${query?' по запросу «'+esc(query)+'»':''}</span>${svg('arrow')}</button>`);
 box.innerHTML=parts.join('');box.hidden=false;searchOpen=true;activeSearchOption=-1;input.setAttribute('aria-expanded','true');input.removeAttribute('aria-activedescendant');
 const clear=$('.search-clear');if(clear)clear.hidden=!input.value;
}
function searchOptionList(){return $$('#hero-suggestions [data-suggest-kind]');}
function activateSearchOption(index){const input=$('#hero-query'),list=searchOptionList();if(!input||!list.length)return;activeSearchOption=(index+list.length)%list.length;for(const [i,el] of list.entries()){const active=i===activeSearchOption;el.setAttribute('aria-selected',String(active));el.classList.toggle('is-active',active);}input.setAttribute('aria-activedescendant',list[activeSearchOption].id||'');list[activeSearchOption].scrollIntoView({block:'nearest'});}
function selectSuggestion(el){
 if(!el)return;const kind=el.dataset.suggestKind,id=el.dataset.suggestId,cat=el.dataset.suggestCategory,query=$('#hero-query')?.value.trim()||'';
 closeSearchPanels();
 if(kind==='all')route('search',{q:query,area:$('#hero-area')?.value||'all',category:'all',network:'all',service:''});
 else if(kind==='clinic')route('clinic',{clinic:id,q:'',service:'',category:'all'});
 else if(kind==='doctor'&&profilesWithSchedule)doctorDialog(id,$('#hero-query'));
 else if(kind==='doctor'){route('doctors',{q:doctors.find(d=>d.id===id)?.name||query,area:'all',category:'all',service:''});}
 else if(kind==='service')route('clinics',{q:'',service:id,category:cat||'all',network:'all',area:$('#hero-area')?.value||'all'});
 else if(kind==='specialty')route('doctors',{q:'',category:id,service:'',area:'all'});
}
function toggleAreaList(force){const panel=$('#hero-area-list'),btn=$('#hero-area-button');if(!panel)return;const next=typeof force==='boolean'?force:panel.hidden;if(next){const suggest=$('#hero-suggestions');if(suggest){suggest.hidden=true;searchOpen=false;$('#hero-query')?.setAttribute('aria-expanded','false');}panel.hidden=false;btn?.setAttribute('aria-expanded','true');areaOpen=true;}else{panel.hidden=true;btn?.setAttribute('aria-expanded','false');areaOpen=false;}}
function setSearchArea(area){const hidden=$('#hero-area'),button=$('#hero-area-button');if(!hidden||!button)return;hidden.value=area;button.querySelector('.smart-area-title').textContent=areas.find(a=>a[0]===area)?.[1]||areas[0][1];toggleAreaList(false);if(searchOpen)showSearchSuggestions();}
function searchClinicCard(c,query){
 const needle=normalize(query),matched=needle&&!normalize(c.name+' '+c.address).includes(needle)
  ?c.services.find(s=>searchRank({title:s.title,raw:normalize(s.title+' '+catName(s.category)+' '+(searchTerms[s.category]||''))},needle)>0):null;
 const card=clinicCard(c);
 return matched?card.replace(/<div class="clinic-price">[\s\S]*?<\/div>/,`<div class="clinic-price">${esc(matched.title)} <strong>${money(matched.price)}</strong></div>`):card;
}
function searchResultService(item){return `<button class="service" data-action="service" data-service="${esc(item.id)}" data-category="${esc(item.category)}"><span class="service-main">${vetoraIcon(item.icon,'service-icon')}<span class="service-copy"><strong>${esc(item.title)}</strong><small>${esc(item.sub)}</small></span></span><span class="price-pill">от ${formatServicePrice(item)}</span></button>`;}
function searchResultsPage(){const q=state.q.trim(),groups=searchGroups(q,state.area),total=Object.values(groups).reduce((n,a)=>n+a.length,0);
 const intro=q?`Результаты по запросу «${esc(q)}»`:'Найдите врача, клинику или услугу';
 const sections=[];
 for(const [kind,title] of [['clinic','Клиники'],['doctor','Врачи'],['service','Услуги'],['specialty','Направления помощи']]){
  const items=groups[kind];if(!items.length)continue;
  const content=kind==='clinic'?`<div class="clinic-grid">${items.slice(0,6).map(it=>searchClinicCard(clinics.find(c=>c.id===it.id),q)).join('')}</div>`:
  kind==='doctor'?`<div class="doctor-grid">${items.slice(0,6).map(it=>doctorCard(doctors.find(d=>d.id===it.id))).join('')}</div>`:
  kind==='service'?`<div class="service-grid">${items.slice(0,9).map(searchResultService).join('')}</div>`:
  `<div class="search-specialty-grid">${items.slice(0,10).map(it=>`<button class="search-specialty" data-action="specialists" data-category="${esc(it.id)}">${vetoraIcon(it.icon,'category-image')}<span>${esc(it.title)}</span>${svg('arrow')}</button>`).join('')}</div>`;
  const extra=items.length>(kind==='service'?9:kind==='specialty'?10:6)?`<button class="btn search-show-all" data-action="search-category" data-kind="${kind}">Показать все (${items.length}) ${svg('arrow')}</button>`:'';
  sections.push(`<section class="section search-result-group"><div class="section-head"><h2>${title} <span class="search-count">${items.length}</span></h2></div>${content}${extra}</section>`);
 }
 return `${breadcrumb('Поиск')}<div class="page-title search-page-header"><div><h1>${intro}</h1><p>Ищите по названию, специализации, адресу или услуге. Подсказки обновляются по мере ввода.</p></div></div><section class="search-page-toolbar">${smartSearchForm()}${state.area!=='all'?'<p class="search-area-note">Территория ограничивает результаты по клиникам и услугам. Профили врачей ищутся по специальности и ФИО.</p>':''}</section><div class="search-total" role="status" aria-live="polite">${q?(total?'Найдено совпадений: '+total:'По запросу ничего не найдено'):'Выберите подходящий раздел или начните вводить запрос'}</div>${sections.length?sections.join(''):empty('Ничего не найдено','Попробуйте другое название, более короткий запрос или выберите все районы.',false)}`;
}

function route(page,changes={}){const next={...state,...changes,page};const p=new URLSearchParams();for(const k of ['q','category','area','network','sort','service','clinic','region'])if(next[k]&&next[k]!==({category:'all',area:'all',network:'all',sort:'default',region:'all'}[k]||''))p.set(k,next[k]);const hash=page+(p.size?'?'+p:'');if(location.hash.slice(1)===hash){readRoute();}else location.hash=hash;}
function readRoute(){const previousClinic=state.clinic;const [page,params='']=location.hash.slice(1).split('?');const p=new URLSearchParams(params);state.page=['home','search','clinics','doctors','services','clinic','favorites','map','about','pets','pet','notifications'].includes(page)?page:'home';if(!state.demoSession&&['pets','pet','notifications'].includes(state.page))state.page='home';for(const k of ['q','category','area','network','sort','service','clinic','region'])state[k]=p.get(k)||({category:'all',area:'all',network:'all',sort:'default',region:'all'}[k]||'');if(state.clinic!==previousClinic)detailUI.photo=0;if(!regionOptions.some(([id])=>id===state.region))state.region='all';if(!['all',...new Set(clinics.map(c=>c.network))].includes(state.network))state.network='all';if(!['default','low','name'].includes(state.sort))state.sort='default';if(!categoryList.some(c=>c[0]===state.category))state.category='all';if(!areas.some(a=>a[0]===state.area))state.area='all';render();window.scrollTo(0,0);const focusTarget=focusAfterRoute&&$('#'+focusAfterRoute);(focusTarget||$('#main')).focus({preventScroll:true});focusAfterRoute=null;}
function renderHeader(){const active=state.page==='clinic'?'clinics':state.page;$('#header').innerHTML=`${brand()}<nav class="nav" aria-label="Основная навигация">${navItems.map(([id,label])=>`<a href="#${id}${state.region!=='all'?'?region='+encodeURIComponent(state.region):''}" ${active===id?'aria-current="page"':''}>${label}</a>`).join('')}</nav><div class="header-actions"><button class="location-button" data-action="region" aria-label="Выбрать регион: ${regionName()}">${svg('pin')}<span>${regionName()}</span>${svg('down')}</button><button class="btn white" data-action="${connected?'guest-status':state.demoSession?'account':'login'}">${vetoraIcon('profile','account-icon')}${connected?'Статус заявки':state.demoSession?'Кабинет':'Войти'}</button></div>`;document.querySelector('.mobile-nav')?.remove();document.body.insertAdjacentHTML('beforeend',`<nav class="mobile-nav" aria-label="Навигация на мобильном">${navItems.map(([id,label])=>`<a href="#${id}${state.region!=='all'?'?region='+encodeURIComponent(state.region):''}" ${active===id?'aria-current="page"':''}>${vetoraIcon(mobileNavIcon[id],'nav-image')}${label}</a>`).join('')}</nav>`);}
const regionOptions=experience?areas:[['all','Москва и область'],['moscow','Москва'],['mo','Московская область']];
const regionName=()=>regionOptions.find(([id])=>id===state.region)?.[1]||regionOptions[0][1];
const opts=(items,value)=>items.map(([v,t])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(t)}</option>`).join('');
function renderFooter(){$('#footer').innerHTML=`<div class="footer-grid"><div>${brand()}<p>Ветеринарная помощь рядом.<br>Выбирайте с заботой о питомце.</p></div><div><strong>Найти помощь</strong><a href="#clinics">Клиники</a><a href="#doctors">Специалисты</a><a href="#services">Услуги и цены</a></div><div><strong>Для владельца</strong><a href="#favorites">Избранные клиники</a><a href="#about">Как записаться</a><a href="#about?section=sources">О сервисе и данных</a></div><div><strong>Без лишних шагов</strong><p>Сравните клиники и услуги без регистрации. Свободное время и подтверждение записи доступны в Vetora.</p>${connected?`<button class="text-link" type="button" data-action="guest-status">Проверить заявку ${svg('arrow')}</button>`:`<a href="#login" data-action="register">Создать аккаунт ${svg('arrow')}</a>`}</div></div><div class="footer-bottom"><span>© 2026 Vetora</span><span>Цены и свободное время проверяются при записи</span></div>`;}
function sectionHead(title,link,label,description=''){const id=sectionIconMap[title];return `<div class="section-head"><div class="section-heading">${id?vetoraIcon(id,'section-icon'):''}<div><h2>${title}</h2>${description?`<p>${description}</p>`:''}</div></div>${link?`<a class="text-link" href="${link}">${label}${svg('arrow')}</a>`:''}</div>`;}
function clinicPrice(c){return c.services.find(s=>s.id===state.service)||c.services.find(s=>state.category!=='all'&&s.category===state.category)||c.services.find(s=>s.id==='therapy')||c.services[0];}
function phoneHref(phone){
 const first=String(phone||'').split(/[;\n]|,\s*(?=\+?\d)/,1)[0];
 const extension=/(?:доб(?:авочный)?|ext(?:ension)?)\.?\s*:?\s*(\d+)\s*$/i.exec(first);
 const number=(extension?first.slice(0,extension.index):first).replace(/[^+\d]/g,'');
 return /^\+?\d{6,15}$/.test(number)?'tel:'+number+(extension?';ext='+extension[1]:''):'';
}
function clinicPhoneLink(phone){
 const href=phoneHref(phone);
 return href?`<a href="${esc(href)}">${esc(phone)}</a>`:esc(phone);
}
function clinicContactAction(c){
 if(c.bookingUrl)return `<a class="btn primary" href="${esc(c.bookingUrl)}" target="_blank" rel="noopener noreferrer">Запись на сайте клиники ${svg('external')}</a>`;
 const phone=phoneHref(c.phone);
 if(phone)return `<a class="btn primary" href="${esc(phone)}">Позвонить в клинику</a>`;
 if(c.sourceUrl)return `<a class="btn" href="${esc(c.sourceUrl)}" target="_blank" rel="noopener noreferrer">Контакты в источнике ${svg('external')}</a>`;
 return '<p>Запись пока недоступна</p>';
}
function illustrationLabel(c){return c.illustrated?'<span class="vetora-image-credit">Иллюстрация</span>':'';}
const experienceYears = new Intl.PluralRules('ru');
function yearsOfExperience(value){
 const years=Number(value)||1;
 const ending={one:'год',few:'года',many:'лет',other:'лет'};
 return years+' '+ending[experienceYears.select(years)];
}
function fictionalDoctorLabel(d){return d.fictional?'<span class="vetora-fictional-doctor">Вымышленный профиль</span>':'';}
function clinicCard(c){const p=clinicPrice(c)||{};return `<article class="clinic-card"><img class="clinic-photo" src="${esc(asset(c.image))}" alt="${esc(c.imgCredit.replace('Фото: ',''))}" loading="lazy"><div class="clinic-body">${illustrationLabel(c)}<div class="clinic-network">${vetoraIcon('clinic','clinic-meta-icon')}${esc(c.network)} · ${esc(c.city)}</div><h3><a href="${clinicHref(c)}">${esc(c.name)}</a></h3><div class="clinic-meta">${svg('pin')}<span>${esc(c.address.replace('Москва, ',''))}</span></div><div class="clinic-meta">${svg('clock')}<span>${esc(c.hours)}</span></div>${!c.listingOnly&&p.title?`<div class="clinic-price">${state.service||state.category!=='all'?esc(p.title):'Первичный приём'} <strong>${money(p.price)}</strong></div>`:''}<div class="clinic-actions"><a class="btn" href="${clinicHref(c)}">Подробнее ${svg('arrow')}</a><button class="favorite" data-action="favorite" data-id="${c.id}" aria-label="${favorites.has(c.id)?'Убрать из избранного':'Добавить в избранное'}: ${esc(c.name)}" aria-pressed="${favorites.has(c.id)}">${svg('heart')}</button></div></div></article>`;}
function homeClinicCard(c){const site=c.url?`<div class="home-clinic-link">${svg('link')}<a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(new URL(c.url).hostname.replace(/^www\./,''))}</a></div>`:'';return `<article class="home-clinic-card"><div class="home-clinic-photo-wrap"><a href="${clinicHref(c)}" aria-label="Открыть клинику ${esc(c.name)}"><img src="${esc(asset(c.image))}" alt="${esc(c.imgCredit?.replace('Фото: ','')||c.name)}" loading="lazy"></a>${illustrationLabel(c)}<button class="favorite home-clinic-favorite" data-action="favorite" data-id="${c.id}" aria-label="${favorites.has(c.id)?'Убрать из избранного':'Добавить в избранное'}: ${esc(c.name)}" aria-pressed="${favorites.has(c.id)}">${svg('heart')}</button></div><div class="home-clinic-content"><h3><a href="${clinicHref(c)}">${esc(c.name)}</a></h3><div class="home-clinic-link">${svg('pin')}<span>${esc(c.address.replace(/^Москва,\s*/,''))}</span></div>${site}<div class="home-clinic-hours">${esc(c.hours)}</div></div></article>`;}
function clinicHref(c){const p=new URLSearchParams({clinic:c.id});for(const k of ['service','category','region','area'])if(state[k]&&state[k]!=='all')p.set(k,state[k]);return '#clinic?'+p;}
function publicClinics(){if(experience)return clinics.filter(c=>matchesTerritory(c,state.region));return clinics.filter(c=>state.region==='all'||(state.region==='mo'?c.area==='mo':c.area!=='mo'));}
function matchingClinics(){const q=normalize(state.q);return publicClinics().filter(c=>matchesTerritory(c,state.area)&&(state.network==='all'||c.network===state.network)&&(state.category==='all'||c.services.some(s=>s.category===state.category))&&(!state.service||c.services.some(s=>s.id===state.service))&&(!q||normalize([c.name,c.address,c.location,c.city,c.region,...(c.directions||[]),...c.services.map(s=>s.title),...doctors.filter(d=>d.clinicId===c.id&&!d.isDemo).map(d=>d.name)].join(' ')).includes(q))).sort((a,b)=>state.sort==='low'?(clinicPrice(a)?.price??Infinity)-(clinicPrice(b)?.price??Infinity):state.sort==='name'?a.name.localeCompare(b.name,'ru'):0);}
function specialtyCards(){return categoryList.slice(0,6).map(([id,name])=>`<button class="specialty" data-action="specialists" data-category="${id}"><h3>${id==='therapy'?'Терапевт':id==='surgery'?'Хирург':id==='diagnostic'?'Врач УЗИ':id==='dental'?'Стоматолог':id==='dermatology'?'Дерматолог':'Кардиолог'}</h3><small>Выбрать специалиста</small>${medicalIcon(id,'category-image')}${svg('arrow','mini-arrow')}</button>`).join('');}
function featuredServices(){
 if(experience){
  const services=new Map();
  for(const c of publicClinics())for(const service of c.services){
   const key=normalize(service.title);
   if(!services.has(key)||services.get(key).price>service.price)services.set(key,service);
  }
  return [...services.values()].slice(0,6).map(service=>searchResultService({...service,icon:serviceIconId(service),sub:catName(service.category)})).join('');
 }
const selections=[['sd-kuzminki','therapy'],['sd-kuzminki','diagnostic-abdomen'],['sd-kuzminki','microchip'],['sd-kuzminki','vaccine-cat'],['sd-kuzminki','checkup-standard'],['bk-mitino','dental-consult']];return selections.map(([id,sid])=>{const original=clinics.find(c=>c.id===id);const c=publicClinics().find(c=>c.id===id)||publicClinics().find(c=>c.network===original.network&&c.services.some(s=>s.id===sid));if(!c)return '';const s=c.services.find(s=>s.id===sid);return `<button class="service" data-action="service" data-service="${s.id}" data-category="${s.category}"><span class="service-main">${vetoraIcon(serviceIconId(s),'service-icon')}<span class="service-copy"><strong>${esc(s.id==='diagnostic-abdomen'?'УЗИ брюшной полости':s.id==='vaccine-cat'?'Поливалентная вакцинация':s.title)}</strong><small>${esc(c.network)} · ${catName(s.category)}</small></span></span><span class="price-pill">от ${formatServicePrice(s)}</span></button>`;}).join('');}
function mapMarkup(large=false){const c=clinics.find(c=>c.id===state.mapClinic);const text=c?(connected?c.address:experience?[c.city,c.location].filter(Boolean).join(', '):c.network+' '+c.address):experience?regionName():'ветеринарные клиники '+regionName();const url='https://yandex.ru/map-widget/v1/?text='+encodeURIComponent(text)+'&z='+(c?'15':'11');return `<div class="map-wrap"><iframe title="Карта: ${esc(c?c.name:'ветеринарные клиники Москвы и области')}" src="${esc(url)}" loading="lazy" referrerpolicy="no-referrer" allowfullscreen></iframe><div class="map-caption"><strong>${c?esc(c.name):'Клиники на карте'}</strong><small>Яндекс Карты · Для загрузки нужен интернет</small></div></div>`;}
function mapOptions(){return `<label><span class="sr-only">Клиника на карте</span><select id="map-select">${opts([['','Все клиники'],...publicClinics().map(c=>[c.id,c.name])],state.mapClinic)}</select></label>`;}
function pharmacyCards(){return [['Открытое шоссе, 5, корп. 6','Бульвар Рокоссовского'],['Нижняя Красносельская, 28','Красносельская'],['Егерская улица, 1','Сокольники']].map(([address,metro])=>`<a class="pharmacy" href="https://www.vetlek.ru/contacts/" target="_blank" rel="noopener noreferrer">${vetoraIcon('clinic','pharmacy-icon')}<span><strong>Ветлек · ${metro}</strong><small>${address}</small></span>${svg('external','external')}</a>`).join('');}
function home(){const list=matchingClinics();const homePet=demoPets.find(p=>p.id===state.homePet)||demoPets[0];return `<section class="hero" aria-labelledby="hero-title"><div class="hero-copy"><div class="eyebrow">Забота начинается с правильного выбора</div><h1 id="hero-title">${experience?'Поиск по клиникам, врачам и услугам':'Поиск по врачам и клиникам '+(state.region==='mo'?'в Подмосковье':'в Москве')}</h1><p>Найдите клинику, врача или нужную услугу.<br>Сравните предложения, выберите свободное время и запишитесь онлайн через Vetora.</p></div>${image(3,'hero-art')}${smartSearchForm()}</section>
${state.demoSession&&homePet?`<section class="section auth-home-preview"><div class="section-head"><h2>Карточка питомца</h2><div class="section-controls"><label><span class="sr-only">Выбрать питомца</span><select id="home-pet-select">${opts(demoPets.map(p=>[p.id,p.name]),homePet.id)}</select></label><a class="btn" href="#pets">В карточку питомца</a></div></div><div class="auth-panel"><div class="auth-home-head"><img src="${asset(homePet.image)}" alt="Фото ${esc(homePet.name)}"><div><h2>${esc(homePet.name)}</h2><small>${esc(homePet.type)}, ${esc(homePet.age)}, ${esc(homePet.weight)}</small></div></div><div class="auth-home-links"><a href="#notifications">Вакцинация ${svg('arrow')}</a><button data-action="account">Поиск записи ${svg('arrow')}</button><a href="#pet?clinic=${homePet.id}">Медкарта питомца ${svg('arrow')}</a><a href="#notifications">Напоминания о процедурах ${svg('arrow')}</a><a href="#pet?clinic=${homePet.id}">Полис ${svg('arrow')}</a><a href="#pet?clinic=${homePet.id}">Страхование животного ${svg('arrow')}</a></div></div></section>`:''}
${connected?`<div class="quick-grid" aria-label="Быстрые действия">
 <a class="quick" href="#clinics"><span class="quick-icon">${vetoraIcon('quick_booking')}</span><span><strong>Найти запись</strong><small>Выбрать услугу и клинику</small></span></a>
 <a class="quick" href="#favorites"><span class="quick-icon">${vetoraIcon('clinic')}</span><span><strong>Избранные клиники</strong></span></a>
 <button class="quick" type="button" data-action="guest-status"><span class="quick-icon">${vetoraIcon('profile')}</span><span><strong>Мои заявки</strong></span></button>
 </div>`:!state.demoSession?`<div class="quick-grid" aria-label="Быстрые действия"><a class="quick" href="#clinics"><span class="quick-icon">${vetoraIcon('quick_booking')}</span><span><strong>Найти запись</strong><small>Выбрать услугу и клинику</small></span></a><button class="quick" data-action="login"><span class="quick-icon">${vetoraIcon('clinic')}</span><span><strong>Мои клиники</strong><small>После входа в аккаунт</small></span></button><button class="quick" data-action="login"><span class="quick-icon">${vetoraIcon('pet_passport')}</span><span><strong>Карта питомца</strong><small>После входа в аккаунт</small></span></button><a class="quick" href="#favorites"><span class="quick-icon"><img src="${asset('assets/vetora-3d-heart.png')}" alt="" aria-hidden="true"></span><span><strong>Избранное</strong><small>Сохраняйте без входа</small></span></a></div>`:''}
<section class="section">${sectionHead('Популярные специалисты','#doctors','Все врачи')}<div class="specialty-grid">${specialtyCards()}</div></section>
<section class="section">${sectionHead('Популярные услуги','#services','Все услуги')}<div class="service-grid">${featuredServices()}</div><p class="source-note">${experience?'Цены справочные.':'Цены из официальных прайсов. Итоговая стоимость и состав услуги — в выбранной клинике.'}</p></section>
<section class="section"><div class="section-head clinic-section-head"><h2>Популярные клиники</h2><div class="section-controls"><label><span class="sr-only">Направление в подборке клиник</span><select id="home-category">${opts([['all','Выберите направление'],...categoryList.filter(c=>['therapy','surgery','diagnostic','dental','vaccination'].includes(c[0]))],state.category)}</select></label><a class="btn" href="#clinics">Все клиники ${svg('arrow')}</a></div></div><div class="clinic-grid" id="home-clinics">${list.length?list.slice(0,Math.max(9,state.homeLimit)).map(homeClinicCard).join(''):empty('Нет клиник по выбранным условиям','Попробуйте другое направление или измените регион.')}</div>${list.length>Math.max(9,state.homeLimit)?`<div class="center"><button class="btn" data-action="more">Показать еще</button></div>`:''}</section>
<section class="section"><div class="section-head"><div class="section-heading">${vetoraIcon('map','section-icon')}<h2>На карте</h2></div><div class="section-controls">${mapOptions()}<a class="btn" href="#map">Большая карта ${svg('external')}</a></div></div><div id="map-content">${mapMarkup()}</div></section>
<section class="section">${sectionHead('Направления','','')}<div class="directions">${categoryList.map(([id,name])=>`<button class="direction" data-action="direction" data-category="${id}">${medicalIcon(id,'category-image')}<span>${name}</span></button>`).join('')}</div></section>
${connected?'':`<section class="section">${sectionHead('Ветаптеки','https://www.vetlek.ru/contacts/','Адреса и часы работы')}<div class="pharmacy-grid">${pharmacyCards()}</div></section>`}`;}
function breadcrumb(text){return `<nav class="breadcrumb" aria-label="Навигационная цепочка"><a href="#home">Главная</a><span aria-hidden="true">/</span><span aria-current="page">${esc(text)}</span></nav>`;}
function empty(title,body,button=true){return `<div class="empty">${vetoraIcon('action_filter','empty-icon')}<h2>${esc(title)}</h2><p>${esc(body)}</p>${button?'<button class="btn" data-action="reset">Сбросить фильтры</button>':''}</div>`;}
function filters(kind='clinics'){return `<div class="filter-bar"><label class="sr-only" for="catalog-query">Поиск по ${kind==='doctors'?'специалистам':'клиникам'}</label><input id="catalog-query" type="search" placeholder="${kind==='doctors'?'Фамилия или специализация':'Название, адрес, врач или услуга'}" value="${esc(state.q)}" autocomplete="off"><label><span class="sr-only">Район или город</span><select id="filter-area">${opts(areas,state.area)}</select></label><label><span class="sr-only">Сеть клиник</span><select id="filter-network">${opts([['all','Все сети'],['Белый Клык','Белый Клык'],['Свой Доктор','Свой Доктор']],state.network)}</select></label><label><span class="sr-only">Сортировать</span><select id="filter-sort">${opts([['default','По умолчанию'],['low','Сначала дешевле'],['name','По названию']],state.sort)}</select></label></div>`;}
function chips(){return `<div class="chip-row" role="group" aria-label="Направление">${[['all','Все направления'],...categoryList.filter(c=>c[0]!=='all')].map(([id,name])=>`<button class="chip" data-action="category" data-category="${id}" aria-pressed="${state.category===id}">${name}</button>`).join('')}</div>`;}

function vSearchRow(forPage='clinics'){
 const clinic=forPage==='clinics',id=clinic?'catalog-query':forPage==='doctors'?'doctor-query':'service-query';
 return `<form id="directory-search" class="v-search-row" role="search">
 <label class="field-shell v-directory-search-field">${svg('search')}<span class="sr-only">Поиск по клинике, услуге или врачу</span><input id="${id}" type="search" placeholder="Найти клинику, услугу или врача" autocomplete="off" value="${esc(state.q)}"></label>
 ${clinic?`<label class="v-select-label"><span class="sr-only">Город, регион или округ Москвы</span><select id="filter-area">${opts(areas,state.area)}</select></label>`:
 `<label class="v-select-label"><span class="sr-only">Клиника</span><select id="v-doctor-clinic"><option value="all">Все клиники</option>${clinics.map(c=>`<option value="${esc(c.id)}" ${doctorUI.clinic===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>`}
 <button class="btn primary" type="submit">Найти</button></form>`;
}
function vPager(page,total,action='v-page'){
 if(total<=1)return '';
 return `<nav class="v-pager" aria-label="Страницы результатов"><button data-action="${action}" data-page="${Math.max(1,page-1)}" ${page<=1?'disabled':''}>‹</button>${Array.from({length:total},(_,i)=>`<button class="${page===i+1?'active':''}" data-action="${action}" data-page="${i+1}" aria-current="${page===i+1?'page':'false'}">${i+1}</button>`).join('')}<button data-action="${action}" data-page="${Math.min(total,page+1)}" ${page>=total?'disabled':''}>›</button></nav>`;
}
function vClinicList(){
 let list=matchingClinics();
 if(dirUI.openNow)list=list.filter(clinicIsOpen);
 if(dirUI.onlyDemo)list=list.filter(c=>clinicPrice(c)?.price<=2000);
 if(experience&&dirUI.clinicType!=='all')list=list.filter(c=>experience.demo&&(dirUI.clinicType==='network'?c.scale!=='medium':c.scale==='medium'));
 if(!experience&&dirUI.clinicType==='network')list=list.filter(c=>['Белый Клык','Свой Доктор'].some(n=>normalize(c.network).includes(normalize(n))));
 if(!experience&&dirUI.clinicType==='independent')list=list.filter(c=>!['Белый Клык','Свой Доктор'].some(n=>normalize(c.network).includes(normalize(n))));
 if(dirUI.metro!=='all')list=list.filter(c=>c.location===dirUI.metro);
 if(dirUI.daySlots&&!connected)list=list.filter(c=>demoSlots(c,dirUI.day).length);
 if(dirUI.category!=='all')list=list.filter(c=>c.services.some(s=>s.category===dirUI.category));
 if(dirUI.sort==='price')list.sort((a,b)=>(clinicPrice(a)?.price??Infinity)-(clinicPrice(b)?.price??Infinity));
 if(dirUI.sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name,'ru'));
 return list;
}
function vFilterPanel(){
 return `<aside class="v-filter-panel" aria-label="Фильтры клиник">
 <div class="v-panel-title"><h2>Подобрать клинику</h2><span>Уточните параметры</span></div>
 <label>Тип клиники<select id="v-filter-type">${opts([['all','Любая клиника'],['network','Сетевая'],['independent','Независимая']],dirUI.clinicType)}</select></label>
 <label>Метро / район<select id="v-filter-metro">${opts([['all','Любое метро'],...[...new Set(clinics.map(c=>c.location))].map(v=>[v,v])],dirUI.metro)}</select></label>
 <label>Направление врача<select id="v-filter-category">${opts([['all','Все специализации'],...categoryList.filter(x=>x[0]!=='all')],dirUI.category)}</select></label>
 <label>Сеть клиник<select id="filter-network">${opts([['all','Все сети'],...new Set(clinics.map(c=>c.network))].map(v=>Array.isArray(v)?v:[v,v]),state.network)}</select></label>
 <label>Сортировка<select id="v-dir-sort">${opts([['default','По релевантности'],['price','Сначала дешевле'],['name','По названию']],dirUI.sort)}</select></label>
 <div class="v-filter-line"></div>
 <div class="v-filter-toggles">
 <label><input type="checkbox" id="v-open-now" ${connected?'disabled':''} ${dirUI.openNow?'checked':''}><span>Работает сейчас</span></label>
 <label><input type="checkbox" id="v-day-slots" ${connected?'disabled':''} ${dirUI.daySlots?'checked':''}><span>Есть свободное время</span></label>
 <label><input type="checkbox" id="v-only-demo" ${dirUI.onlyDemo?'checked':''}><span>Первичный приём до 2 000 ₽</span></label>
 </div><div class="v-filter-buttons"><button class="btn" data-action="v-filter-clear">Сбросить</button><button class="btn primary" data-action="v-filter-apply">Подобрать</button></div>
 </aside>`;
}
function scheduleMarkup(clinic, service, day) {
 const active=service||clinic.services[0];
 if(experience&&!active)return '<span role="status">'+(clinic.unavailable?'Услуги временно недоступны.':'Услуги для записи не опубликованы.')+'</span>';
 const times=demoSlots(clinic,day,active?.id);
 if(experience&&!times.length)return '<span role="status">На выбранную дату нет свободного времени</span>';
 return times.map(time=>`<button data-action="v-clinic-slot" data-id="${esc(clinic.id)}" ${experience?`data-service="${esc(active.id)}"`:''} data-date="${isoDay(day)}" data-time="${time}" type="button">${time}</button>`).join('');
}
function loadSchedule(clinic, service, day, key) {
 queueMicrotask(async () => {
  const nodes=()=>$$('.v-times[data-schedule]').filter(node=>node.dataset.schedule===key);
  if(!nodes().length)return;
  try {
   await experience.availabilityFor(clinic,service.id);
   nodes().forEach(node=>{node.innerHTML=scheduleMarkup(clinic,service,day);});
  } catch {
   nodes().forEach(node=>{node.innerHTML=`<span role="status">Расписание недоступно. <button type="button" data-action="guest-reload" data-id="${esc(clinic.id)}" data-service="${esc(service.id)}" data-day="${day}">Повторить</button></span>`;});
  }
 });
}
async function refreshPublishedSchedule(button,clinicId,serviceId){
 const clinic=clinics.find(item=>item.id===clinicId);
 const service=clinic?.services.find(item=>item.id===serviceId);
 const picker=button.closest('.v-slot-picker');
 const times=picker?.querySelector('.v-times');
 const refresh=picker?.querySelector('.v-refresh-availability');
 if(!service||!times||refresh?.disabled)return;
 const day=Number(button.dataset.day);
 delete clinic.availability[service.id];
 delete times.dataset.schedule;
 if(refresh){
  if(times.contains(button))refresh.focus({preventScroll:true});
  refresh.disabled=true;
 }
 times.innerHTML='<span role="status">Обновляем расписание…</span>';
 try{
  await experience.availabilityFor(clinic,service.id,true);
  if(times.isConnected)times.innerHTML=scheduleMarkup(clinic,service,day);
 }catch{
  if(times.isConnected)times.innerHTML='<span role="status">Не удалось обновить расписание. Повторите попытку.</span>';
 }finally{
  if(refresh?.isConnected){
   refresh.disabled=false;
   if(document.activeElement===document.body)refresh.focus({preventScroll:true});
  }
 }
}
function vSlotPicker(c,compact=false){
 const requested=detailUI.serviceByClinic[c.id]||state.service;
 const active=c.services.find(s=>s.id===requested)||c.services[0];
 const cat=active?.category||'therapy';
 const base=compact?dirUI.day:detailUI.selectedDay;
 const weekStart=compact?dirUI.weekStart:detailUI.weekStart;
 const offsets=Array.from({length:6},(_,i)=>weekStart+i).filter(day=>day<=maxDay);
 const visible=offsets.includes(base)?base:weekStart;
 const pending=connected&&active&&!c.availability[active.id];
 const key=pending?[c.id,active.id,visible].join(':'):'';
 if(pending)loadSchedule(c,active,visible,key);
 return `<div class="v-slot-picker ${compact?'compact':''}">
 <div class="vx-book-selects"><label><span class="sr-only">Направление</span><select data-v-slot-category="${esc(c.id)}">${opts([...new Map(c.services.map(s=>[s.category,[s.category,catName(s.category)]])).values()],cat)}</select></label>
 <label><span class="sr-only">Услуга и стоимость</span><select data-v-slot-service="${esc(c.id)}">${c.services.filter(s=>s.category===cat).map(s=>`<option value="${esc(s.id)}" ${s.id===active?.id?'selected':''}>${esc(s.title)} · ${formatServicePrice(s)}</option>`).join('')}</select></label></div>
 <div class="v-slot-heading v18-calendar-heading"><strong>Дата приёма</strong><div class="v18-calendar-nav" role="group" aria-label="Перелистывание недель"><button type="button" class="v-calendar-arrow prev" data-action="v-week-prev" data-compact="${compact?'1':'0'}" aria-label="Предыдущая неделя" title="Предыдущая неделя" ${weekStart===0?'disabled':''}>${svg('arrow')}</button><span class="v-calendar-month" aria-live="polite">${formDay(visible).toLocaleDateString('ru-RU',{month:'long',year:'numeric'})}</span><button type="button" class="v-calendar-arrow next" data-action="v-week-next" data-compact="${compact?'1':'0'}" aria-label="Следующая неделя" title="Следующая неделя" ${weekStart+6>maxDay?'disabled':''}>${svg('arrow')}</button></div></div>
 <div class="v-dates">${offsets.map(n=>{const d=formDay(n);return `<button class="${n===visible?'active':''}" data-action="v-clinic-date" data-id="${esc(c.id)}" data-offset="${n}" data-compact="${compact?'1':'0'}" type="button"><small>${weekdays[d.getDay()]}</small>${d.getDate()}</button>`;}).join('')}</div>
 ${connected&&active?`<button class="v-refresh-availability" type="button" data-action="guest-reload" data-id="${esc(c.id)}" data-service="${esc(active.id)}" data-day="${visible}">Обновить расписание</button>
 `:''}<div class="v-times"${pending?` data-schedule="${esc(key)}"`:''}>${pending?'<span role="status">Загружаем расписание…</span>':scheduleMarkup(c,active,visible)}</div>
 </div>`;
}
function vClinicBookingPanel(c){
 const requested=detailUI.serviceByClinic[c.id]||state.service;
 const selected=c.services.find(s=>s.id===requested)||c.services[0];
 if(selected)detailUI.serviceByClinic[c.id]=selected.id;
 const category=selected?.category||'therapy';
 const availableServices=c.services.filter(s=>s.category===category);
 const categories=[...new Map(c.services.map(s=>[s.category,[s.category,catName(s.category)]])).values()];
 return `<section id="vx-clinic-booking" class="vx-block vx-booking-section" aria-label="Выбор ветеринарной услуги и времени">
 <div class="vx-section-heading"><h2>Свободные даты</h2></div>
 <div class="vx-booking-grid"><div class="vx-booking-fields">
 <label>${connected?'Направление':'Специалист'}<select id="vx-booking-category" aria-label="${connected?'Направление':'Специализация врача'}">${opts(categories,category)}</select></label>
 <label>Услуга<select data-v-slot-service="${esc(c.id)}" aria-label="Услуга и стоимость">${availableServices.map(s=>`<option value="${esc(s.id)}" ${s.id===selected?.id?'selected':''}>${esc(s.title)} · ${formatServicePrice(s)}</option>`).join('')}</select></label>
 </div><div class="vx-booking-calendar">${vSlotPicker(c,false)}</div></div></section>`;
}
function vRefreshClinicBooking(){
 const old=document.getElementById('vx-clinic-booking');
 if(!old)return;
 const c=clinics.find(c=>c.id===state.clinic)||clinics.find(c=>c.id==='vd-tailhelp');
 if(!c)return;
 const box=document.createElement('template');
 box.innerHTML=vClinicBookingPanel(c);
 const next=box.content.firstElementChild;
 if(next)old.replaceWith(next);
}
function vCatalogCard(c){
 const p=clinicPrice(c)||{},team=doctors.filter(d=>d.clinicId===c.id);
 return `<article class="v-clinic-result vx-wide-clinic"${c.listingOnly?' data-listing-only':''} data-clinic-card="${esc(c.id)}">
 <div class="v-clinic-image-col"><a href="${clinicHref(c)}"><img src="${esc(asset(c.image))}" alt="${esc(c.imgCredit||'Фотография фасада клиники')}" loading="lazy"></a>${illustrationLabel(c)}${displayRating(c)}${connected?'':`<div class="vx-match"><strong>${Math.max(75,92-(clinics.indexOf(c)%4)*6)}</strong> соответствие </div>`}</div>
 <div class="v-clinic-info"><h2><a href="${clinicHref(c)}">${esc(c.name)}</a></h2>
 <div class="v-card-tools"><button data-action="favorite" data-id="${esc(c.id)}" aria-pressed="${favorites.has(c.id)}">${svg('heart')} В избранное</button><button data-action="v-compare" data-id="${esc(c.id)}" aria-pressed="${dirUI.compare.has(c.id)}">${svg('arrow')} Сравнить</button></div>
 <div class="v-clinic-muted">${c.synthetic?'Тестовая клиника':'Клиника'} ${team.length?`· <button data-action="v-open-clinic-doctors" data-id="${esc(c.id)}">${team.every(d=>d.fictional)?'Вымышленные профили':team.length+' врачей'}</button>`:''} ${c.listingOnly?'':`· <button data-action="v-open-clinic-services" data-id="${esc(c.id)}">${c.services.length} услуг</button>`}</div>
 <p class="v-info-line">${svg('pin')} <a href="https://yandex.ru/maps/?text=${encodeURIComponent(c.address)}" target="_blank" rel="noopener noreferrer">${esc(c.address)}</a></p>
 ${c.location?`<p class="vx-metro">● ${esc(c.location)}</p>`:''}
 <p class="v-info-line">${svg('clock')} <span>${esc(c.hours)}</span></p>
 ${c.url?`<p class="v-info-line">${svg('external')} <a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">Сайт клиники</a></p>`:''}
 ${c.phone?`<p class="v-info-line">${vetoraIcon('phone','v-small-img')}${clinicPhoneLink(c.phone)}</p>`:''}
 ${c.listingOnly?'':`<p class="v-info-line">${svg('clock')} <span>${experience?(p.title?esc(p.title)+': '+formatServicePrice(p):'Услуги уточняются'):'Первичный приём — от '+money(p.price)}</span></p>`}
 </div>${c.listingOnly?`<div class="vetora-listing-actions">${clinicContactAction(c)}</div>`:vSlotPicker(c,true)}</article>`;
}
// Yandex Maps widget: native interactive map. Without an API key it is an embedded map,
// not a custom JS map. The focused clinic and filtered set are managed in the prototype.
// Positions of illustrative clinics indicate a neighbourhood, not a verified building.
const v25MetroCoordinates={
 'савеловская':[55.794,37.588],'аэропорт':[55.801,37.532],'академическая':[55.688,37.572],
 'сокол':[55.805,37.516],'пресня':[55.763,37.573],'крылатское':[55.756,37.408],
 'митино':[55.845,37.359],'чертаново':[55.640,37.606],'бирюлево':[55.588,37.664],
 'красногорск':[55.831,37.327],'мытищи':[55.911,37.748],'химки':[55.888,37.429],
 'кузьминки':[55.707,37.766],'арбат':[55.752,37.593],'университет':[55.693,37.534],
 'отрадное':[55.861,37.607],'бибирево':[55.884,37.603],'тверская':[55.765,37.607],
 'таганская':[55.740,37.650],'полежаевская':[55.778,37.518],'шаболовская':[55.719,37.608],
 'перово':[55.751,37.786],'щелковская':[55.810,37.798],'алтуфьево':[55.898,37.588],
 'ясенево':[55.606,37.536],'солнцево':[55.649,37.392],'юго-западная':[55.664,37.483]
};
function v18Coordinate(c){
 const line=normalize((c.location||'')+' '+(c.address||''));
 const match=Object.entries(v25MetroCoordinates).find(([k])=>line.includes(k));
 if(match)return match[1];
 const i=clinics.indexOf(c),angle=(i*137.508)*Math.PI/180;
 return [55.751+Math.cos(angle)*(.04+(i%4)*.014),37.618+Math.sin(angle)*(.065+(i%5)*.025)];
}
function v25YandexParams(list,focus){
 const coord=focus?v18Coordinate(focus):[55.751,37.618];
 const lon=coord[1].toFixed(6),lat=coord[0].toFixed(6);
 const ll=`${lon},${lat}`;
 const pt=list.slice(0,30).map(c=>{const [a,b]=v18Coordinate(c);return `${b.toFixed(6)},${a.toFixed(6)},pm2blm`}).join('~');
 const params=new URLSearchParams({ll,z:focus?'13':'10',lang:'ru_RU'});
 if(pt)params.set('pt',pt);
 return {url:'https://yandex.ru/map-widget/v1/?'+params.toString(),
  full:'https://yandex.ru/maps/?'+params.toString(),coord};
}
function vStaticMap(){
 const list=vClinicList();
 const focus=list.find(c=>c.id===dirUI.focusMapClinic)||null;
 const place=focus?(connected?focus.address:[focus.city,focus.location].filter(Boolean).join(', ')):regionName();
 const mapQuery=new URLSearchParams({text:place,z:focus?'12':'5'});
 const params=experience?{url:'https://yandex.ru/map-widget/v1/?'+mapQuery,full:'https://yandex.ru/maps/?'+mapQuery}:v25YandexParams(list,focus);
 const options=[['','Все найденные клиники'],...list.map(c=>[c.id,c.name+' — '+(c.location||'Москва')])];
 return `<div class="v-map-preview v25-yandex-map-preview">
  <iframe class="v25-yandex-iframe" title="${experience?'Яндекс Карты — районы филиалов':'Яндекс Карты — клиники Москвы'}" src="${esc(params.url)}" loading="eager" referrerpolicy="${experience?'no-referrer':'strict-origin-when-cross-origin'}" allowfullscreen></iframe>
  <div class="v25-yandex-select"><label for="v25-map-clinic-filter">Клиники на карте</label><select id="v25-map-clinic-filter" aria-label="Показать клинику на Яндекс Картах">${opts(options,focus?.id||'')}</select></div>
  <div class="v-map-link"><a href="${esc(focus&&!experience?'https://yandex.ru/maps/?text='+encodeURIComponent(focus.address):params.full)}" target="_blank" rel="noopener noreferrer">${vetoraIcon('map','v-small-img')} Открыть в Яндекс Картах ${svg('arrow')}</a></div>
 </div>`;
}
function v18DestroyMap(){} // iframe lifecycle is owned by the DOM
function v18MountMap(){} // no Leaflet / OSM fetches

function vCatalogBody(){
 const all=vClinicList(),pageCount=Math.max(1,Math.ceil(all.length/5));dirUI.page=Math.min(dirUI.page,pageCount);
 const selected=all.slice((dirUI.page-1)*5,dirUI.page*5);
 const matches=all.slice(0,5);
 return `${dirUI.filters?`<section class="vx-filter-workspace" aria-label="Фильтрация и предварительный просмотр клиник">
 <div class="vx-ref-filter">${vFilterPanel()}</div>
 <div class="vx-ref-matches"><label class="vx-inline-search">${svg('search')}<input id="vx-mini-search" type="search" placeholder="Поиск" aria-label="Поиск по списку клиник" value="${esc(state.q)}"></label><div class="vx-match-list">${matches.map(c=>`<label class="vx-match-item"><input type="checkbox" data-vx-check="${esc(c.id)}" ${dirUI.compare.has(c.id)?'checked':''}><span><strong>${esc(c.name)}</strong><small><a href="${clinicHref(c)}">${esc(c.address)}</a></small><small>${esc(c.hours)}</small></span></label>`).join('')||'<p>Клиники не найдены</p>'}</div></div>
 ${dirUI.map?`<div class="vx-ref-map">${vStaticMap()}</div>`:''}</section>`:''}
 <section class="vx-full-results" aria-label="Список клиник и свободные окна"><div class="vx-results-head"><h2>Найдено ${all.length} клиник</h2></div>
 ${selected.length?selected.map(vCatalogCard).join(''):empty('Клиники не найдены','Измените фильтры или запрос.',false)}
 ${vPager(dirUI.page,pageCount)}</section>`;
}
function vCategoryTiles(selected='all'){
 return `<div class="v-category-tiles">${categoryList.filter(([id])=>id!=='all').map(([id,label])=>`<button class="v-cat-tile ${selected===id?'selected':''}" data-action="v-service-cat" data-category="${id}" aria-pressed="${selected===id}"><span class="v-cat-icon">${categoryImage(id)}</span><strong>${esc(label)}</strong></button>`).join('')}</div>`;
}
function vServiceRecords(cat){
 const rows=[];
 for(const c of publicClinics())for(const s of c.services){if(cat!=='all'&&s.category!==cat)continue;if(state.q&&!normalize(s.title+' '+c.name+' '+catName(s.category)).includes(normalize(state.q)))continue;rows.push({c,s});}
 return rows.sort((a,b)=>serviceUI.sort==='price'?a.s.price-b.s.price:serviceUI.sort==='clinic'?a.c.name.localeCompare(b.c.name,'ru'):a.s.title.localeCompare(b.s.title,'ru'));
}
function vServiceAccordion(cat,label){
 const rows=vServiceRecords(cat),expanded=serviceUI.open===cat;
 const perPage=24,total=Math.max(1,Math.ceil(rows.length/perPage));serviceUI.page=Math.min(total,serviceUI.page);
 const slice=rows.slice((serviceUI.page-1)*perPage,serviceUI.page*perPage);
 return `<section id="v-service-${esc(cat)}" class="v-service-accordion ${expanded?'expanded':''}"><button type="button" class="v-service-acc-heading" data-action="v-service-accordion" data-category="${esc(cat)}" aria-expanded="${expanded}">${svg('down')}<strong>${esc(cat==='therapy'?'Приёмы специалистов':label)}</strong><span>${rows.length.toLocaleString('ru-RU')}</span></button>
 ${expanded?`<div class="v-service-accordion-body"><div class="v-service-two-col">${slice.length?slice.map(({c,s})=>`<button class="v-service-price-row vx-service-row" data-action="book" data-id="${esc(c.id)}" data-service="${esc(s.id)}" title="${esc(s.title)} — ${esc(c.name)}" aria-label="${esc(s.title)} в ${esc(c.name)}, ${formatServicePrice(s)}"><span class="vx-row-title">${esc(s.title)}<small>${esc(c.name)}</small></span><strong>${formatServicePrice(s)}</strong></button>`).join(''):'<p class="v-no-services">По выбранным условиям услуг нет.</p>'}</div>${vPager(serviceUI.page,total,'v-service-page')}</div>`:''}</section>`;
}
function doctorProfileTrigger(d,content,{portrait=false,className=''}={}){
 return `<button type="button" class="doctor-profile-trigger ${className}" data-doctor-profile-trigger data-action="doctor" data-id="${esc(d.id)}" aria-haspopup="dialog"${portrait?` aria-label="Открыть профиль — ${esc(d.name)}"`:''}>${content}</button>`;
}
function doctorProfileCardAttr(d){
 return profilesWithSchedule?` data-doctor-profile-card="${esc(d.id)}"`:'';
}
function doctorProfileName(d){
 return profilesWithSchedule?doctorProfileTrigger(d,esc(d.name)):esc(d.name);
}
function vDoctorCard(d){
 const c=clinics.find(c=>c.id===d.clinicId);
 const nearest=profilesWithSchedule?firstDoctorSlot(d,c):null;
 const available=profilesWithSchedule?(nearest?doctorSlotLabel(nearest):'нет свободных окон'):c?demoSlots(c)[0]:'';
 const portrait=`<img src="${esc(asset(d.image))}" alt="Портрет ${esc(d.name)}" loading="lazy">`;
 return `<article class="v-doctor-card vx-doctor-card"${doctorProfileCardAttr(d)}><div class="v-doctor-photo">${profilesWithSchedule?doctorProfileTrigger(d,portrait,{portrait:true,className:'doctor-profile-photo'}):portrait}<span>Стаж ${yearsOfExperience(d.experience)}</span></div><div class="v-doctor-info"><h2>${doctorProfileName(d)}</h2><p class="v-doctor-job">${esc(d.title)}</p>${fictionalDoctorLabel(d)}<p class="vx-doctor-bio">${esc(d.description||'Ветеринарный специалист')}</p>${c?.listingOnly?'':`<p class="v-info-line">${svg('clock')} <span${profilesWithSchedule?' data-doctor-next-time':''}>Ближайшее время: ${available||'по запросу'}</span></p>`}<p class="v-info-line">${vetoraIcon('clinic','v-small-img')} <a href="${clinicHref(c)}">${esc(c.name)}</a></p></div><div class="v-doctor-cta"><button class="btn" data-action="doctor" data-id="${d.id}">О враче</button>${c?.listingOnly?'':`<button class="btn primary" data-action="v-doctor-book" data-id="${d.id}">Выбрать время</button>`}</div></article>`;
}
function clinicListPage(){
 return `<div class="v-directory vx-directory-page"><div class="page-title v-title"><h1>${experience?'Ветеринарные клиники':'Клиники Москвы и области'}</h1></div>
 ${vSearchRow('clinics')}
 <div class="v-filter-chips"><button class="v-chip vx-filter-icon ${dirUI.filters?'active':''}" data-action="v-filter-expand" aria-label="${dirUI.filters?'Скрыть':'Показать'} фильтры">${vetoraIcon('action_controls','v-chip-icon')}</button><button class="v-chip" data-action="v-filter-focus" data-target="v-filter-type">Тип клиники ${svg('down')}</button><button class="v-chip" data-action="v-filter-focus" data-target="v-filter-metro">Метро ${svg('down')}</button><button class="v-chip ${dirUI.openNow?'active':''}" data-action="v-toggle-open">Открыто сейчас</button><button class="v-chip ${dirUI.map?'active':''}" data-action="v-toggle-map">${vetoraIcon('map','v-chip-icon')} На карте</button>${dirUI.compare.size?`<button class="v-chip active" data-action="v-compare-open">Сравнить (${dirUI.compare.size})</button>`:''}</div>
 <div id="v-catalog-content">${vCatalogBody()}</div>
 </div>`;
}
const priceNote=()=>experience?'Цены справочные. Стоимость и состав услуги уточняйте в клинике.':`Тарифы сохранены из прайсов от 05.11.2026. Первичный приём сверён 08.11.2026. Расходные материалы и дополнительные исследования могут оплачиваться отдельно. <a href="https://bkvet.ru/prices/" target="_blank" rel="noopener noreferrer">Прайс «Белого Клыка» ↗</a> · <a href="https://www.svoydoctor.ru/vladeltsam/tseny/price-list/" target="_blank" rel="noopener noreferrer">Прайс «Своего Доктора» ↗</a>`;
function updateClinics(){const target=$('#v-catalog-content');if(target){v18DestroyMap();target.innerHTML=vCatalogBody();if(dirUI.map&&dirUI.filters)requestAnimationFrame(v18MountMap);return;}const old=$('#catalog-results');if(old){const list=vClinicList();old.innerHTML=list.map(clinicCard).join('');$('#result-count').textContent='Найдено клиник: '+list.length;}}
function servicesPage(){
 const allEntries=publicClinics().flatMap(c=>c.services);
 return `<div class="v-directory v-services-page vx-services-page"><div class="vx-back"><a href="#home">${svg('arrow')} Назад</a></div><div class="page-title v-title"><h1>Услуги</h1></div>
 <div class="vx-service-search"><label class="field-shell v-directory-search-field">${svg('search')}<span class="sr-only">Поиск услуг</span><input id="service-query" type="search" placeholder="Найти клинику, услугу или врача" value="${esc(state.q)}"></label><label><span class="sr-only">Районы Москвы</span><select id="filter-area">${opts([['all','Москва, все районы'],...areas.filter(([id])=>id!=='all')],state.area)}</select></label><button class="btn primary" data-action="v-apply-service-search">Найти</button></div>
 <div class="vx-service-sort"><label><span class="sr-only">Сортировка</span><select id="v-service-sort">${opts([['popular','Популярные'],['price','Сначала дешевле'],['clinic','По клинике']],serviceUI.sort)}</select></label></div>
 ${vCategoryTiles(serviceUI.open)}
 <div class="v-section-title-row"><h2>Компании по услугам</h2></div>
 <div class="v-service-accordions">${categoryList.filter(([id])=>id!=='all').map(([id,label])=>vServiceAccordion(id,label)).join('')}</div>
 </div>`;
}
function doctorSpecialties(d){return (d.categories||[]).slice(0,2).map(id=>`<span class="doctor-specialty">${medicalIcon(id,'doctor-category-icon')}${catName(id)}</span>`).join('');}
function doctorCard(d){
 const portrait=`<img src="${esc(asset(d.image))}" alt="Портрет: ${esc(d.name)}" loading="lazy">`;
 const clinic=profilesWithSchedule?v24ClinicFor(d):null;
 return `<article class="doctor-card"${doctorProfileCardAttr(d)}>${profilesWithSchedule?doctorProfileTrigger(d,portrait,{portrait:true,className:'doctor-profile-photo'}):portrait}<h2>${doctorProfileName(d)}</h2>${fictionalDoctorLabel(d)}<div class="doctor-specialties">${doctorSpecialties(d)}</div><p class="doctor-role">${esc(d.title)}</p><p class="doctor-desc">${esc(clinic?.name||d.description)}</p><button class="btn" data-action="doctor" data-id="${d.id}">Подробнее ${svg('arrow')}</button></article>`;}
function matchingDoctors(){return doctors.filter(d=>{const c=clinics.find(c=>c.id===d.clinicId);return c&&(experience?publicClinics().includes(c):(state.region==='all'||(state.region==='mo'?c.area==='mo':c.area!=='mo')))&&(state.category==='all'||d.categories.includes(state.category))&&(!state.q||normalize(d.name+' '+d.title+' '+d.categories.map(catName).join(' ')+' '+c.name).includes(normalize(state.q)));});}

// V24 - Directory doctor cards matching Container reference, separate from clinic-detail cards.
const v24BannerImage = 'media/dfc874f700c4a9763f2d7676.webp';
function v24ClinicFor(d){return clinics.find(c=>c.id===d.clinicId);}
function doctorServices(d,c){
 return c?.services.filter(service=>d.services.includes(service.id))||[];
}
function doctorSlotsByDate(d,c,service){
 const dates=new Map();
 if(service){
  for(let day=0;day<=Math.min(maxDay,13);day++){
   const date=isoDay(day);
   dates.set(date,availableVisitSlots(c,service.id,date,d.id));
  }
 }
 return dates;
}
function firstDoctorSlot(d,c){
 return doctorServices(d,c).flatMap(service=>availableVisitSlots(c,service.id,'',d.id))
  .sort((a,b)=>a.startsAt.localeCompare(b.startsAt))[0];
}
function doctorSlotLabel(slot){
 return new Date(slot.localDate+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'})+' · '+slot.localTime;
}
function v24ServiceFor(d,c){if(experience){const services=doctorServices(d,c);return services.find(s=>s.category===state.category)||services[0];}return c?.services?.find(s=>d.categories?.includes(s.category)&&/приём|консультац/i.test(s.title))||c?.services?.find(s=>d.categories?.includes(s.category))||c?.services?.[0];}
function v24HomeService(c){if(experience)return;return c?.services?.find(s=>/на дому|на дом|выезд/i.test(s.title));}
function v24Schedule(d){
 if(!doctorUI.schedules[d.id]){
  let day=0;
  if(doctorUI.date==='tomorrow')day=1;
  if(doctorUI.date==='weekend'){let dow=formDay(0).getDay();day=(6-dow+7)%7;}
  if(doctorUI.date==='any'){
   const clinic=v24ClinicFor(d);
   if(clinic&&!demoSlots(clinic,day,v24ServiceFor(d,clinic)?.id,d.id).length){
    const first=[1,2,3,4,5,6].find(offset=>demoSlots(clinic,offset,v24ServiceFor(d,clinic)?.id,d.id).length);
    if(first!==undefined)day=first;
   }
  }
  if(experience?.demo&&doctorUI.urgency!=='any')day=doctorUI.urgency==='tomorrow'?1:0;
  doctorUI.schedules[d.id]={week:Math.floor(day/6)*6,day};
 }
 return doctorUI.schedules[d.id];
}
function v24DoctorCard(d){
 const c=v24ClinicFor(d);if(!c)return '';
 if(c.listingOnly)return `<div class="vetora-doctor-listing" data-v24-doctor="${esc(d.id)}">${vDoctorCard(d)}</div>`;
 const schedule=v24Schedule(d),service=v24ServiceFor(d,c),homeService=v24HomeService(c);
 const visit=doctorUI.visitModes[d.id]||'clinic';
 const offsets=Array.from({length:6},(_,i)=>schedule.week+i).filter(offset=>!experience||offset<=maxDay);
 const day=offsets.includes(schedule.day)?schedule.day:schedule.week;
 const month=formDay(day).toLocaleDateString('ru-RU',{month:'long'});
 const slots=demoSlots(c,day,service?.id,d.id);
 const typePrice=service?formatServicePrice(service):'По запросу';
 const clinicPhone=c.phone||'';
 const portrait=`<img class="v24-doctor-photo" src="${esc(asset(d.image))}" alt="Портрет ${esc(d.name)}" loading="eager">`;
 return `<article class="v24-doctor-card v25-doctor-card" data-v24-doctor="${esc(d.id)}"${doctorProfileCardAttr(d)}>
  <div class="v24-doctor-left">${profilesWithSchedule?doctorProfileTrigger(d,portrait,{portrait:true,className:'doctor-profile-photo'}):portrait}<p>Тип приёма</p>
   <div class="v24-visit-options"><button type="button" class="v24-visit ${visit==='clinic'?'active':''}" data-action="v24-visit" data-id="${esc(d.id)}" data-mode="clinic" aria-pressed="${visit==='clinic'}">В клинике · ${typePrice}</button>
   ${profilesWithSchedule&&!homeService?'':`<button type="button" class="v24-visit ${visit==='home'?'active':''}" data-action="v24-visit" data-id="${esc(d.id)}" data-mode="home" aria-pressed="${visit==='home'}">На дому · ${homeService?money(homeService.price):'по запросу'}</button>`}</div>
  </div>
  <div class="v24-doctor-info"><h3>${profilesWithSchedule?doctorProfileTrigger(d,esc(d.name),{className:'v24-name-link'}):`<button class="v24-name-link" data-action="doctor" data-id="${esc(d.id)}">${esc(d.name)}</button>`}</h3>
   <p class="v24-doctor-specialty">${esc(d.title)}</p>${fictionalDoctorLabel(d)}
   <p class="v24-doctor-bio"><strong>Стаж ${yearsOfExperience(d.experience)}</strong> · ${esc(d.description||'Приём животных по предварительной записи.')}</p>
   ${connected?'':`<p class="v24-doctor-rating"><span><span class="v26-rating-star" aria-hidden="true">★</span> ${v25RatingText(c)}</span><span class="v25-feedback-pill">${v25RatingReviews(c)} отзывов</span></p>`}
   <p class="v24-info-label">Телефон для записи</p>
   <p class="v24-doctor-contact">${svg('phone')} ${clinicPhone?clinicPhoneLink(clinicPhone):'Уточнить в клинике'}</p>
   <p class="v24-doctor-contact">${svg('pin')} <a href="${clinicHref(c)}">${esc(c.address)}</a></p>
   <ul class="v24-address-metro"><li>${esc(c.location||c.city||'')}</li></ul>
   <p class="v24-doctor-contact v24-work-hours">${svg('clock')} ${esc(c.hours||'Время работы уточняйте')}</p>
  </div>
  <div class="v24-doctor-scheduler"><div class="v24-date-head"><strong>Дата приёма</strong><div class="v24-week-nav" role="group" aria-label="Недели приёма">
  <button class="prev" type="button" data-action="v24-week" data-id="${esc(d.id)}" data-dir="-1" aria-label="Предыдущие шесть дней" ${schedule.week===0?'disabled':''}>${svg('arrow')}</button><span>${esc(month)}</span>
  <button class="next" type="button" data-action="v24-week" data-id="${esc(d.id)}" data-dir="1" aria-label="Следующие шесть дней" ${(experience?schedule.week+6>maxDay:schedule.week>=354)?'disabled':''}>${svg('arrow')}</button></div></div>
  <div class="v24-doctor-days">${offsets.map(offset=>{const dt=formDay(offset);return `<button type="button" class="${offset===day?'selected':''}" data-action="v24-day" data-id="${esc(d.id)}" data-day="${offset}" aria-pressed="${offset===day}"><small>${esc(weekdays[dt.getDay()])}</small>${dt.getDate()}</button>`}).join('')}</div>
  <div class="v24-doctor-times">${slots.length?slots.map(t=>`<button type="button" data-action="v24-slot" data-id="${esc(d.id)}" data-day="${day}" data-time="${esc(t)}" aria-label="${esc(d.name)}, ${esc(isoDay(day))}, ${esc(t)}">${esc(t)}</button>`).join(''):'<span class="v24-no-times">На выбранную дату нет времени</span>'}</div>
  </div></article>`;
}
function v24DoctorReplaceCard(id){
 const d=doctors.find(x=>x.id===id);const el=[...document.querySelectorAll('[data-v24-doctor]')].find(e=>e.dataset.v24Doctor===id);
 if(d&&el)el.outerHTML=v24DoctorCard(d);
}
function firstDayWithDoctorTime(id,start){
 const doctor=doctors.find(item=>item.id===id);
 const clinic=doctor&&v24ClinicFor(doctor);
 const service=clinic&&v24ServiceFor(doctor,clinic);
 if(!service)return start;
 for(let day=start;day<=Math.min(start+5,maxDay);day++){
  if(availableVisitSlots(clinic,service.id,isoDay(day),id).length)return day;
 }
 return start;
}
function focusDoctorDate(id,day){
 const card=$$('[data-v24-doctor]').find(item=>item.dataset.v24Doctor===id);
 card?.querySelector(`[data-action="v24-day"][data-day="${day}"]`)?.focus({preventScroll:true});
}
function v24DoctorList(){
 let list=matchingDoctors().filter(d=>{
  const c=v24ClinicFor(d); if(!c)return false;
  if(doctorUI.clinic!=='all'&&d.clinicId!==doctorUI.clinic)return false;
  if(!matchesTerritory(c,state.area))return false;
  if(doctorUI.metro!=='all'&&c.location!==doctorUI.metro)return false;
  if(doctorUI.near&&c.area==='mo')return false;
  if(doctorUI.home&&!v24HomeService(c))return false;
  if(doctorUI.date!=='any'){
   let date=doctorUI.date==='today'?0:doctorUI.date==='tomorrow'?1:(6-formDay(0).getDay()+7)%7;
   if(!demoSlots(c,date,v24ServiceFor(d,c)?.id,d.id).length)return false;
  }
  if(doctorUI.urgency==='today'&&!demoSlots(c,0,v24ServiceFor(d,c)?.id,d.id).length)return false;
  if(doctorUI.urgency==='tomorrow'&&!demoSlots(c,1,v24ServiceFor(d,c)?.id,d.id).length)return false;
  return true;
 });
 if(doctorUI.sort==='experience')list.sort((a,b)=>(b.experience||0)-(a.experience||0));
 if(doctorUI.sort==='price')list.sort((a,b)=>(v24ServiceFor(a,v24ClinicFor(a))?.price||999999)-(v24ServiceFor(b,v24ClinicFor(b))?.price||999999));
 if(doctorUI.sort==='soon'){
  if(profilesWithSchedule){
   const earliest=new Map(list.map(d=>[d.id,firstDoctorSlot(d,v24ClinicFor(d))?.startsAt||'']));
   list.sort((a,b)=>{
    const aTime=earliest.get(a.id),bTime=earliest.get(b.id);
    return Number(!aTime)-Number(!bTime)||aTime.localeCompare(bTime)||a.name.localeCompare(b.name,'ru');
   });
  }else list.sort((a,b)=>(demoSlots(v24ClinicFor(b),0).length)-(demoSlots(v24ClinicFor(a),0).length));
 }
 return list;
}
function doctorsPage(){
 const list=v24DoctorList(),per=6,total=Math.max(1,Math.ceil(list.length/per));doctorUI.page=Math.max(1,Math.min(doctorUI.page,total));
 const locations=[...new Set(clinics.map(c=>c.location).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));
 return `<div class="v-directory vx-doctors-page v24-doctors">
  <h1 class="v24-title">Врачи и специалисты</h1>
  ${connected?'':`<section class="v24-ask-banner"><div class="v24-ask-content"><h2>Задайте вопрос ветеринару</h2><p>Опишите ситуацию с питомцем и подготовьте обращение к специалисту. Выберите клинику для ответа.</p><button class="btn primary" type="button" data-action="v24-ask">Опишите ситуацию</button></div><img class="v24-ask-image" src="${v24BannerImage}" alt="Ветеринар с собакой в современной клинике"></section>`}
  <form id="directory-search" class="v24-search-row" role="search"><label class="field-shell">${svg('search')}<span class="sr-only">Поиск клиники, услуги или врача</span><input id="doctor-query" type="search" placeholder="Найти клинику, услугу или врача" autocomplete="off" value="${esc(state.q)}"></label><label class="v24-search-select"><span class="sr-only">Город, регион или округ Москвы</span><select id="v24-doctor-area">${opts(areas,state.area)}</select></label><button class="btn primary" type="submit">Найти</button></form>
  <section class="v25-filter-panel" aria-label="Фильтры врачей">
   <div class="v25-filter-heading"><div><strong>Подобрать специалиста</strong><span>Уточните параметры поиска</span></div><button type="button" class="v25-reset" data-action="v24-clear">Сбросить фильтры</button></div>
   <div class="v25-filter-grid">
    <label><span>Специализация</span><select id="vx-doctor-specialization">${opts([['all','Все специальности'],...categoryList.filter(([id])=>id!=='all')],state.category)}</select></label>
    <label><span>Дата приёма</span><select id="v24-date-filter">${opts([['any','Любая дата'],['today','Сегодня'],['tomorrow','Завтра'],['weekend','В выходные']],doctorUI.date)}</select></label>
    <label><span>Срочность</span><select id="v24-urgency-filter">${opts([['any','Не важно'],['today','Сегодня'],['tomorrow','До завтра']],doctorUI.urgency)}</select></label>
    <label><span>Метро / район</span><select id="v24-metro-filter">${opts([['all','Любое метро'],...locations.map(v=>[v,v])],doctorUI.metro)}</select></label>
    <label><span>Клиника</span><select id="v-doctor-clinic">${opts([['all','Все клиники'],...clinics.map(c=>[c.id,c.name])],doctorUI.clinic)}</select></label>
    <label><span>Сортировать</span><select id="v24-sort">${opts([['popular','По популярности'],['experience','По стажу'],['price','По стоимости'],['soon','По ближайшему приёму']],doctorUI.sort)}</select></label>
   </div>
   <div class="v25-filter-bottom"><button type="button" class="v25-toggle" data-action="v24-near" aria-pressed="${doctorUI.near}">${svg('pin')} Рядом</button>${profilesWithSchedule?'':`<button type="button" class="v25-toggle" data-action="v24-home" aria-pressed="${doctorUI.home}">${svg('home')} Выезд на дом</button>`}<span class="v25-filter-count">Показано специалистов: ${list.length}</span></div>
  </section>
  <section class="v24-results"><div class="v24-doc-summary"><h2>Врачи <span>${list.length}</span></h2></div>
  <div class="v24-list">${list.slice((doctorUI.page-1)*per,doctorUI.page*per).map(v24DoctorCard).join('')||empty('Не нашли специалистов','Попробуйте изменить параметры поиска.',false)}</div>
  ${vPager(doctorUI.page,total,'v-doctor-page')}</section>
  </div>`;
}
function clinicProfileFacts(c,price){
 const location=[c.city,c.region,c.location].filter(Boolean);
 const area=[...new Set(location)].join(' · ');
 const source=c.sourceUrl?`<p class="vetora-clinic-source">Источник: <a href="${esc(c.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(c.sourceLabel||'Открыть источник сведений')} ${svg('external')}</a>${c.reviewedOn?` · ${esc(c.reviewedOn)}`:''}</p>`:'';
 const treatment=c.listingOnly?clinicContactAction(c):`<p>${experience?(price.title?esc(price.title)+': '+formatServicePrice(price):'Услуги уточняются'):'Первичный приём — от '+money(price.price)}</p><small>Выбор времени и запись онлайн</small>`;
 return `
  ${c.description&&(!connected||c.listingOnly)?`<p class="vetora-clinic-description">${esc(c.description)}</p>`:''}
  <div class="vx-facts-grid">
   <div class="vx-fact"><h3>${svg('pin')} Адрес</h3><p>${esc(c.address)}</p>${area?`<small>${esc(area)}</small>`:''}</div>
   <div class="vx-fact"><h3>${svg('clock')} Режим работы</h3><p>${esc(c.hours)}</p></div>
   <div class="vx-fact"><h3>${vetoraIcon('phone','v-small-img')} Контакты</h3>
    ${c.phone?`<p>${clinicPhoneLink(c.phone)}</p>`:''}
    ${c.email?`<p><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>`:''}
    ${c.url?`<p><a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">Сайт клиники</a></p>`:''}
    ${!c.phone&&!c.url&&!c.email?'<p>Контакты уточняются</p>':''}
   </div>
   <div class="vx-fact"><h3>${svg('calendar')} Приём</h3>${treatment}</div>
  </div>
  ${source}`;
}
function clinicDirections(c){
 return c.directions?.length?`<section id="vx-clinic-directions" class="vx-block"><div class="vx-section-heading"><h2>Направления по данным клиники</h2></div><ul class="vetora-clinic-directions">${c.directions.map(direction=>`<li>${esc(direction)}</li>`).join('')}</ul></section>`:'';
}
function clinicDirectoryHref(){
 const params=new URLSearchParams();
 for(const key of ['region','area'])if(state[key]&&state[key]!=='all')params.set(key,state[key]);
 return '#clinics'+(params.size?'?'+params:'');
}
function clinicGalleryPhotos(clinic){
 if (clinic.id==='vd-tailhelp') return refGallery;
 return clinic.photos || [clinic.image,'assets/vetora17/clinic-reception.webp','assets/vetora17/clinic-examination.webp','assets/vetora17/clinic-pets.webp','assets/vetora17/clinic-garden.webp','assets/original-14.jpg','assets/original-20.jpg','assets/original-3.webp','assets/original-16.jpg'];
}
function clinicGallery(clinic){
 const photos=clinicGalleryPhotos(clinic);
 const photoIndex=(detailUI.photo||0)%photos.length;
 const cover=`<img src="${esc(asset(photos[photoIndex]))}" alt="${esc(clinic.imgCredit||'Иллюстративное изображение клиники')}" loading="eager"><span>${esc(clinic.name)}${clinic.illustrated?' <small>Иллюстрация</small>':''}</span>`;
 const thumbnails=photos.map((src,index)=>({src,index})).filter(({index})=>index!==(clinic.illustrated?photoIndex:0)).slice(0,clinic.illustrated?7:8);
 const illustrated=clinic.illustrated&&thumbnails.length>0;
 const thumbButtons=thumbnails.map(({src,index})=>`<button data-action="v-gallery" data-index="${index}" aria-label="${clinic.illustrated?'Иллюстрация':'Фото'} ${index+1}" aria-pressed="${index===photoIndex}" type="button"><img src="${esc(asset(src))}" alt=""><span>${!clinic.illustrated&&index===8?'Все фото':''}</span></button>`).join('');
 return `<div class="vx-gallery-layout"${clinic.illustrated?' data-illustrated-gallery':''}>
  ${illustrated?`<button class="vx-photo-feature" type="button" data-action="v-gallery-all" aria-label="Открыть галерею клиники">${cover}</button>`:`<div class="vx-photo-feature">${cover}</div>`}
  <div class="vx-photo-mini-grid${illustrated&&photos.length<8?' vetora-short-gallery':''}">${thumbButtons}${illustrated?`<button type="button" data-action="v-gallery-all"><img src="${esc(asset(photos[photoIndex]))}" alt=""><span>Все фото</span></button>`:''}</div>
 </div>`;
}
function clinicSectionNav(clinic){
 const sections=[
  ['profile','Профиль клиники','Фотогалерея'],
  ...(!clinic.listingOnly||clinic.directions?.length?[[clinic.listingOnly?'directions':'services','Подбор по услугам','Специализации и направления']]:[]),
  ['info','Сведения','Адрес, режим работы, контакты'],
  ...(!clinic.listingOnly?[['booking','Запись','Выбор удобного времени']]:[]),
 ];
 return `<nav class="vetora-clinic-sections" aria-label="Разделы карточки клиники">${sections.map(([tab,title,description])=>`<button class="vx-status" type="button" data-action="v-detail-tab" data-tab="${tab}" aria-controls="vx-clinic-${tab}"><strong>${title}</strong><small>${description}</small></button>`).join('')}</nav>`;
}
function clinicDetail(){
 const c=clinics.find(x=>x.id===state.clinic)||clinics.find(x=>x.id==='vd-tailhelp');
 if(!c)return empty('Филиал недоступен','Вернитесь к списку клиник.',false)+'<a class="btn" href="#clinics">Клиники</a>';
 const team=doctors.filter(d=>d.clinicId===c.id),price=clinicPrice(c)||{};
 const special=[...new Set(c.services.map(s=>s.category))];
 const clinicServices=categoryList.filter(([id])=>c.services.some(s=>s.category===id));
 return `<div class="v-directory v-detail-page vx-clinic-detail"><div class="vx-back"><a href="${esc(clinicDirectoryHref())}">${svg('arrow')} Назад</a></div>
 <section id="vx-clinic-profile" class="vx-clinic-hero vx-block"><div class="vx-clinic-hero-head"><div><h1>${esc(c.name)}</h1><span>${c.synthetic?'Тестовая клиника':c.listingOnly?'Ветеринарная клиника':connected?'Опубликованный филиал':esc(c.network==='Vetora'?'Ветеринарная клиника':c.network)}</span></div><div class="vx-hero-actions">${connected?'':'<button class="btn primary" data-action="v-demo-review">Оставить отзыв</button>'}<button class="vx-icon-action" data-action="favorite" data-id="${c.id}" aria-label="В избранное">${svg('heart')}</button><button class="vx-icon-action" data-action="v-compare" data-id="${c.id}" aria-label="Сравнить">${svg('arrow')}</button></div></div>
 ${clinicGallery(c)}</section>
 <section id="vx-clinic-info" class="vx-clinic-info vx-block"><div class="vx-section-heading"><h2>Основная информация</h2><button data-action="v-report-error">${svg('external')} Сообщить об ошибке</button></div>
 ${connected?`<div class="vetora-clinic-overview">
  ${!c.listingOnly&&c.description?`<p class="vetora-clinic-description">${esc(c.description)}</p>`:''}
  ${clinicSectionNav(c)}
 </div>`:''}
 ${clinicProfileFacts(c,price)}</section>
 ${c.listingOnly?clinicDirections(c):vClinicBookingPanel(c)}
 <section id="vx-clinic-doctors" class="vx-block vx-clinic-team"><div class="vx-section-heading"><h2>${team.length&&team.every(d=>d.fictional)?'Вымышленные профили':'Врачи'}</h2></div>${c.listingOnly&&team.some(d=>d.fictional)?'<p>Сгенерированные профили для проверки интерфейса. Состав врачей уточняйте в клинике.</p>':''}${connected&&team.length===0?'<p>Профили врачей филиала пока недоступны.</p>':''}<div class="vx-doctor-filters"><label><span class="sr-only">Специальность врача</span><select id="vx-clinic-doctor-filter">${opts([['all','Все специальности'],...categoryList.filter(([id])=>id!=='all')],detailUI.doctorCat||'all')}</select></label><label><span class="sr-only">Стаж</span><select id="vx-clinic-experience">${opts([['all','Стаж'],['5','От 5 лет'],['10','От 10 лет']],detailUI.expFilter||'all')}</select></label><span>Выход на день</span></div><div class="vx-clinic-doctors-grid">${(experience?team:team.length?team:doctors.slice(0,8)).filter(d=>(!detailUI.doctorCat||detailUI.doctorCat==='all'||d.categories.includes(detailUI.doctorCat))&&(!detailUI.expFilter||detailUI.expFilter==='all'||d.experience>=+detailUI.expFilter)).slice(0,8).map(vDoctorCard).join('')||'<p>Нет врачей по выбранным условиям.</p>'}</div></section>
 ${c.listingOnly?'':`<section id="vx-clinic-services" class="vx-block vx-clinic-services"><div class="vx-section-heading"><h2>Услуги и цены</h2></div><div class="v-service-accordions">${clinicServices.map(([id,label])=>{const items=c.services.filter(s=>s.category===id),open=(detailUI.clinicAcc||(experience?c.services.find(s=>s.id===state.service)?.category:undefined)||clinicServices[0]?.[0])===id;return `<div class="v-service-accordion ${open?'expanded':''}"><button class="v-service-acc-heading" data-action="vx-clinic-service-acc" data-category="${id}" aria-expanded="${open}">${svg('down')}<strong>${esc(id==='therapy'?'Приёмы специалистов':label)}</strong><span>${items.length}</span></button>${open?`<div class="v-service-accordion-body"><div class="v-service-two-col">${[...items,...items,...items].slice(0,24).map(s=>`<button class="v-service-price-row vx-service-row" data-action="v-clinic-service" data-service="${esc(s.id)}"><span class="vx-row-title">${esc(s.title)}</span><strong>${formatServicePrice(s)}</strong></button>`).join('')}</div></div>`:''}</div>`;}).join('')}</div></section>`}
 ${experience&&!experience.demo?'':`<section id="vx-clinic-reviews" class="vx-block vx-reviews"><div class="vx-section-heading"><h2>Отзывы <span class="vx-count">${c.isDemo?'560':'Отзывов пока нет'}</span></h2><button class="btn primary" data-action="v-demo-review">Оставить отзыв</button></div><div class="vx-review-score">★ <strong>${v25RatingText(c)}</strong> <span>Оценка по отзывам</span></div><div class="vx-review-tabs">${['Кошелек','Вакцинация','Хирургия','Возрастные животные','Срочные случаи','Пожилые питомцы','Персонал'].map((s,i)=>`<button data-action="vx-review-tab" data-index="${i}" class="${(vx.reviewTab||'2')===String(i)?'active':''}">${s}</button>`).join('')}</div><div class="vx-review-list">${Array.from({length:5},(_,i)=>`<div class="vx-review-row"><aside>Отзыв <span class="vx-green">★ ${v25RatingText(c)}</span><small>14 августа</small></aside><p>Комментарий о качестве приёма, взаимодействии с персоналом и прозрачности стоимости. Отзывы проходят проверку перед публикацией.</p></div>`).join('')}</div></section>
 <section id="vx-clinic-trust" class="vx-block vx-trust"><div class="vx-section-heading"><h2>Доказательство по похожим случаям</h2></div><div class="vx-review-tabs">${['Кошелек','Вакцинация','Хирургия','Возрастные животные','Срочные случаи','Пожилые питомцы','Персонал'].map((s,i)=>`<button data-action="vx-trust-tab" data-index="${i}" class="${(vx.trustTab||'2')===String(i)?'active':''}">${s}</button>`).join('')}</div><div class="vx-trust-body"><div class="vx-gauge"><strong>84</strong><small>Индекс доверия</small></div><div class="vx-trust-bars">${[['Объяснение назначений',54],['Очередь по записи',78],['Прозрачность цены',68],['Прозрачность цены',36],['Прозрачность цены',56]].map(([l,v])=>`<div><strong>${l}</strong><div><span style="width:${v}%"></span></div><small>${v}%</small></div>`).join('')}</div></div><div class="vx-trust-foot"></div></section>`}
 </div>`;
}
function favoritesPage(){const list=clinics.filter(c=>favorites.has(c.id));return `${breadcrumb('Избранное')}<div class="page-title"><div><h1>Ваши избранные клиники</h1><p>Сохранены в этом браузере. Регистрация не требуется.</p></div></div><div class="clinic-grid">${list.length?list.map(clinicCard).join(''):empty('Сохраните клинику на потом','Нажмите на сердечко в карточке клиники. Она появится здесь.',false)}</div>${!list.length?'<div class="center"><a class="btn primary" href="#clinics">Выбрать клинику</a></div>':''}`;}
function mapPage(){return `${breadcrumb('Карта')}<div class="page-title"><div><h1>Клиники на карте</h1><p>Выберите филиал, чтобы увидеть адрес и построить маршрут.</p></div></div><div class="section-head"><a class="text-link" href="#clinics">${svg('arrow')} К списку клиник</a><div class="section-controls">${mapOptions()}</div></div><div class="map-large" id="map-content">${mapMarkup(true)}</div>`;}
function about(){return `${breadcrumb('О сервисе')}<div class="page-title"><h1>Забота без лишних шагов</h1></div><div class="about-copy"><h2>Как записаться через Vetora</h2><p>1. Найдите услугу, врача или клинику.</p><p>2. Сравните стоимость, расположение и доступные даты.</p><p>3. Выберите свободный слот и подтвердите номер телефона.</p><p>4. Получите подтверждение записи в личном кабинете Vetora.</p><p>Поиск доступен без регистрации. Запись оформляется автоматически через агрегатор, без звонка в клинику.</p><h2>Информация об услугах</h2><p>Состав услуг, цены и свободное время показываются в карточках клиник. При бронировании Vetora проверяет выбранные параметры записи. Окончательная стоимость зависит от состава услуги и дополнительных назначений.</p><h2>Личный кабинет</h2><p>Храните данные питомцев, просматривайте записи, документы и уведомления.</p><button class="btn primary" data-action="register">Создать аккаунт</button></div>`;}
const demoPets=[{id:'barney',name:'Барни',type:'Корги',age:'3 года',weight:'12 кг',born:'28.06.2023',sex:'Кобель',fixed:'Да',breed:'Вельш-корги',color:'Рыже-белый',allergy:'Нет',image:'assets/vetora-demo/barney.webp'},{id:'murka',name:'Мурка',type:'Британская кошка',age:'2 года',weight:'4,5 кг',born:'28.06.2024',sex:'Кошка',fixed:'Да',breed:'Британская короткошёрстная',color:'Серый',allergy:'Нет',image:'assets/vetora-demo/murka.webp'},{id:'laki',name:'Лаки',type:'Лабрадор',age:'4 года',weight:'12 кг',born:'01.06.2020',sex:'Кобель',fixed:'Да',breed:'Лабрадор',color:'Палевый',allergy:'Нет',image:'assets/vetora-demo/laki.webp'}];
const demoNotices=[['Клиника подтвердила запись','2 сентября 2026 · Плановый осмотр после операции','message'],['Клиника подтвердила запись','12 августа 2026 · УЗИ мочевого пузыря','message'],['Напоминание о визите','12 августа 2026 · Приём у терапевта','reminder'],['Клиника подтвердила запись','12 августа 2026 · УЗИ мочевого пузыря','message'],['Напоминание о визите','12 августа 2026 · Приём у терапевта','reminder'],['Клиника добавила документ','12 августа 2026 · Результаты обследования Барни','document']];
function authNav(){return state.demoSession?`<div class="auth-shortcuts"><a href="#pets">Данные питомца</a><a href="#notifications">Уведомления <span class="auth-count">1</span></a><button class="btn ghost" data-action="logout">Выйти</button></div>`:'';}
function petsPage(){if(!state.demoSession)return home();return `<section class="auth-page"><div class="section-head"><h1>Данные питомца</h1>${authNav()}</div><div class="auth-columns"><div class="auth-panel"><div class="section-head"><h2>Мои питомцы</h2><button class="btn" data-action="add-pet">Добавить питомца</button></div><div class="auth-pet-list">${demoPets.map(p=>`<a class="auth-pet-row" href="#pet?clinic=${p.id}"><img src="${asset(p.image)}" alt="Фото: ${esc(p.name)}"><span><strong>${esc(p.name)}</strong><em class="auth-pet-status">✓ ${p.sex==='Кошка'?'Стерилизована':'Кастрирован'}</em><small>${esc(p.type)}, ${esc(p.age)}, ${esc(p.weight)} · ${esc(p.born)}</small></span>${p.id==='barney'?'<span class="auth-visit-badge">Приём в клинике (1)</span>':''}${svg('arrow')}</a>`).join('')}</div></div><aside class="auth-panel auth-profile"><img src="${asset('assets/vetora-library/pets.png')}" alt="" width="110" height="110"><h2>Карина</h2><p>Владелец питомцев</p><a href="#notifications">${svg('bell')} Уведомления</a><button class="btn" data-action="account">Мои записи</button><button class="btn ghost" data-action="logout">Выйти</button></aside></div></section>`;}
function petPage(){if(!state.demoSession)return home();const p=demoPets.find(x=>x.id===state.clinic)||demoPets[0];if(!p)return petsPage();return `<section class="auth-page"><a class="text-link" href="#pets">← Назад</a><h1>${esc(p.name)}</h1><div class="auth-columns"><div class="auth-panel auth-pet-profile"><img src="${asset(p.image)}" alt="Фото: ${esc(p.name)}"><h2>${esc(p.name)}</h2><p>${esc(p.type)}, ${esc(p.age)}, ${esc(p.weight)}</p><button class="btn ghost" data-action="remove-pet" data-id="${p.id}">Удалить карточку</button></div><div><div class="auth-panel"><h2>Общие данные</h2><div class="auth-action-list"><button data-action="account">${svg('calendar')}<span><strong>Записи на приём</strong><small>Имеется запись · 28 июня 2026</small></span>${svg('arrow')}</button><button data-action="demo-policy">${svg('check')}<span><strong>Полис <em class="auth-pet-status">✓ Активен</em></strong><small>Pet Protect · действует до 12.05.2027</small></span>${svg('arrow')}</button><button data-action="notifications">${svg('bell')}<span><strong>Напоминания о процедурах</strong><small>2 уведомления</small></span>${svg('arrow')}</button><button data-action="demo-vaccine">${svg('calendar')}<span><strong>Вакцинация</strong><small>Напоминание · 28 июня 2026</small></span>${svg('arrow')}</button><button data-action="medical" data-id="${p.id}">${svg('clipboard')}<span><strong>Медкарта питомца</strong><small>Основные данные</small></span>${svg('arrow')}</button><button data-action="demo-insurance">${svg('check')}<span><strong>Страхование животного</strong><small>Услуги страхования</small></span>${svg('arrow')}</button></div></div><div class="auth-panel"><h2>Документы</h2>${['Договор №6 от 29.09.2022.pdf','Акт об оказанных услугах №6 от 29.09.2022.pdf','Счёт-фактура №6 от 29.09.2022.xls','Счёт на оплату №6 от 29.09.2022.pdf'].map(x=>`<div class="auth-doc">${svg('file')}<span>${x}<small>Документ · 12.09.2022</small></span><button class="btn ghost" data-action="demo-document" aria-label="Документ ${esc(x)}">${svg('download')}</button></div>`).join('')}</div></div></div></section>`;}
function notificationsPage(){if(!state.demoSession)return home();return `<section class="auth-page"><div class="section-head"><h1>Уведомления</h1>${authNav()}</div><div class="auth-tabs"><button class="btn primary" data-action="notice-settings">Настроить уведомления</button><button class="btn" data-action="notice-filter" data-kind="all" aria-pressed="true">Все</button><button class="btn" data-action="notice-filter" data-kind="message" aria-pressed="false">Сообщения</button><button class="btn" data-action="notice-filter" data-kind="document" aria-pressed="false">Документы</button><button class="btn" data-action="notice-filter" data-kind="reminder" aria-pressed="false">Напоминания</button></div><div id="auth-notice-list">${noticeRows('all')}</div></section>`;}
function noticeRows(kind){return demoNotices.filter(x=>kind==='all'||x[2]===kind).map((n,i)=>`<article class="auth-notice"><span class="auth-notice-icon">${svg(n[2]==='message'?'mail':'bell')}</span><div><strong>${n[0]}</strong><small>${n[1]}</small></div>${i===0?'<span class="auth-count">Новое</span>':''}</article>`).join('');}
function medicalDialog(id){const p=demoPets.find(x=>x.id===id)||demoPets[0];openDialog(`<div class="dialog-content auth-medical">${dialogHead('Медкарта питомца')}<p>Кличка питомца</p><div class="auth-medical-field">${esc(p.name)}</div><div class="auth-medical-triple"><label>Вес<div class="auth-medical-field">${esc(p.weight)}</div></label><label>Пол<div class="auth-medical-field">${esc(p.sex)}</div></label><label>Кастрация<div class="auth-medical-field">${esc(p.fixed)}</div></label></div>${[['Порода',p.breed],['Окрас',p.color],['Дата рождения',p.born],['Аллергия',p.allergy]].map(([k,v])=>`<label>${k}<div class="auth-medical-field">${esc(v)}</div></label>`).join('')}<div class="auth-medical-actions"><button class="btn" data-action="edit-medical" data-id="${p.id}">Редактировать</button><button class="btn primary" data-action="close">Закрыть</button></div></div>`);}
function petEditDialog(id=''){const p=demoPets.find(x=>x.id===id);const val=k=>esc(p?.[k]||'');openDialog(`<div class="dialog-content auth-medical">${dialogHead(p?'Редактировать медкарту':'Добавить питомца')}<form id="pet-edit-form" data-id="${id}" class="auth-edit-form"><label>Кличка<input name="name" required maxlength="60" value="${val('name')}" placeholder="Кличка питомца"></label><label>Вид питомца<select name="type"><option value="Собака" ${p?.sex!=='Кошка'?'selected':''}>Собака</option><option value="Кошка" ${p?.sex==='Кошка'?'selected':''}>Кошка</option></select></label><label>Вес<input name="weight" value="${val('weight')}" placeholder="Например, 11,2 кг"></label><label>Пол<select name="sex"><option value="Кобель" ${p?.sex==='Кобель'?'selected':''}>Кобель</option><option value="Сука" ${p?.sex==='Сука'?'selected':''}>Сука</option><option value="Кошка" ${p?.sex==='Кошка'?'selected':''}>Кошка</option><option value="Кот" ${p?.sex==='Кот'?'selected':''}>Кот</option></select></label><label>Кастрация/стерилизация<select name="fixed"><option ${p?.fixed==='Да'?'selected':''}>Да</option><option ${p?.fixed==='Нет'?'selected':''}>Нет</option></select></label><label>Порода<input name="breed" value="${val('breed')}" placeholder="Порода"></label><label>Окрас<input name="color" value="${val('color')}" placeholder="Окрас"></label><label>Дата рождения<input name="born" value="${val('born')}" placeholder="ДД.ММ.ГГГГ"></label><label>Аллергия<input name="allergy" value="${val('allergy')}" placeholder="Нет / описание"></label><div class="auth-medical-actions"><button class="btn" type="button" data-action="close">Отмена</button><button class="btn primary" type="submit">Сохранить</button></div></form></div>`);}
function render(){
 if(experience)document.body.dataset.vetoraMode=experience.mode;
 renderHeader();renderFooter();$('#main').innerHTML=(experience?.unavailable?'<p class="vetora-catalog-error" role="alert">Каталог временно недоступен. <a href="/">Повторить загрузку</a></p>':'')+({home,search:searchResultsPage,clinics:clinicListPage,services:servicesPage,doctors:doctorsPage,clinic:clinicDetail,favorites:favoritesPage,map:mapPage,about,pets:petsPage,pet:petPage,notifications:notificationsPage}[state.page]||home)();if(state.page==='clinics')updateClinics();document.title='Vetora — '+({home:'ветеринарная помощь рядом',search:'поиск ветеринарной помощи',clinics:'выбрать клинику',services:'услуги и цены',doctors:'специалисты',clinic:clinics.find(c=>c.id===state.clinic)?.name||'клиника',favorites:'избранное',map:'клиники на карте',about:'как записаться',pets:'мои питомцы',pet:'карточка питомца',notifications:'уведомления'}[state.page]);}
function closeDialogIfOpen(){if($('#dialog').open)closeDialog();}
function toast(text){clearTimeout(toastTimer);$('#toast').textContent=text;$('#toast').classList.add('visible');toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),2600);}
function openDialog(html,returnFocus=document.activeElement){const d=$('#dialog');if(!d.open)trigger=returnFocus;d.classList.remove('booking-form-dialog','booking-success-dialog','booking-side-dialog','booking-with-detail');d.innerHTML=html;document.body.classList.add('modal-open');if(!d.open)d.showModal();setTimeout(()=>{const f=d.querySelector('[autofocus]')||d.querySelector('.close');f?.focus();},0);}
function closeDialog(){const d=$('#dialog');if(experience&&!d.open)return;if(experience?.demo)pendingBooking=null;d.close();d.classList.remove('booking-form-dialog','booking-success-dialog','booking-side-dialog','booking-with-detail');document.body.classList.remove('modal-open');if(trigger?.isConnected)trigger.focus({preventScroll:true});else $('#main').focus({preventScroll:true});trigger=null;}
const dialogHead=title=>`<div class="dialog-head"><h2 id="dialog-title">${title}</h2><button class="close" data-action="close" aria-label="Закрыть окно">${svg('close')}</button></div>`;
function regionDialog(){openDialog(`<div class="dialog-content">${dialogHead('Где искать помощь?')}<p>Выберите город, регион или административный округ Москвы.</p><div class="region-options">${regionOptions.map(([id,label])=>`<button class="btn white" data-action="set-region" data-region="${esc(id)}" ${state.region===id?'aria-current="true"':''}>${esc(label)}${state.region===id?svg('check'):svg('arrow')}</button>`).join('')}</div></div>`);}
function auth(mode='login'){if(connected){showGuestStatus();return;}openDialog(`<div class="auth-visual"><img src="${asset('assets/auth-pets-generated.png')}" alt="">${brand()}</div><div class="dialog-content">${dialogHead(mode==='register'?'Зарегистрироваться':'Рады вас видеть')}<p>${mode==='register'?'Питомцы, клиники и записи — в одном месте.':'Войдите, чтобы видеть своих питомцев и записи.'}</p><div class="info-panel">Для входа: телефон <strong>+7 (999) 123-45-67</strong>, код <strong>000000</strong>. SMS не отправляется.</div><form id="auth-form" data-mode="${mode}" novalidate>${mode==='register'?'<label for="auth-name">Как к вам обращаться</label><input id="auth-name" name="name" autocomplete="off" maxlength="60" placeholder="Например, Анна">':''}<label for="auth-phone">Номер телефона</label><input id="auth-phone" name="phone" type="tel" inputmode="tel" autocomplete="off" placeholder="+7 (999) 123-45-67" aria-describedby="auth-error" autofocus required><div class="error" id="auth-error" role="alert"></div><button class="btn primary wide" type="submit">Продолжить ${svg('arrow')}</button></form><button class="dialog-switch" data-action="${mode==='register'?'login':'register'}">${mode==='register'?'Уже есть аккаунт? Войти':'Нет аккаунта? Зарегистрироваться'}</button></div>`);}
function demoCode(mode){$('#dialog').innerHTML=`<div class="dialog-content">${dialogHead('Проверка кода')}<p>Введите код <strong>000000</strong>, чтобы продолжить.</p><form id="code-form" data-mode="${mode}" novalidate><label for="auth-code">Код подтверждения</label><input id="auth-code" type="text" inputmode="numeric" autocomplete="off" pattern="[0-9]{6}" maxlength="6" placeholder="000000" aria-describedby="code-error" required><div id="code-error" class="error" role="alert"></div><button class="btn primary wide" type="submit">${mode==='register'?'Продолжить':'Войти'}</button></form><button class="dialog-switch" data-action="${mode==='register'?'register':'login'}">Вернуться к номеру</button></div>`;$('#auth-code').focus();}
function bookingDateLabel(v){return /^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.split('-').reverse().join('.'):v||'Дата не указана';}
function bookingStatus(a){if(a.status==='cancelled')return ['Запись отменена','cancelled'];if(a.status==='confirmed'&&new Date(a.date+'T'+a.time)<new Date())return ['Приём завершён','finished'];if(a.status==='confirmed')return ['Подтверждена',''];return ['Ожидает подтверждения',''];}
function bookingService(a,c){return c?.services.find(s=>s.id===a.serviceId)||null;}
function bookingDetail(a){
 const c=clinics.find(c=>c.id===a.clinicId),s=bookingService(a,c),d=doctors.find(x=>x.id===a.doctorId&&x.clinicId===a.clinicId),status=bookingStatus(a);
 return `<section class="booking-sheet-detail" aria-label="Детали записи">
  <div class="booking-detail-header"><div><strong>${esc(s?.title||a.serviceTitle||'Приём у специалиста')}</strong><small>${esc(bookingDateLabel(a.date))} · ${esc(a.time)}</small></div><button class="close" data-action="booking-back" aria-label="Вернуться к списку">${svg('close')}</button></div>
  <div class="booking-detail-identity">${c?.image?`<img src="${esc(asset(c.image))}" alt="Фото клиники" loading="lazy">`:''}<div><strong>${esc(c?.name||a.clinicName||'Клиника')}</strong><div class="booking-detail-meta"><span class="booking-detail-pill">${esc(bookingDateLabel(a.date))}</span><span class="booking-detail-pill">${esc(a.time)}</span></div>${c?.phone?`<div class="booking-detail-line">${esc(c.phone)}</div>`:''}<div class="booking-detail-line">${esc(c?.address||a.clinicAddress||'')}</div></div></div>
  ${d?`<div class="booking-detail-identity"><img src="${esc(asset(d.image))}" alt="Фото врача" loading="lazy"><div><strong>${esc(d.name)}</strong><small>${esc(d.title||'Ветеринарный врач')}</small><div class="booking-detail-meta"><span class="booking-detail-pill">В клинике · ${esc(s?formatServicePrice(s):'Стоимость уточняется')}</span></div></div></div>`:''}
  <div class="booking-detail-fields"><label>Питомец<div class="booking-detail-value">${esc(a.pet)}</div></label><label>Услуга<div class="booking-detail-value">${esc(s?.title||a.serviceTitle||'Консультация')}</div></label><div class="booking-detail-value">${esc(s?('В клинике · '+formatServicePrice(s)):(a.price||'Стоимость уточняется'))}</div><div class="booking-detail-pair"><label>Дата начала приёма<div class="booking-detail-value">${esc(bookingDateLabel(a.date))}</div></label><label>Время<div class="booking-detail-value">${esc(a.time)}</div></label></div></div>
  <div class="booking-detail-prep"><span>Подготовка</span><div>Возьмите ветеринарный паспорт и результаты предыдущих обследований, если они есть.</div></div>
  <div class="booking-detail-prep"><span>Статус</span><div>${status[0]}</div></div>
  ${a.status==='cancelled'?'':`<button class="btn booking-detail-cancel" data-action="remove-appointment" data-id="${esc(a.id)}">Отменить запись</button>`}
 </section>`;
}
function account(petId='',selectedId=''){
 bookingPanelPetId=petId;bookingPanelSelectedId=selectedId;
 const p=demoPets.find(x=>x.id===petId);
 const sorted=appointments.filter(a=>!p||a.petId===p.id||a.pet===p.name).sort((a,b)=>(b.date+'T'+b.time).localeCompare(a.date+'T'+a.time));
 const selected=sorted.find(a=>a.id===selectedId);
 const cards=sorted.map(a=>{const c=clinics.find(c=>c.id===a.clinicId),s=bookingService(a,c),status=bookingStatus(a);
 return `<button type="button" class="booking-entry" data-action="booking-view" data-id="${esc(a.id)}" aria-current="${selected?.id===a.id?'true':'false'}"><span class="booking-entry-icon">${svg('calendar')}</span><span class="booking-entry-copy"><strong>${esc(s?.title||a.serviceTitle||'Приём у специалиста')}</strong><small>${esc(c?.name||a.clinicName||'Клиника')}</small><small>${esc(bookingDateLabel(a.date))} · ${esc(a.time)}</small></span><span class="booking-entry-status ${status[1]}">${status[0]}</span></button>`;}).join('');
 openDialog(`<div class="booking-sheet"><div class="booking-sheet-head"><h2 id="dialog-title">Запись на приём</h2><button class="close" data-action="close" aria-label="Закрыть окно">${svg('close')}</button></div><div class="booking-sheet-body"><div class="booking-sheet-list">${sorted.length?cards:`<div class="booking-sheet-empty">У ${p?esc(p.name):'вас'} пока нет записей на приём.</div>`}</div>${selected?bookingDetail(selected):''}</div><div class="booking-sheet-footer"><button class="btn primary" data-action="close">Закрыть</button></div></div>`);
 $('#dialog').classList.add('booking-side-dialog');if(selected)$('#dialog').classList.add('booking-with-detail');
}
function doctorDialog(id,returnFocus){
 const d=doctors.find(d=>d.id===id);
 const c=d&&v24ClinicFor(d);
 if(!c)return;
 if(profilesWithSchedule){showDoctorProfile(d,c,returnFocus);return;}
 openDialog(`<div class="dialog-content doctor-dialog">${dialogHead(esc(d.name))}<div class="doctor-dialog-identity"><img class="doctor-portrait" src="${esc(asset(d.image))}" alt="Портрет врача" width="104" height="104"><div class="doctor-dialog-profile"><h3>${esc(d.title)}</h3>${doctorSpecialties(d)}<p>Стаж: ${yearsOfExperience(d.experience)}</p></div></div><div class="doctor-dialog-bio"><h3>Направления работы</h3><p>${esc(d.description)}</p></div><a class="btn white wide" href="${clinicHref(c)}">${esc(c.name)}</a><button class="btn primary wide" data-action="v-doctor-book" data-id="${d.id}">Выбрать время ${svg('arrow')}</button></div>`);}
function showDoctorProfile(doctor,clinic,returnFocus){
 const services=doctorServices(doctor,clinic);
 const preferred=services.find(service=>service.id===state.service)||v24ServiceFor(doctor,clinic);
 const current=preferred&&availableVisitSlots(clinic,preferred.id,'',doctor.id).length
  ?preferred:services.find(service=>availableVisitSlots(clinic,service.id,'',doctor.id).length)||preferred;
 openDialog(`<div class="dialog-content doctor-dialog" data-doctor-profile="${esc(doctor.id)}">
  ${dialogHead(esc(doctor.name))}
  <div class="doctor-dialog-identity"><img class="doctor-portrait" src="${esc(asset(doctor.image))}" alt="" width="104" height="104"><div class="doctor-dialog-profile"><h3>${esc(doctor.title)}</h3>${fictionalDoctorLabel(doctor)}${doctorSpecialties(doctor)}<p>Стаж: ${yearsOfExperience(doctor.experience)}</p></div></div>
  <p class="doctor-profile-location"><a href="${clinicHref(clinic)}">${esc(clinic.name)}</a><span>${esc(clinic.address)}</span></p>
  ${doctor.description?`<p>${esc(doctor.description)}</p>`:''}
  ${clinic.listingOnly?'':`<section class="doctor-profile-schedule" aria-labelledby="doctor-profile-schedule-title">
   <h3 id="doctor-profile-schedule-title">Свободные окна</h3>
   ${services.length?`<label for="doctor-profile-service">Услуга<select id="doctor-profile-service">${opts(services.map(service=>[service.id,service.title]),current?.id)}</select></label>
     <p class="doctor-profile-price" aria-live="polite"></p>
     <div class="doctor-profile-dates" role="group" aria-label="Дата приёма"></div>
     <div class="doctor-profile-times" aria-live="polite"></div>`:'<p>Запись к этому врачу сейчас недоступна.</p>'}
  </section>`}
 </div>`,returnFocus);
 if(current&&!clinic.listingOnly)renderDoctorProfileSchedule($('[data-doctor-profile]'),doctor,clinic);
}

function renderDoctorProfileSchedule(profile,doctor,clinic,requestedDate='',keepEmptyDate=false){
 const service=doctorServices(doctor,clinic).find(item=>item.id===$('#doctor-profile-service',profile).value);
 const dates=doctorSlotsByDate(doctor,clinic,service);
 const nearest=[...dates].find(([,slots])=>slots.length)?.[0];
 const selected=dates.has(requestedDate)&&(keepEmptyDate||dates.get(requestedDate).length)?requestedDate:nearest||isoDay(0);
 profile.dataset.selectedDate=selected;
 $('.doctor-profile-price',profile).textContent=service?'Справочная цена · '+formatServicePrice(service):'';
 $('.doctor-profile-dates',profile).innerHTML=[...dates].map(([date,slots])=>{
  const weekday=new Date(date+'T12:00:00');
  const label=weekday.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
  return `<button type="button" data-action="doctor-profile-date" data-date="${date}" data-available="${slots.length>0}" aria-label="${esc(label)}, свободных окон: ${slots.length}" aria-pressed="${date===selected}"><small>${weekdays[weekday.getDay()]}</small><span>${weekday.getDate()}</span></button>`;
 }).join('');
 const slots=dates.get(selected)||[];
 $('.doctor-profile-times',profile).innerHTML=slots.length?slots.map(slot=>
  `<button type="button" data-action="doctor-profile-slot" data-date="${slot.localDate}" data-time="${slot.localTime}" data-slot-id="${esc(slot.id)}">${slot.localTime}</button>`
 ).join(''):'<p>На выбранную дату нет свободных окон.</p>';
}

function doctorProfileInteraction(button,action){
 const profile=button.closest('[data-doctor-profile]');
 const doctor=doctors.find(item=>item.id===profile?.dataset.doctorProfile);
 const clinic=doctor&&v24ClinicFor(doctor);
 if(!clinic||clinic.listingOnly)return;
 const date=button.dataset.date;
 if(action==='doctor-profile-date'){
  renderDoctorProfileSchedule(profile,doctor,clinic,date,true);
  $$('[data-action="doctor-profile-date"]',profile).find(item=>item.dataset.date===date)?.focus({preventScroll:true});
  return;
 }
 const serviceId=$('#doctor-profile-service',profile).value;
 const slot=availableVisitSlots(clinic,serviceId,date,doctor.id).find(item=>item.id===button.dataset.slotId);
 if(!slot){renderDoctorProfileSchedule(profile,doctor,clinic,date);toast('Время уже недоступно');return;}
 book(clinic.id,serviceId,doctor.id,slot.localDate,slot.localTime,slot.id);
}
const guestReceiptKey = 'vetora-web-guest-receipt';
const guestReceiptLimit = 5;
const guestReceiptLifetime = 30 * 24 * 60 * 60 * 1000;
const guestContextMinimumAge = 1100;
const guestLabels = {
 PENDING_CONFIRMATION:'Клиника ещё не подтвердила заявку', CONFIRMED:'Запись подтверждена клиникой',
 REJECTED:'Клиника отклонила заявку', CANCELLED:'Запись отменена', EXPIRED:'Срок заявки истёк',
 UNKNOWN:'Статус пока недоступен',
};
const guestStatusReceipts = new WeakMap();
let guestDraft;
let guestSubmissionInFlight = false;
const guestSpecies = [['DOG','Собака'],['CAT','Кошка'],['OTHER','Другой']];

function readGuestReceipts(){
 const saved=JSON.parse(sessionStorage.getItem(guestReceiptKey)||'null');
 // Previous versions stored a single receipt under the same key.
 return (Array.isArray(saved)?saved:[saved]).filter(receipt=>
  /^gbr_[A-Za-z0-9_-]{43}$/.test(receipt?.receiptToken)&&typeof receipt.slotId==='string'&&
  Number.isFinite(receipt.expiresAt)&&receipt.expiresAt>Date.now());
}
function guestReceiptsForDisplay(){
 try{return readGuestReceipts();}catch{return [];}
}
function saveGuestReceipt(receipt){
 const receipts=readGuestReceipts();
 const index=receipts.findIndex(item=>item.receiptToken===receipt.receiptToken);
 if(index>=0)receipts[index]=receipt;
 else{
  if(receipts.length>=guestReceiptLimit)throw new Error('GUEST_RECEIPT_LIMIT');
  receipts.unshift(receipt);
 }
 sessionStorage.setItem(guestReceiptKey,JSON.stringify(receipts));
}
function removeGuestReceipt(receipt){
 const receipts=readGuestReceipts().filter(item=>item.receiptToken!==receipt.receiptToken);
 sessionStorage.setItem(guestReceiptKey,JSON.stringify(receipts));
}
function guestReceiptLabel(receipt){
 const clinic=clinics.find(item=>item.id===receipt.locationId);
 const label=clinic?.services.find(item=>item.id===receipt.serviceId)?.title||clinic?.name||'Заявка на приём';
 return receipt.localDate?label+' · '+bookingDateLabel(receipt.localDate)+' '+receipt.localTime:label;
}
function guestFormField(label,value){
 return `<div><dt>${esc(label)}</dt><dd class="booking-fixed-field">${esc(value)}</dd></div>`;
}
function showGuestBooking(clinic,service,slot,doctor){
 if(guestSubmissionInFlight){showGuestStatus('Заявка отправляется. Дождитесь ответа перед следующей записью.');return;}
 const receipts=guestReceiptsForDisplay();
 const previous=receipts.find(item=>item.slotId===slot.id&&!['REJECTED','CANCELLED','EXPIRED'].includes(item.status));
 if(previous){showGuestStatus(undefined,previous.slotId);return;}
 if(receipts.length>=guestReceiptLimit){showGuestStatus('В этой вкладке достигнут предел хранения заявок.');return;}
 guestDraft={clinic,service,slot};
 openDialog(`<div class="dialog-content booking-form-content">${dialogHead('Забронировать дату приёма')}
 <form id="guest-booking-form">
 <dl class="guest-booking-fields booking-form-row">
  ${guestFormField('Клиника',clinic.name)}${guestFormField('Адрес',clinic.address)}
  ${doctor?guestFormField('Врач',doctor.name):''}
 </dl>
 <div class="booking-form-grid booking-form-row">
  <div><label for="guest-fullname">ФИО <span class="booking-required" aria-hidden="true">*</span></label><input id="guest-fullname" name="contactName" autocomplete="name" maxlength="80" required></div>
  <div><label for="guest-phone">Телефон <span class="booking-required" aria-hidden="true">*</span></label><input id="guest-phone" name="contactPhone" type="tel" autocomplete="tel" placeholder="+79991234567" pattern="[+][1-9][0-9]{7,14}" required></div>
 </div>
 <div class="booking-form-grid booking-form-row">
  <div><label for="guest-pet">Кличка питомца <span class="booking-required" aria-hidden="true">*</span></label><input id="guest-pet" name="petName" maxlength="80" required></div>
  <div><label for="guest-species">Вид питомца <span class="booking-required" aria-hidden="true">*</span></label><select id="guest-species" name="petSpecies" required><option value="">Выберите вид</option>${opts(guestSpecies.filter(([id])=>service.species==null||service.species.includes(id)),'')}</select></div>
 </div>
 <dl class="guest-booking-fields booking-form-row">
  ${guestFormField('Услуга',service.title)}${guestFormField('Формат и стоимость','В клинике · '+formatServicePrice(service))}
 </dl>
 <dl class="guest-booking-fields booking-form-grid booking-form-row">
  ${guestFormField('Дата начала приёма',bookingDateLabel(slot.localDate))}${guestFormField('Время',slot.localTime)}
 </dl>
 <div class="vx-connected-consents">
  <label><input type="checkbox" required> Я ознакомлен с условиями подачи заявки</label>
  <label><input type="checkbox" required> Согласен на обработку контактных данных для этой заявки и передачу выбранной клинике</label>
 </div>
 <p role="status" data-guest-message></p>
 <div class="booking-submit-actions">
  <button class="btn booking-cancel" type="button" data-action="close">Отменить</button>
  <button class="btn primary" type="submit">Отправить заявку</button>
 </div>
 <p class="booking-form-note">Цена справочная. Статус заявки можно проверить в этой вкладке.</p>
 </form></div>`);
 $('#dialog').classList.add('booking-form-dialog');
}

function guestFormIsOpen(form){
 return form.isConnected&&form.closest('dialog')?.open;
}

async function submitGuestBooking(form){
 const draft=guestDraft;
 if(!draft||guestSubmissionInFlight)return;
 const {clinic,service,slot}=draft;
 const message=form.querySelector('[data-guest-message]');
 const button=form.querySelector('button[type=submit]');
 const values=Object.fromEntries(new FormData(form));
 values.contactName=values.contactName.trim();
 values.petName=values.petName.trim();
 if(!values.contactName||!values.petName){message.textContent='Укажите ФИО и кличку питомца.';return;}
 guestSubmissionInFlight=true;
 button.disabled=true;
 let attempted=false;
 let receipt;
 try{
  let receipts;
  try{receipts=readGuestReceipts();}catch{throw new Error('GUEST_RECEIPT_STORAGE');}
  if(receipts.length>=guestReceiptLimit)throw new Error('GUEST_RECEIPT_LIMIT');
  message.textContent='Проверяем свободное время…';
  await experience.recheck(clinic,service,slot,values.petSpecies);
  if(!guestFormIsOpen(form))return;
  const context={clinicId:clinic.clinicId,locationId:clinic.id,serviceId:service.id};
  const result=await experience.guest('booking-contexts',context);
  if(!/^gbr_[A-Za-z0-9_-]{43}$/.test(result.receiptToken)||!result.idempotencyKey||!(Date.parse(result.expiresAt)>Date.now())){
   throw new Error('INVALID_RECEIPT');
  }
  // The guest API rejects writes during the first second after creating a context.
  await new Promise(resolve=>setTimeout(resolve,guestContextMinimumAge));
  if(!guestFormIsOpen(form))return;
  receipt={
   receiptToken:result.receiptToken,slotId:slot.id,locationId:clinic.id,serviceId:service.id,
   localDate:slot.localDate,localTime:slot.localTime,expiresAt:Date.now()+guestReceiptLifetime,
  };
  try{saveGuestReceipt(receipt);}catch(error){
   if(error.message==='GUEST_RECEIPT_LIMIT')throw error;
   throw new Error('GUEST_RECEIPT_STORAGE');
  }
  const command={...context,...values,slotId:slot.id,expectedSlotVersion:slot.expectedVersion,
   termsVersion:'GUEST_BOOKING_V1',termsAcknowledged:true,privacyAcknowledged:true};
  attempted=true;
  const created=await experience.guest('booking-holds',command,result);
  if(created.booking?.slotId!==slot.id||!guestLabels[created.booking.status])throw new Error('INVALID_BOOKING_RESULT');
  const expiresAt=Date.parse(created.receiptExpiresAt);
  saveGuestReceipt({...receipt,expiresAt:Number.isFinite(expiresAt)?expiresAt:receipt.expiresAt,status:created.booking.status});
  if(guestFormIsOpen(form))showGuestStatus(guestLabels[created.booking.status],receipt.slotId);
 }catch(error){
  const ambiguous=attempted&&(!error.status||error.status===425||error.status>=500||
   ['GUEST_ALREADY_SUBMITTED','IDEMPOTENCY_CONFLICT','IDEMPOTENCY_PAYLOAD_CONFLICT'].includes(error.message));
  if(ambiguous){
   if(guestFormIsOpen(form))showGuestStatus('Ответ не получен. Проверьте статус этой заявки.',receipt.slotId);
   return;
  }
  if(attempted){try{removeGuestReceipt(receipt);}catch{}}
  const conflict=error.status===409||['SLOT_CHANGED','PRICE_CHANGED','SPECIES_CHANGED'].includes(error.message);
  message.textContent=conflict?'Время или цена изменились. Вернитесь в карточку и выберите окно заново.'
   :error.status===429?'Слишком много запросов. Повторите позже.'
   :error.message==='GUEST_RECEIPT_LIMIT'?'В этой вкладке достигнут предел хранения заявок.'
   :error.message==='GUEST_RECEIPT_STORAGE'?'Разрешите хранение данных сайта, чтобы сохранить доступ к заявке.'
   :'Не удалось отправить заявку. Проверьте соединение и повторите.';
  if(conflict){button.disabled=true;return;}
 }finally{
  guestSubmissionInFlight=false;
 }
 button.disabled=false;
}

function guestReceiptMessage(receipt){
 const previous=guestLabels[receipt?.status];
 return previous?'Последний полученный статус · '+previous:'Нажмите, чтобы получить текущий статус заявки.';
}

function showGuestStatus(initialMessage,slotId){
 const receipts=guestReceiptsForDisplay();
 const selected=receipts.find(receipt=>receipt.slotId===slotId)||receipts[0];
 openDialog(`<div class="dialog-content booking-success-content">${dialogHead('Статус заявки')}
 <form id="guest-status-form" class="guest-status-form">
 ${receipts.length?`<label for="guest-receipt">Заявка<select id="guest-receipt">${opts(receipts.map((receipt,index)=>[String(index),guestReceiptLabel(receipt)]),String(receipts.indexOf(selected)))}</select></label>`:''}
 <p role="status" data-guest-message>${esc(initialMessage||(selected?guestReceiptMessage(selected):'В этой вкладке нет действующих заявок.'))}</p>
 <dl class="guest-visit-summary" hidden></dl>
 ${selected?'<button class="btn primary" type="submit">Проверить статус</button>':''}</form></div>`);
 const form=$('#guest-status-form');
 guestStatusReceipts.set(form,receipts);
 $('#dialog').classList.add('booking-success-dialog');
 if(selected&&!initialMessage)void refreshGuestStatus(form);
}
async function refreshGuestStatus(form){
 const button=form.querySelector('button[type=submit]');
 const select=$('#guest-receipt',form);
 const message=$('[data-guest-message]',form);
 const summary=$('.guest-visit-summary',form);
 const receipts=guestStatusReceipts.get(form);
 const receipt=receipts?.[Number(select?.value)];
 if(!button||button.disabled||!receipt||!guestFormIsOpen(form))return;
 select.disabled=button.disabled=true;
 message.textContent='Запрашиваем статус заявки…';
 try{
  const status=await experience.guestStatus(receipt,Object.keys(guestLabels));
  if(!guestFormIsOpen(form))return;
  message.textContent=guestLabels[status.status];
  const time=new Intl.DateTimeFormat('ru-RU',{dateStyle:'long',timeStyle:'short',timeZone:status.timezone});
  const visit=[['Клиника',status.clinicName],['Адрес',status.address],['Услуга',status.serviceName],['Дата и время',time.format(new Date(status.startsAt))]];
  summary.innerHTML=visit.map(([label,value])=>`<dt>${label}</dt><dd>${esc(value)}</dd>`).join('');
  summary.hidden=false;
  const updated={...receipt,status:status.status,expiresAt:Date.parse(status.receiptExpiresAt)};
  receipts[Number(select.value)]=updated;
  try{saveGuestReceipt(updated);}catch{}
 }catch(error){
  if(!guestFormIsOpen(form))return;
  summary.hidden=true;
  message.textContent=error.status===404?'Запись по этой заявке пока недоступна.':'Не удалось проверить статус. Повторите позже.';
 }finally{
  select.disabled=button.disabled=false;
 }
}

function book(id,serviceId='',doctorId='',slotDate='',slotTime='',slotId=''){
 if(connected){
  const clinic=clinics.find(item=>item.id===id);
  if(!clinic||clinic.listingOnly)return;
  const service=clinic.services.find(item=>item.id===serviceId);
  const slot=experience.slots(clinic,serviceId,slotDate,doctorId).find(item=>item.localTime===slotTime&&(!slotId||item.id===slotId));
  if(service&&slot)showGuestBooking(clinic,service,slot,doctors.find(doctor=>doctor.id===doctorId));
  else if(clinic)route('clinic',{clinic:id,service:serviceId});
  return;
 }
 if(!state.demoSession){pendingBooking={id,serviceId,doctorId,slotDate,slotTime};auth('login');return;}
 const c=clinics.find(c=>c.id===id);if(!c)return;
 const doc=doctors.find(d=>d.id===doctorId&&d.clinicId===id);
 const services=experience?.demo&&doc?doctorServices(doc,c):c.services;
 const service=services.find(s=>s.id===serviceId)||services[0],selectedPet=demoPets.find(p=>p.id===state.homePet)||demoPets[0];
 openDialog(`<div class="dialog-content booking-form-content">${dialogHead('Забронировать дату приёма')}
 <form id="booking-form" data-clinic="${esc(c.id)}" data-doctor="${esc(doc?.id||'')}" data-slot-date="${esc(slotDate)}" data-slot-time="${esc(slotTime)}" novalidate>
 <div class="booking-form-row"><label>Клиника</label><div class="booking-fixed-field">${esc(c.name)}</div></div>
 <div class="booking-form-row"><label>Адрес</label><div class="booking-fixed-field">${esc(c.address)}</div></div>${experience?.demo&&doc?`<div class="booking-form-row"><label>Врач</label><div id="booking-doctor" class="booking-fixed-field">${esc(doc.name)}</div></div>`:''}
 <div class="booking-form-grid booking-form-row"><div><label for="booking-fullname">ФИО <span class="booking-required">*</span></label><input id="booking-fullname" name="fullName" type="text" autocomplete="name" maxlength="120" placeholder="Фамилия Имя Отчество" required></div><div><label for="booking-phone">Телефон <span class="booking-required">*</span></label><input id="booking-phone" name="phone" type="tel" value="+7 (999) 123-45-67" readonly required></div></div>
 <div class="booking-form-row"><label for="booking-pet">Питомец <span class="booking-required">*</span></label><select id="booking-pet" name="pet" required>${demoPets.map(p=>`<option value="${esc(p.id)}" ${selectedPet?.id===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></div>
 <div class="booking-form-row"><label for="booking-service">Услуга <span class="booking-required">*</span></label><select id="booking-service" name="service" required>${services.map(s=>`<option value="${esc(s.id)}" ${service?.id===s.id?'selected':''}>${esc(s.title)}</option>`).join('')}</select></div>
 <div class="booking-form-row"><label for="booking-place">Формат и стоимость</label><select id="booking-place" name="place" required><option value="clinic">В клинике · ${service?formatServicePrice(service):'Стоимость уточняется'}</option></select></div>
 <div class="booking-form-grid booking-form-row"><div><label for="booking-date">Дата начала приёма <span class="booking-required">*</span></label><input id="booking-date" name="date" type="date" required></div><div><label for="booking-time">Время <span class="booking-required">*</span></label><select id="booking-time" name="time" required><option value="">Выберите время</option></select></div></div>
 <div id="booking-error" class="error" role="alert" aria-live="polite"></div>
 <div class="booking-submit-actions"><button class="btn booking-cancel" type="button" data-action="close">Отменить</button><button class="btn primary" type="submit">Отправить заявку</button></div>
 <p class="booking-form-note">${experience?'Заявка сохранится в этой вкладке.':'Заявка передаётся через Vetora. Статус записи будет доступен в карточке питомца.'}</p>
 </form></div>`);
 $('#dialog').classList.add('booking-form-dialog');
 const date=$('#booking-date');
 if(date){date.min=isoDay(0);date.max=isoDay(maxDay);date.value=slotDate||isoDay(0);}
 refreshBookingTimes(c.id,slotTime);
}
function refreshBookingTimes(clinicId,selected=''){const c=clinics.find(x=>x.id===clinicId),date=$('#booking-date')?.value,target=$('#booking-time'),form=$('#booking-form');if(!c||!target)return;const day=date?Math.round((new Date(date+'T12:00:00')-formDay(0))/86400000):-1;const times=day>=0&&day<=maxDay?demoSlots(c,day,$('#booking-service')?.value,form?.dataset.doctor):[];if(!experience&&selected&&date===form?.dataset.slotDate&&selected===form?.dataset.slotTime&&!times.includes(selected))times.push(selected);times.sort();target.innerHTML='<option value="">Выберите время</option>'+times.map(t=>`<option value="${t}" ${t===selected?'selected':''}>${t}</option>`).join('');target.disabled=!times.length;}
function refreshDemoBookingViews(){
 if(state.page==='doctors'){
  $$('.v24-doctor-card').forEach(card=>{
   const doctor=doctors.find(item=>item.id===card.dataset.v24Doctor);
   if(!doctor)return;
   const view=document.createElement('template');
   view.innerHTML=v24DoctorCard(doctor);
   const times=$('.v24-doctor-times',card);
   if(trigger&&times.contains(trigger))trigger=$('[data-doctor-profile-trigger]:not(.doctor-profile-photo)',card);
   times.replaceWith($('.v24-doctor-times',view.content));
  });
 }else if(state.page==='clinic'){
  vRefreshClinicBooking();
  $$('[data-doctor-profile-card]',$('#main')).forEach(card=>{
   const doctor=doctors.find(item=>item.id===card.dataset.doctorProfileCard);
   const time=doctor&&firstDoctorSlot(doctor,v24ClinicFor(doctor));
   $('[data-doctor-next-time]',card).textContent='Ближайшее время: '+(time?doctorSlotLabel(time):'нет свободных окон');
  });
 }else if(state.page==='clinics')updateClinics();
}
function bookingSuccess(record){
 const c=clinics.find(x=>x.id===record.clinicId),s=bookingService(record,c);
 openDialog(`<div class="dialog-content booking-success-content">${dialogHead(experience?'Заявка сохранена в этой вкладке':'Приём успешно зарегистрирован')}<div class="booking-success-message">${experience?'Вы выбрали услугу':'Ваша запись на'} ${esc(s?.title||record.serviceTitle||'приём')}${experience?'':' зарегистрирована'}:<div><strong>${esc(bookingDateLabel(record.date))} · ${esc(record.time)}</strong></div>Проверить статус можно в разделе «Данные питомца» — <a href="#pet?clinic=${esc(record.petId||'barney')}" data-action="booking-success-open" data-id="${esc(record.id)}">Записи на приём</a>.</div><div class="booking-success-actions"><button class="btn primary" data-action="close">Закрыть</button></div></div>`);
 $('#dialog').classList.add('booking-success-dialog');
}
function reset(){route(state.page==='home'?'home':state.page,{q:'',category:'all',area:'all',network:'all',sort:'default',service:''});}
function updateQuery(value,inputId){state.q=value;if(state.page==='clinics'){const focused=document.activeElement?.id;const cursor=document.activeElement?.selectionStart??value.length;dirUI.page=1;updateClinics();const next=document.getElementById(focused);if(next){next.focus({preventScroll:true});try{next.setSelectionRange(cursor,cursor);}catch{}}}else{const input=$('#'+inputId),pos=input.selectionStart;$('#main').innerHTML=state.page==='services'?servicesPage():doctorsPage();const next=$('#'+inputId);next.focus();next.setSelectionRange(pos,pos);}const p=new URLSearchParams(location.hash.split('?')[1]||'');if(value)p.set('q',value);else p.delete('q');history.replaceState(null,'','#'+state.page+(p.size?'?'+p:''));}
document.addEventListener('click',e=>{const skip=e.target.closest('.skip');if(skip){e.preventDefault();$('#main').focus({preventScroll:true});$('#main').scrollIntoView();return;}const link=e.target.closest('a[href^="#"]:not([data-action])');if(link){const href=link.getAttribute('href');if(/^#(home|clinics|doctors|services|favorites|map|about|clinic)(?:\?|$)/.test(href)&&state.region!=='all'&&!new URLSearchParams(href.split('?')[1]||'').has('region')){e.preventDefault();location.hash=href+(href.includes('?')?'&':'?')+'region='+encodeURIComponent(state.region);return;}}const suggestion=e.target.closest('[data-suggest-kind]');if(suggestion){e.preventDefault();selectSuggestion(suggestion);return;}
 const chosenArea=e.target.closest('[data-area-select]');if(chosenArea){e.preventDefault();setSearchArea(chosenArea.dataset.areaSelect);return;}
 if(e.target.closest('#hero-area-button')){e.preventDefault();toggleAreaList();return;}
 if(!e.target.closest('.smart-search'))closeSearchPanels();
 const button=e.target.closest('[data-action]');
 if(!button){
  const card=e.target.closest('[data-doctor-profile-card]');
  if(card&&!e.target.closest('a,button,input,select,label,textarea')&&!window.getSelection()?.toString()){
   doctorDialog(card.dataset.doctorProfileCard,$('[data-doctor-profile-trigger]:not(.doctor-profile-photo)',card));
  }
  return;
 }
 e.preventDefault();const {action,id,category,service,network,doctor,region,kind}=button.dataset;
 if(action==='doctor-profile-date'||action==='doctor-profile-slot'){doctorProfileInteraction(button,action);return;}
 if(action==='account'){account(state.page==='pet'?state.clinic:'');return;}
 if(action==='booking-view'){account(bookingPanelPetId,id);return;}
 if(action==='booking-back'){account(bookingPanelPetId);return;}
 if(action==='booking-success-open'){const a=appointments.find(x=>x.id===id);account(a?.petId||'',id);return;}
 if(action==='remove-appointment'){
  const a=appointments.find(x=>x.id===id);
  const status=a?.status;
  if(a)a.status='cancelled';
  if(!persistAppointments()&&experience?.demo){
   if(a)a.status=status;
   toast('Не удалось сохранить отмену');return;
  }
  if(experience?.demo)refreshDemoBookingViews();
  account(bookingPanelPetId,id);toast('Запись отменена');return;}
 if(action==='v-filter-expand'){dirUI.filters=!dirUI.filters;$('#main').innerHTML=clinicListPage();updateClinics();return;}
  if(action==='v-filter-focus'){if(!dirUI.filters){dirUI.filters=true;$('#main').innerHTML=clinicListPage();updateClinics();}const target=document.getElementById(button.dataset.target);target?.focus({preventScroll:false});return;}
 if(action==='v-open-clinic-doctors'||action==='v-open-clinic-services'){detailUI.clinicAcc='therapy';route('clinic',{clinic:id});requestAnimationFrame(()=>document.getElementById(action==='v-open-clinic-doctors'?'vx-clinic-doctors':'vx-clinic-services')?.scrollIntoView({block:'start'}));return;}
 if(action==='vx-clinic-service-acc'){detailUI.clinicAcc=detailUI.clinicAcc===category?'':category;$('#main').innerHTML=clinicDetail();document.getElementById('vx-clinic-services')?.scrollIntoView({block:'start'});return;}
 if(action==='vx-review-tab'){vx.reviewTab=button.dataset.index;$('#main').innerHTML=clinicDetail();document.getElementById('vx-clinic-reviews')?.scrollIntoView({block:'start'});return;}
 if(action==='vx-trust-tab'){vx.trustTab=button.dataset.index;$('#main').innerHTML=clinicDetail();document.getElementById('vx-clinic-trust')?.scrollIntoView({block:'start'});return;}
 if(action==='v-demo-review'||action==='v-report-error'){toast('Сообщение об ошибке будет доступно после подключения поддержки.');return;}
 if(action==='v-apply-service-search'){serviceUI.open='therapy';$('#main').innerHTML=servicesPage();return;}
 if(action==='vx-booking-see'){document.getElementById('vx-clinic-booking')?.scrollIntoView({block:'start'});return;}
 if(action==='v-toggle-map'){dirUI.map=!dirUI.map;$('#main').innerHTML=clinicListPage();updateClinics();return;}
 if(action==='v-toggle-open'){dirUI.openNow=!dirUI.openNow;dirUI.page=1;$('#main').innerHTML=clinicListPage();return;}
 if(action==='v-filter-apply'){dirUI.page=1;updateClinics();return;}
 if(action==='v-filter-clear'){dirUI.openNow=false;dirUI.daySlots=false;dirUI.onlyDemo=false;dirUI.category='all';dirUI.clinicType='all';dirUI.metro='all';dirUI.sort='default';dirUI.page=1;route('clinics',{q:'',area:'all',network:'all',category:'all',service:''});return;}
 if(action==='v-page'){dirUI.page=Number(button.dataset.page)||1;updateClinics();$('#v-catalog-content')?.scrollIntoView({block:'start',behavior:'smooth'});return;}
 if(connected&&['login','register','account'].includes(action)){showGuestStatus();return;}
 if(action==='guest-status'){showGuestStatus();return;}
 if(action==='guest-reload'){void refreshPublishedSchedule(button,id,service);return;}
 if(action==='v-compare'){if(dirUI.compare.has(id))dirUI.compare.delete(id);else if(dirUI.compare.size<3)dirUI.compare.add(id);else {toast('Можно сравнить до трёх клиник');return;}$('#main').innerHTML=clinicListPage();return;}
 if(action==='v-compare-open'){
  if(experience&&dirUI.compare.size<2){toast('Выберите минимум два филиала');return;}
  const selected=[...dirUI.compare].map(i=>clinics.find(c=>c.id===i)).filter(Boolean);openDialog(`<div class="dialog-content">${dialogHead('Сравнение клиник')}<p>Сравнение ориентировочных параметров. Не является медицинской рекомендацией.</p><div class="v-compare-grid">${selected.map(c=>`<div><img src="${esc(asset(c.image))}" alt="">${illustrationLabel(c)}<h3>${esc(c.name)}</h3><p>${esc(c.address)}</p><p>${esc(c.hours)}</p>${c.listingOnly?clinicContactAction(c):`<p>Услуг: ${c.services.length}</p><p>${experience?(clinicPrice(c)?esc(clinicPrice(c).title)+': '+formatServicePrice(clinicPrice(c)):'Услуги не опубликованы'):'Приём: от '+money(clinicPrice(c)?.price)}</p>`}<p>${c.listingOnly?'Контакты из справочника':c.isDemo?'Клиника':connected?'Опубликованный филиал':'Информация из справочника'}</p><a class="btn" href="${clinicHref(c)}">Открыть клинику</a></div>`).join('')}</div></div>`);return;}
 if(action==='v-week-next'||action==='v-week-prev'){
  const change=action==='v-week-next'?6:-6;
  const compact=button.dataset.compact==='1';
  if(compact){dirUI.weekStart=Math.max(0,Math.min(maxDay,dirUI.weekStart+change));dirUI.day=dirUI.weekStart;updateClinics();}
  else{detailUI.weekStart=Math.max(0,Math.min(maxDay,detailUI.weekStart+change));detailUI.selectedDay=detailUI.weekStart;vRefreshClinicBooking();}
  return;
 }
 if(action==='v-clinic-date'){
  const offset=Number(button.dataset.offset)||0;
  if(button.dataset.compact==='1'){dirUI.day=offset;updateClinics();}
  else{detailUI.selectedDay=offset;vRefreshClinicBooking();}
  return;
 }
 if(action==='v-clinic-slot'){const c=clinics.find(c=>c.id===id);const sid=button.dataset.service||c?.services.find(item=>item.id===(detailUI.serviceByClinic[id]||state.service))?.id||c?.services[0]?.id;book(id,sid,'',button.dataset.date,button.dataset.time);return;}
 if(action==='v-gallery-all'||(action==='v-gallery'&&button.dataset.index==='8'&&!clinics.find(item=>item.id===state.clinic)?.illustrated)){
  const clinic=clinics.find(item=>item.id===state.clinic);
  if(!clinic)return;
  const label=clinic.illustrated?'Иллюстрация':'Фотография';
  const title=clinic.illustrated?'Иллюстрации клиники':'Фотографии клиники';
  openDialog(`<div class="dialog-content v17-gallery-modal">${dialogHead(title)}
   ${clinic.illustrated?'':'<p>Фотогалерея клиники.</p>'}
   <div class="v17-gallery-grid">${clinicGalleryPhotos(clinic).map((src,index)=>`<button type="button" data-action="v17-gallery-photo" data-index="${index}" aria-label="${label} ${index+1}"><img src="${esc(asset(src))}" alt="" loading="lazy"></button>`).join('')}</div></div>`,button);
  return;
 }
 if(action==='v-gallery'||action==='v17-gallery-photo'){
  detailUI.photo=Number(button.dataset.index)||0;
  if(action==='v17-gallery-photo')closeDialog();
  $('#main').innerHTML=clinicDetail();
  const next=$$('.vx-photo-mini-grid button').find(item=>item.dataset.index===button.dataset.index)
   ||$('.vx-photo-feature[data-action="v-gallery-all"]');
  next?.focus({preventScroll:true});
  return;
 }
 if(action==='v-detail-tab'){
  const section=document.getElementById('vx-clinic-'+button.dataset.tab);
  if(section){
   section.tabIndex=-1;
   section.focus({preventScroll:true});
   section.scrollIntoView({block:'start',behavior:'smooth'});
  }
  return;
 }
 if(action==='v-show-booking'){document.getElementById('vx-clinic-booking')?.scrollIntoView({block:'start',behavior:'smooth'});return;}
 if(action==='v-month-next'){detailUI.weekStart=Math.min(maxDay,detailUI.weekStart+6);detailUI.selectedDay=detailUI.weekStart;$('#main').innerHTML=clinicDetail();return;}
 if(action==='v-month-prev'){detailUI.weekStart=Math.max(0,detailUI.weekStart-6);detailUI.selectedDay=detailUI.weekStart;$('#main').innerHTML=clinicDetail();return;}
 if(action==='v-clinic-service'){detailUI.serviceByClinic[state.clinic]=service;$('#main').innerHTML=clinicDetail();document.getElementById('vx-clinic-booking')?.scrollIntoView({block:'start',behavior:'smooth'});return;}
 if(action==='v-doctor-specialty'){doctorUI.page=1;route('doctors',{category,q:''});return;}

 if(action==='v24-week'){
  const v=doctorUI.schedules[id]||{week:0,day:0},change=Number(button.dataset.dir)||1;
  v.week=Math.min(profilesWithSchedule?maxDay:354,Math.max(0,v.week+change*6));
  if(profilesWithSchedule)v.day=firstDayWithDoctorTime(id,v.week);
  else v.day=v.week;
  doctorUI.schedules[id]=v;
  v24DoctorReplaceCard(id);
  if(profilesWithSchedule)focusDoctorDate(id,v.day);
  return;
 }
 if(action==='v24-day'){
  const v=doctorUI.schedules[id]||{week:0,day:0};v.day=Number(button.dataset.day)||0;doctorUI.schedules[id]=v;v24DoctorReplaceCard(id);
  if(profilesWithSchedule)focusDoctorDate(id,v.day);
  return;
 }
 if(action==='v24-visit'){
  doctorUI.visitModes[id]=button.dataset.mode==='home'?'home':'clinic';v24DoctorReplaceCard(id);return;
 }
 if(action==='v24-slot'){
  const d=doctors.find(x=>x.id===id);if(!d)return;
  const c=v24ClinicFor(d);const home=v24HomeService(c);
  const isHome=doctorUI.visitModes[id]==='home';
  if(isHome&&!home){toast('Выезд врача необходимо уточнить в клинике.');return;}
  const service=isHome?home:v24ServiceFor(d,c);
  book(c.id,service?.id||'',d.id,isoDay(Number(button.dataset.day)||0),button.dataset.time||'');
  return;
 }
 if(action==='v24-near'){doctorUI.near=!doctorUI.near;doctorUI.page=1;$('#main').innerHTML=doctorsPage();return;}
 if(action==='v24-home'){doctorUI.home=!doctorUI.home;doctorUI.page=1;$('#main').innerHTML=doctorsPage();return;}
 if(action==='v24-clear'){
  Object.assign(doctorUI,{page:1,clinic:'all',sort:'popular',date:'any',urgency:'any',metro:'all',near:false,home:false,schedules:{},visitModes:{}});
  state.q='';state.category='all';state.area='all';$('#main').innerHTML=doctorsPage();return;
 }
 if(action==='v24-ask'){
  openDialog(`<div class="dialog-content">${dialogHead('Задайте вопрос ветеринару')}<p>Расскажите о симптомах и выберите клинику. Отправка обращения будет доступна после подключения специалистов.</p>
   <form id="v24-question-form"><label for="v24-question-text">Что случилось с питомцем?</label><textarea id="v24-question-text" rows="5" required maxlength="2500" placeholder="Опишите симптомы, возраст питомца и когда это началось" style="width:100%;border:1px solid #d6e2f0;border-radius:11px;padding:12px;font:inherit;resize:vertical"></textarea><label for="v24-question-clinic">Клиника для обращения</label><select id="v24-question-clinic">${clinics.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select><button type="submit" class="btn primary wide">Сохранить обращение</button></form></div>`);
  return;
 }

 if(action==='v-doctor-page'){doctorUI.page=Number(button.dataset.page)||1;$('#main').innerHTML=doctorsPage();$('.v24-doc-summary')?.scrollIntoView({block:'start',behavior:'smooth'});return;}
 if(action==='v-doctor-book'&&profilesWithSchedule){doctorDialog(id);return;}
 if(action==='v-doctor-book'){const d=doctors.find(x=>x.id===id);if(d){closeDialogIfOpen();book(d.clinicId,'',d.id);}return;}
 if(action==='v-service-cat'){serviceUI.open=category;serviceUI.page=1;$('#main').innerHTML=servicesPage();document.getElementById('v-service-'+category)?.scrollIntoView({block:'start',behavior:'smooth'});return;}
 if(action==='v-service-accordion'){serviceUI.open=serviceUI.open===category?'':category;serviceUI.page=1;$('#main').innerHTML=servicesPage();return;}
 if(action==='v-service-page'){serviceUI.page=Number(button.dataset.page)||1;$('#main').innerHTML=servicesPage();$('.v-service-accordions')?.scrollIntoView({block:'start',behavior:'smooth'});return;}
 if(action==='search-clear'){const input=$('#hero-query');if(input){input.value='';input.focus();showSearchSuggestions();}}
 else if(action==='search-category'){if(kind==='clinic')route('clinics',{q:state.q,area:state.area,category:'all',service:'',network:'all'});else if(kind==='doctor')route('doctors',{q:state.q,category:'all',area:'all'});else if(kind==='service')route('services',{q:state.q,category:'all'});else if(kind==='specialty')route('doctors',{q:'',category:'all'});}
 else if(action==='close'){pendingBooking=null;closeDialog();}else if(action==='region')regionDialog();else if(action==='set-region'){closeDialog();state.homeLimit=6;state.mapClinic='';dirUI.page=1;dirUI.metro='all';doctorUI.page=1;doctorUI.metro='all';doctorUI.clinic='all';route(state.page,{region,area:'all',q:'',network:'all',category:'all',service:''});}
 else if(action==='login'||action==='register')auth(action);else if(action==='account')account();else if(action==='open-pets'){closeDialog();route('pets');}else if(action==='open-notices'){closeDialog();route('notifications');}else if(action==='logout'){state.demoSession=false;closeDialogIfOpen();toast('Вы вышли из аккаунта');route('home');render();}else if(action==='notifications')route('notifications');else if(action==='medical')medicalDialog(id);else if(action==='notice-filter'){$('#auth-notice-list').innerHTML=noticeRows(button.dataset.kind);button.parentElement.querySelectorAll('button[data-action="notice-filter"]').forEach(b=>{b.classList.toggle('primary',b===button);b.setAttribute('aria-pressed',String(b===button));});}else if(action==='notice-settings'){openDialog(`<div class="dialog-content">${dialogHead('Настройки уведомлений')}<label class="checkbox-row"><input type="checkbox" checked> Уведомления о записях</label><label class="checkbox-row"><input type="checkbox" checked> Напоминания о процедурах</label><button class="btn primary wide" data-action="close">Готово</button></div>`);}else if(action==='demo-document')toast('Файл документа пока недоступен');else if(action==='demo-policy'||action==='demo-insurance')toast('Детали страхования пока недоступны');else if(action==='demo-vaccine')route('notifications');else if(action==='add-pet')petEditDialog();else if(action==='edit-medical')petEditDialog(id);else if(action==='remove-pet'){openDialog(`<div class="dialog-content">${dialogHead('Удалить карточку питомца?')}<p>Карточка будет удалена из списка до перезагрузки страницы.</p><button class="btn white" data-action="close">Отмена</button> <button class="btn primary" data-action="confirm-remove-pet" data-id="${id}">Удалить</button></div>`);}else if(action==='confirm-remove-pet'){const i=demoPets.findIndex(x=>x.id===id);if(i>=0)demoPets.splice(i,1);closeDialog();route('pets');}else if(action==='browse'){closeDialog();route('clinics',{q:'',category:'all',service:''});}else if(action==='remove-appointment'){const a=appointments.find(x=>x.id===id);if(a)a.status='cancelled';persistAppointments();account();toast('Запись отменена');}
 else if(action==='favorite'){if(favorites.has(id))favorites.delete(id);else favorites.add(id);try{sessionStorage.setItem('vetora-v2-favorites',JSON.stringify([...favorites]));}catch{}const saved=favorites.has(id);button.setAttribute('aria-pressed',String(saved));button.setAttribute('aria-label',(saved?'Убрать из избранного: ':'Добавить в избранное: ')+clinics.find(c=>c.id===id)?.name);toast(saved?'Клиника добавлена в избранное':'Клиника удалена из избранного');if(state.page==='favorites'){$('#main').innerHTML=favoritesPage();$('#main').focus({preventScroll:true});}}
 else if(action==='more'){state.homeLimit=clinics.length;const top=window.scrollY;$('#main').innerHTML=home();window.scrollTo(0,top);const cards=$$('#home-clinics .home-clinic-card');cards[9]?.querySelector('a')?.focus({preventScroll:true});}
 else if(action==='specialists')route('doctors',{category,q:'',service:'',network:'all',area:'all'});
 else if(action==='direction')route(['dermatology','cardiology','ophthalmology','neurology','oncology','orthopedics'].includes(category)?'doctors':'services',{category,q:'',service:'',network:'all'});
 else if(action==='category')route(state.page,{category,service:'',network:'all'});
 else if(action==='service')route('clinics',{service,category,q:'',network:network||'all',area:'all'});
 else if(action==='reset')reset();else if(action==='doctor')doctorDialog(id);else if(action==='book')book(id,service,doctor);
});
document.addEventListener('submit',e=>{const form=e.target;
 if(form.id==='guest-booking-form'){e.preventDefault();void submitGuestBooking(form);return;}
 if(form.id==='guest-status-form'){e.preventDefault();void refreshGuestStatus(form);return;}
 if(form.id==='pet-edit-form'){e.preventDefault();const values=Object.fromEntries(new FormData(form).entries());const name=values.name.trim();if(!name){form.querySelector('[name=name]').focus();return;}const id=form.dataset.id;let p=demoPets.find(x=>x.id===id);if(!p){p={id:'pet-'+Date.now(),name:'',type:'',age:'',weight:'',born:'',sex:'',fixed:'',breed:'',color:'',allergy:'',image:values.type==='Кошка'?'assets/vetora-demo/murka.webp':'assets/vetora-demo/laki.webp'};demoPets.push(p);}Object.assign(p,{...values,name,age:p.age||'Возраст не указан',type:values.breed||values.type});closeDialog();toast('Данные питомца сохранены в личном кабинете');if(id){render();medicalDialog(p.id);}else route('pets');return;}
 if(form.id==='v24-question-form'){
  e.preventDefault();const message=$('#v24-question-text')?.value.trim();
  if(!message){$('#v24-question-text')?.focus();return;}
  try{sessionStorage.setItem('vetora-draft-vet-question',JSON.stringify({text:message,clinicId:$('#v24-question-clinic')?.value,savedAt:new Date().toISOString()}));}catch{}
  closeDialog();toast('Черновик обращения сохранён только в вашем браузере.');return;
 }
 if(form.id==='directory-search'){e.preventDefault();state.q=form.querySelector('input[type=search]')?.value.trim()||'';if(state.page==='clinics'){state.area=$('#filter-area')?.value||'all';dirUI.page=1;updateClinics();}else if(state.page==='doctors'){$('#main').innerHTML=doctorsPage();}return;}if(form.id==='hero-search'){e.preventDefault();const q=$('#hero-query').value.trim(),area=$('#hero-area').value;closeSearchPanels();route('search',{q,area,category:'all',service:'',network:'all'});}else if(form.id==='booking-form'){
 e.preventDefault();const clinic=clinics.find(c=>c.id===form.dataset.clinic);
 const petId=form.querySelector('[name="pet"]')?.value,petProfile=demoPets.find(p=>p.id===petId);
 const fullName=form.querySelector('[name="fullName"]')?.value.trim()||'';
 const phone=form.querySelector('[name="phone"]')?.value.trim()||'';
 const date=form.querySelector('[name="date"]')?.value;
 const time=form.querySelector('[name="time"]')?.value;
 const serviceId=form.querySelector('[name="service"]')?.value||'';
 const service=clinic?.services.find(s=>s.id===serviceId);
 const msg=$('#booking-error');
 if(!clinic||!petProfile||!service||fullName.length<3||phone.replace(/\D/g,'')!=='79991234567'||!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||!/^\d{2}:\d{2}$/.test(time||'')){
   msg.textContent='Укажите ФИО, питомца, услугу, дату и свободное время.';return;
 }
 const at=new Date(date+'T'+time+(experience?'+03:00':''));
 if(!Number.isFinite(at.getTime())||at.getTime()<=Date.now()){
   msg.textContent='Укажите будущую дату и время.';return;
 }
 const day=Math.round((new Date(date+'T12:00:00')-formDay(0))/86400000);
 const slot=experience?availableVisitSlots(clinic,serviceId,date,form.dataset.doctor).find(item=>item.localTime===time):null;
 if(day<0||day>maxDay||(experience?!slot:!(demoSlots(clinic,day).includes(time)||(form.dataset.slotDate===date&&form.dataset.slotTime===time)))){
   msg.textContent='Выбранное время недоступно. Выберите свободный слот из списка.';return;
 }
 const record={id:'a-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),clinicId:clinic.id,clinicName:clinic.name,clinicAddress:clinic.address,doctorId:form.dataset.doctor||(slot?doctors.find(d=>d.clinicId===clinic.id&&d.providerId===slot.doctorId)?.id:'')||'',slotId:slot?.id,serviceId,serviceTitle:service.title,price:formatServicePrice(service),petId:petProfile.id,pet:petProfile.name,fullName,phone,date,time,status:'pending',channel:'aggregator',createdAt:new Date().toISOString()};
 appointments.unshift(record);
 if(!persistAppointments()){appointments.shift();msg.textContent='Не получилось сохранить запись в браузере. Проверьте настройки хранения данных.';return;}
 if(experience?.demo)refreshDemoBookingViews();
 bookingSuccess(record);
 }else if(form.id==='auth-form'){e.preventDefault();const input=$('#auth-phone'),digits=input.value.replace(/\D/g,'');const valid=digits==='79991234567'||digits==='89991234567';if(!valid){$('#auth-error').textContent='Для входа используйте +7 (999) 123-45-67.';input.setAttribute('aria-invalid','true');input.focus();return;}demoCode(form.dataset.mode);}else if(form.id==='code-form'){e.preventDefault();if($('#auth-code').value!=='000000'){$('#code-error').textContent='Введите код 000000.';$('#auth-code').setAttribute('aria-invalid','true');$('#auth-code').focus();return;}state.demoSession=true;if(!experience?.demo||!pendingBooking)closeDialog();toast('Добро пожаловать в Vetora');if(pendingBooking){const b=pendingBooking;pendingBooking=null;if(experience?.demo)renderHeader();book(b.id,b.serviceId,b.doctorId,b.slotDate,b.slotTime);}else route('pets');}});
document.addEventListener('input',e=>{if(e.target.id==='hero-query')showSearchSuggestions();if(e.target.id==='catalog-query'||e.target.id==='service-query'||e.target.id==='doctor-query'||e.target.id==='vx-mini-search')updateQuery(e.target.value,e.target.id==='vx-mini-search'?'catalog-query':e.target.id);if(e.target.id==='auth-phone'){e.target.removeAttribute('aria-invalid');$('#auth-error').textContent='';}if(e.target.id==='auth-code'){e.target.removeAttribute('aria-invalid');$('#code-error').textContent='';}});
document.addEventListener('change',e=>{const id=e.target.id;
 if(id==='guest-receipt'){
  const form=e.target.form;
  const receipt=guestStatusReceipts.get(form)?.[Number(e.target.value)];
  $('[data-guest-message]',form).textContent=guestReceiptMessage(receipt);
  $('.guest-visit-summary',form).hidden=true;
  void refreshGuestStatus(form);
  return;
 }
 if(id==='doctor-profile-service'){
  const profile=e.target.closest('[data-doctor-profile]');
  const doctor=doctors.find(item=>item.id===profile?.dataset.doctorProfile);
  const clinic=doctor&&v24ClinicFor(doctor);
  if(clinic)renderDoctorProfileSchedule(profile,doctor,clinic,profile.dataset.selectedDate);
  return;
 }
 if(id==='booking-date'){refreshBookingTimes(e.target.closest('form')?.dataset.clinic);return;}
 if(id==='booking-service'){const c=clinics.find(c=>c.id===e.target.closest('form')?.dataset.clinic),s=c?.services.find(s=>s.id===e.target.value),price=$('#booking-place');if(price)price.innerHTML='<option value="clinic">В клинике · '+(s?formatServicePrice(s):'Стоимость уточняется')+'</option>';if(experience)refreshBookingTimes(c?.id);return;}
 if(id==='home-pet-select'){state.homePet=e.target.value;const top=window.scrollY;$('#main').innerHTML=home();window.scrollTo(0,top);$('#home-pet-select')?.focus({preventScroll:true});return;}

 if(id==='v25-map-clinic-filter'){dirUI.focusMapClinic=e.target.value;const panel=document.querySelector('.vx-ref-map');if(panel)panel.innerHTML=vStaticMap();return;}
 if(state.page==='doctors'&&['v24-sort','v24-date-filter','v24-urgency-filter','v24-metro-filter','v24-doctor-area'].includes(id)){
  const key={'v24-sort':'sort','v24-date-filter':'date','v24-urgency-filter':'urgency','v24-metro-filter':'metro'}[id];
  if(id==='v24-doctor-area')state.area=e.target.value;else doctorUI[key]=e.target.value;
  doctorUI.page=1;doctorUI.schedules={};$('#main').innerHTML=doctorsPage();return;
 }

 if(e.target.matches('[data-vx-check]')){const x=e.target.dataset.vxCheck;if(e.target.checked){if(dirUI.compare.size>=3){e.target.checked=false;toast('Можно сравнить до трёх клиник');return;}dirUI.compare.add(x);}else dirUI.compare.delete(x);$('#main').innerHTML=clinicListPage();return;}
 if(e.target.matches('[data-v-slot-category]')){
  const c=clinics.find(c=>c.id===e.target.dataset.vSlotCategory);
  const match=c?.services.find(s=>s.category===e.target.value);
  if(match){detailUI.serviceByClinic[c.id]=match.id;if(state.page==='clinic')vRefreshClinicBooking();else updateClinics();}
  return;
 }
 if(id==='vx-booking-category'){
  const c=clinics.find(c=>c.id===state.clinic)||clinics.find(c=>c.id==='vd-tailhelp')||clinics[0];
  const match=c?.services.find(s=>s.category===e.target.value);
  if(match){detailUI.serviceByClinic[c.id]=match.id;vRefreshClinicBooking();}
  return;
 }
 if(id==='vx-clinic-doctor-filter'){detailUI.doctorCat=e.target.value;$('#main').innerHTML=clinicDetail();document.getElementById('vx-clinic-doctors')?.scrollIntoView({block:'start'});return;}
 if(id==='vx-clinic-experience'){detailUI.expFilter=e.target.value;$('#main').innerHTML=clinicDetail();document.getElementById('vx-clinic-doctors')?.scrollIntoView({block:'start'});return;}
 if(id==='vx-doctor-specialization'){doctorUI.page=1;route('doctors',{category:e.target.value});return;}
if(id==='v-doctor-clinic'){doctorUI.clinic=e.target.value;doctorUI.page=1;$('#main').innerHTML=doctorsPage();return;}
 if(id==='v-filter-type'){dirUI.clinicType=e.target.value;dirUI.page=1;updateClinics();return;}
 if(id==='v-filter-metro'){dirUI.metro=e.target.value;dirUI.page=1;updateClinics();return;}
 if(id==='v-filter-category'){dirUI.category=e.target.value;dirUI.page=1;updateClinics();return;}
 if(id==='v-dir-sort'){dirUI.sort=e.target.value;dirUI.page=1;updateClinics();return;}
 if(id==='v-service-sort'){serviceUI.sort=e.target.value;serviceUI.page=1;$('#main').innerHTML=servicesPage();return;}
 if(e.target.matches('[data-v-slot-service]')){
  const c=clinics.find(c=>c.id===e.target.dataset.vSlotService);
  if(c?.services.some(s=>s.id===e.target.value)){
   detailUI.serviceByClinic[c.id]=e.target.value;
   if(state.page==='clinic')vRefreshClinicBooking();else updateClinics();
  }
  return;
 }
 if(['v-open-now','v-day-slots','v-only-demo'].includes(id)){dirUI[{'v-open-now':'openNow','v-day-slots':'daySlots','v-only-demo':'onlyDemo'}[id]]=e.target.checked;dirUI.page=1;updateClinics();return;}
 if(id==='home-category'){focusAfterRoute=id;state.homeLimit=6;route('home',{category:e.target.value,q:'',service:'',area:'all',network:'all'});}else if(id==='filter-area'||id==='filter-network'||id==='filter-sort'){focusAfterRoute=id;const key={'filter-area':'area','filter-network':'network','filter-sort':'sort'}[id];route(state.page,{[key]:e.target.value});}else if(id==='map-select'){state.mapClinic=e.target.value;$('#map-content').innerHTML=mapMarkup(state.page==='map');}});
document.addEventListener('focusin',e=>{if(e.target.id==='hero-query'&&!$('#dialog').open)showSearchSuggestions();});
document.addEventListener('keydown',e=>{
 if(e.target.id==='hero-query'){
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!searchOpen)showSearchSuggestions();activateSearchOption(activeSearchOption+(e.key==='ArrowDown'?1:-1));}
  else if(e.key==='Enter'&&searchOpen&&activeSearchOption>=0){e.preventDefault();selectSuggestion(searchOptionList()[activeSearchOption]);}
  else if(e.key==='Escape'&&searchOpen){e.preventDefault();closeSearchPanels();}
 }else if(e.target.id==='hero-area-button'){
  if(e.key==='ArrowDown'||e.key==='Enter'||e.key===' '){e.preventDefault();toggleAreaList(true);$('#hero-area-list [role="option"]')?.focus();}
  else if(e.key==='Escape')toggleAreaList(false);
 }else if(e.target.matches('#hero-area-list [role="option"]')){
  if(e.key==='Escape'){e.preventDefault();toggleAreaList(false);$('#hero-area-button')?.focus();}
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const a=$$('#hero-area-list [role="option"]'),idx=a.indexOf(e.target);a[(idx+(e.key==='ArrowDown'?1:-1)+a.length)%a.length]?.focus();}
 }
});
$('#dialog').addEventListener('keydown',e=>{if(e.key!=='Tab')return;const controls=$$('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex="0"]',$('#dialog')).filter(el=>el.getClientRects().length);const first=controls[0],last=controls[controls.length-1];if(!first){e.preventDefault();return;}if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}});
$('#dialog').addEventListener('cancel',e=>{e.preventDefault();closeDialog();});$('#dialog').addEventListener('click',e=>{if(e.target===$('#dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog();}});
// Links inside a modal should close it before hash navigation.
$('#dialog').addEventListener('click',e=>{if(e.target.closest('a[href^="#"]'))closeDialog();});
$('#dialog').addEventListener('cancel',e=>{e.preventDefault();pendingBooking=null;closeDialog();});
window.addEventListener('hashchange',readRoute);readRoute();
window.VETORA_ITERATION={version:18,iconLibrary:134,iconSystem:'Vetora Soft 3D v2',mode:'standalone with local appointment list',doctorProfiles:'fictional-demo',clinics:clinics.length,doctors:doctors.length,getState:()=>({...state,favorites:[...favorites]}),navigate:route};
})();
