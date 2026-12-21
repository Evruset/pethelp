import {PublicCatalogService} from './public-catalog.service';
import {DatabaseService} from '../database/database.service';
describe('Owner and guest availability confirmation policy',()=>{
 it.each([['MVP_V1_MANUAL','MANUAL_REQUEST'],['V15_AUTO_CONFIRM','AUTO_CONFIRM_PUBLISHED_SLOT']])('projects canonical %s',async(profile,mode)=>{
  const query=jest.fn().mockResolvedValue({rows:[{booking_contract_profile:profile,server_now:new Date('2026-10-31T12:00:00Z'),horizon_ends_at:new Date('2026-11-14T12:00:00Z'),clinic_name:'Clinic',service_name:'Exam',timezone:'Europe/Moscow'}]});
  const result=await new PublicCatalogService({query} as unknown as DatabaseService).readOwnerAvailability('c','l','s');
  expect(result?.confirmationMode).toBe(mode);expect(query.mock.calls[0][1]).toEqual(['c','l','s']);expect(query.mock.calls[0][0]).toContain('clinic.booking_contract_profile');
 });
 it('fails closed for unsupported policy instead of inventing confirmation',async()=>{
  const query=jest.fn().mockResolvedValue({rows:[{booking_contract_profile:'UNKNOWN',server_now:new Date(),horizon_ends_at:new Date()}]});
  await expect(new PublicCatalogService({query} as unknown as DatabaseService).readOwnerAvailability('c','l','s')).rejects.toThrow();
 });
});
