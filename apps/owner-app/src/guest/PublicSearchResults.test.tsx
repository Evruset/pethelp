import {render,fireEvent,waitFor} from '@testing-library/react-native';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {PublicSearchResults} from './PublicSearchResults';
import {clinicCatalogApi} from '@/clinics/clinic-catalog-api';
import {clinicServiceApi} from '@/clinics/clinic-service-api';
jest.mock('@/session/SessionProvider',()=>({useSession:()=>({session:null})}));
jest.mock('@/clinics/clinic-catalog-api',()=>({clinicCatalogApi:{list:jest.fn()}}));
jest.mock('@/clinics/clinic-service-api',()=>({clinicServiceApi:{read:jest.fn()}}));
async function setup(search='УЗИ',region:'all'|'moscow'|'mo'='all'){
 (clinicCatalogApi.list as jest.Mock).mockResolvedValue({clinics:[{clinicId:'a',locationId:'la',name:'Первая',address:'Москва, Первый адрес',phone:null},{clinicId:'b',locationId:'lb',name:'Вторая',address:'Московская область, Мытищи, Второй адрес',phone:null}]});
 (clinicServiceApi.read as jest.Mock).mockImplementation(async(_token,c,l)=>({clinicId:c,locationId:l,name:c==='a'?'Первая':'Вторая',address:'Адрес',services:[{serviceId:'s'+c,name:'УЗИ'}]}));
 const onService=jest.fn(),onSearch=jest.fn(),onKind=jest.fn();const client=new QueryClient({defaultOptions:{queries:{retry:false,gcTime:Infinity}}});
 const view=await render(<QueryClientProvider client={client}><PublicSearchResults region={region} search={search} onSearch={onSearch} kind="all" onKind={onKind} onBack={jest.fn()} onClinic={jest.fn()} onService={onService}/></QueryClientProvider>);
 return {view,onService,onSearch,onKind};
}
it('finds services without clinic name matches and preserves distinct offers',async()=>{
 const {view,onService}=await setup();
 await waitFor(()=>expect(view.getByRole('button',{name:'УЗИ · Первая · Адрес'})).toBeTruthy());
 expect(view.getByRole('button',{name:'УЗИ · Вторая · Адрес'})).toBeTruthy();
 expect(view.getByText('Клиники · 0')).toBeTruthy();
 await fireEvent.press(view.getByRole('button',{name:'УЗИ · Вторая · Адрес'}));
 expect(onService).toHaveBeenCalledWith(expect.objectContaining({label:'УЗИ',offers:[{clinicId:'b',locationId:'lb',serviceId:'sb'}]}));
 expect(clinicServiceApi.read).toHaveBeenCalledWith(undefined,'b','lb',expect.any(AbortSignal));
});
it('reports service misses independently of matching directory addresses',async()=>{
 const {view}=await setup('Медынская');await waitFor(()=>expect(view.getByText('Услуги по этому запросу не найдены.')).toBeTruthy());expect(view.getByText('Клиники · 1')).toBeTruthy();
});
it('clears a missed query without changing its result-kind selection or opening an offer',async()=>{
 const {view,onSearch,onKind,onService}=await setup('Нет-совпадения');
 await waitFor(()=>expect(view.getByText('Услуги по этому запросу не найдены.')).toBeTruthy());
 await fireEvent.press(view.getByRole('button',{name:'Сбросить поиск'}));
 expect(onSearch).toHaveBeenCalledWith('');
 expect(onKind).not.toHaveBeenCalled();expect(onService).not.toHaveBeenCalled();
});

it('retains selected region and only hands off offers in eligible locations',async()=>{
 jest.clearAllMocks();
 const {view,onService}=await setup('УЗИ','mo');
 await waitFor(()=>expect(view.getByRole('button',{name:'УЗИ'})).toBeTruthy());
 expect(clinicServiceApi.read).not.toHaveBeenCalledWith(undefined,'a','la',expect.any(AbortSignal));
 expect(view.getByText('Регион: Московская область')).toBeTruthy();
 await fireEvent.press(view.getByRole('button',{name:'УЗИ'}));
 expect(onService).toHaveBeenCalledWith(expect.objectContaining({offers:[{clinicId:'b',locationId:'lb',serviceId:'sb'}]}));
});
