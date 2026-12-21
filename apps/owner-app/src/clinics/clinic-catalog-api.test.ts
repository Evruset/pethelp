import { createClinicCatalogApi } from './clinic-catalog-api';
import type { ApiClient } from '@/api/client';

describe('clinic catalog api',()=>{
  it('sends authority and accepts the bounded response',async()=>{
    const request=jest.fn().mockResolvedValue({observedAt:'2026-08-12T12:00:00Z',clinics:[{clinicId:'11111111-1111-4111-8111-111111111111',locationId:'22222222-2222-4222-8222-222222222222',name:'Clinic',address:'Address',phone:null}]});
    await expect(createClinicCatalogApi({request} as ApiClient).list('credential')).resolves.toMatchObject({clinics:[{name:'Clinic'}]});
    expect(request).toHaveBeenCalledWith('v1/owner/clinic-catalog',expect.objectContaining({headers:{Authorization:'Bearer credential'}}));
  });
  it('rejects malformed snapshots instead of rendering an empty catalog',async()=>{
    const request=jest.fn().mockResolvedValue({observedAt:'bad',clinics:[]});
    await expect(createClinicCatalogApi({request} as ApiClient).list('credential')).rejects.toThrow('INVALID_CLINIC_CATALOG_RESPONSE');
  });
  it('rejects otherwise valid responses containing non-allowlisted fields',async()=>{
    const request=jest.fn().mockResolvedValue({observedAt:'2026-08-12T12:00:00Z',clinics:[{clinicId:'11111111-1111-4111-8111-111111111111',locationId:'22222222-2222-4222-8222-222222222222',name:'Clinic',address:'Address',phone:null,internalStatus:'ACTIVE'}]});
    await expect(createClinicCatalogApi({request} as ApiClient).list('credential')).rejects.toThrow('INVALID_CLINIC_CATALOG_RESPONSE');
  });
  it('omits the named demo location only from anonymous presentation and preserves real branch identities',async()=>{
    const demo={clinicId:'9ffe3a3d-5d68-4430-bc36-22fc91e1a260',locationId:'93fd4a80-2160-4c9d-b858-9cb2ba33ea3f',name:'Тестовая ветклиника «Север» — филиал с длинным названием',address:'Тестовый адрес',phone:null};
    const real={clinicId:'11111111-1111-4111-8111-111111111111',locationId:'22222222-2222-4222-8222-222222222222',name:'Ветклиника «Север»',address:'Реальный адрес',phone:null};
    const snapshot={observedAt:'2026-11-04T12:00:00Z',clinics:[demo,real]};const request=jest.fn().mockResolvedValue(snapshot);const api=createClinicCatalogApi({request} as ApiClient);
    await expect(api.list(undefined)).resolves.toEqual({...snapshot,clinics:[real]});
    expect(request).toHaveBeenLastCalledWith('v1/public/clinic-catalog',expect.objectContaining({headers:{}}));
    await expect(api.list('credential')).resolves.toEqual(snapshot);
    expect(snapshot.clinics).toHaveLength(2);
  });
});
