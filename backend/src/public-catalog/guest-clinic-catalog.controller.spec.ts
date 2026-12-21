import 'reflect-metadata';
import {GuestClinicCatalogController} from './guest-clinic-catalog.controller';
import {OwnerClinicCatalogController} from './owner-clinic-catalog.controller';
import {PublicCatalogService} from './public-catalog.service';
describe('anonymous booking discovery boundary',()=>{
 it('exposes only explicit public identity fields and keeps Owner guards',async()=>{
  const catalog={listClinicLocations:jest.fn(async()=>({observedAt:'2026-10-18T00:00:00Z',locations:[{clinic:{id:'c',name:'Clinic',privateProviderSecret:'never'},location:{id:'l',address:'Address',phone:null,staffEmail:'never'}}]}))};
  const c=new GuestClinicCatalogController(catalog as unknown as PublicCatalogService);expect(await c.list()).toEqual({observedAt:'2026-10-18T00:00:00Z',clinics:[{clinicId:'c',locationId:'l',name:'Clinic',address:'Address',phone:null}]});expect(Reflect.getMetadata('__guards__',GuestClinicCatalogController)).toBeUndefined();expect(Reflect.getMetadata('__guards__',OwnerClinicCatalogController).length).toBeGreaterThan(0);
 });
 it('accepts a bounded service search and rejects invalid query shapes before reading', async () => {
  const searchPublishedServices = jest.fn().mockResolvedValue({ offers: [], hasMore: false });
  const controller = new GuestClinicCatalogController({ searchPublishedServices } as unknown as PublicCatalogService);
  await expect(controller.searchServices('Приём')).resolves.toEqual({ offers: [], hasMore: false });
  for (const query of [undefined, '', '  ', ['Осмотр', 'УЗИ'], 'а'.repeat(101)]) {
    await expect(controller.searchServices(query)).rejects.toMatchObject({ status: 400 });
  }
  expect(searchPublishedServices).toHaveBeenCalledTimes(1);
  expect(searchPublishedServices).toHaveBeenCalledWith('Приём');
 });
 it('requires exact inventory context and safely hides missing clinic/service',async()=>{const catalog={readOwnerClinicServices:jest.fn(async()=>undefined),readOwnerAvailability:jest.fn(async()=>undefined)};const c=new GuestClinicCatalogController(catalog as unknown as PublicCatalogService);await expect(c.detail('c','l')).rejects.toMatchObject({status:404});await expect(c.availability('c','l','s')).rejects.toMatchObject({status:404});expect(catalog.readOwnerAvailability).toHaveBeenCalledWith('c','l','s');});
});
