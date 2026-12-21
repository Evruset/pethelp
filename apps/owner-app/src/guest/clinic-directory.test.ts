import {directoryClinics,homeClinics,verifiedClinicPhoto,verifiedPhotoForClinic} from './clinic-directory';
it('keeps real directory branches distinct from bookable API identities',()=>{const api={clinicId:'real-api-clinic',locationId:'real-api-location',name:'Подключённая клиника',address:'Адрес API',phone:null};const rows=homeClinics([api],'');expect(rows).toHaveLength(9);expect(rows.filter(r=>r.kind==='directory')).toHaveLength(8);expect(rows[0]).toMatchObject({kind:'booking',clinic:api});expect(new Set(directoryClinics.map(c=>c.official)).size).toBe(8);expect(directoryClinics.some(c=>/Строгино/.test(c.name))).toBe(false);});
it('searches verified directory addresses and does not expose stale booking data on API failure',()=>{expect(homeClinics([],'медынская')[0]).toMatchObject({kind:'directory',clinic:{id:'sd-biryulevo'}});expect(homeClinics([],'нет-совпадений')).toEqual([]);expect(homeClinics([{clinicId:'c',locationId:'l',name:'Старая',address:'x',phone:null}],'Старая',false)).toEqual([]);});
it('does not display candidate photographs before reuse permission is recorded',()=>{expect(verifiedClinicPhoto('candidate',{candidate:{uri:'https://example.test/photo.jpg',source:'https://example.test/',credit:'Clinic',permissionEvidence:''}})).toBeUndefined();expect(verifiedClinicPhoto('candidate',{candidate:{uri:'photo.jpg',source:'source',credit:'Clinic',permissionEvidence:'written owner permission reference'}})?.uri).toBe('photo.jpg');});

it('has sourced permitted branch photos in Moscow and Moscow Oblast',()=>{expect(directoryClinics.some(c=>c.region==='Московская область')).toBe(true);for(const c of directoryClinics){const photo=verifiedClinicPhoto(c.id);expect(photo).toBeDefined();expect(photo?.source).toBe(c.official);expect(photo?.credit).toContain(c.name);}});

it('reuses a verified photo for a connected exact branch without changing booking identity',()=>{
 const branch=directoryClinics[0];
 const connected={clinicId:'api-c',locationId:'api-l',name:' '+branch.name.toUpperCase()+' ',address:branch.address,phone:null};
 expect(verifiedPhotoForClinic(connected)).toEqual(verifiedClinicPhoto(branch.id));
 expect(homeClinics([connected],'')[0]).toMatchObject({kind:'booking',clinic:{clinicId:'api-c',locationId:'api-l'}});
});
it('never assigns a real branch photo from name or address alone, or to synthetic clinics',()=>{
 const branch=directoryClinics[0];
 expect(verifiedPhotoForClinic({name:branch.name,address:'Другой адрес'})).toBeUndefined();
 expect(verifiedPhotoForClinic({name:'Тестовая клиника',address:branch.address})).toBeUndefined();
 expect(verifiedPhotoForClinic({name:'Тестовая клиника Север',address:'Тестовый адрес'})).toBeUndefined();
});
