import { fireEvent, render } from '@testing-library/react-native';
import { ClinicCatalogScreen } from './ClinicCatalogScreen';

const mockUseQuery=jest.fn();
jest.mock('@tanstack/react-query',()=>({useQuery:(input:unknown)=>mockUseQuery(input)}));
jest.mock('@/session/SessionProvider',()=>({useSession:()=>({session:{cacheScope:'owner',opaqueCredential:'token'}})}));

describe('ClinicCatalogScreen',()=>{
  it('renders content and hands off only clinic/location identity',async()=>{
    const onOpenClinic=jest.fn();
    mockUseQuery.mockReturnValue({isPending:false,isError:false,data:{clinics:[{clinicId:'11111111-1111-4111-8111-111111111111',locationId:'22222222-2222-4222-8222-222222222222',name:'Clinic',address:'Address',phone:'+7000'}]}});
    const screen=await render(<ClinicCatalogScreen onClose={jest.fn()} onOpenClinic={onOpenClinic}/>);
    fireEvent.press(screen.getByText('Открыть клинику'));
    expect(onOpenClinic).toHaveBeenCalledWith({clinicId:'11111111-1111-4111-8111-111111111111',locationId:'22222222-2222-4222-8222-222222222222'});
  });
  it.each([
    [{isPending:true,isError:false},'Загружаем клиники'],
    [{isPending:false,isError:false,data:{clinics:[]}},'Сейчас нет клиник для онлайн-записи'],
    [{isPending:false,isError:true,refetch:jest.fn()},'Не удалось загрузить клиники'],
  ])('renders deterministic state %#',async(state,label)=>{mockUseQuery.mockReturnValue(state);expect((await render(<ClinicCatalogScreen onClose={jest.fn()} onOpenClinic={jest.fn()}/>)).getByText(label)).toBeTruthy();});
  it('retries a technical failure',async()=>{const refetch=jest.fn();mockUseQuery.mockReturnValue({isPending:false,isError:true,refetch});const screen=await render(<ClinicCatalogScreen onClose={jest.fn()} onOpenClinic={jest.fn()}/>);fireEvent.press(screen.getByText('Повторить'));expect(refetch).toHaveBeenCalledTimes(1);});
  it.each([[[],'Сейчас нет клиник для онлайн-записи'],[[{clinicId:'11111111-1111-4111-8111-111111111111',locationId:'22222222-2222-4222-8222-222222222222',name:'Stale',address:'Stale address',phone:null}],'Stale']])('never renders stale content as current on technical failure',async(clinics,staleText)=>{mockUseQuery.mockReturnValue({isPending:false,isError:true,refetch:jest.fn(),data:{clinics}});const screen=await render(<ClinicCatalogScreen onClose={jest.fn()} onOpenClinic={jest.fn()}/>);expect(screen.queryByText(staleText)).toBeNull();expect(screen.getByText('Не удалось загрузить клиники')).toBeTruthy();});
  it('filters authoritative clinic names and addresses and recovers an empty search',async()=>{mockUseQuery.mockReturnValue({isPending:false,isError:false,data:{clinics:[{clinicId:'a',locationId:'b',name:'Забота',address:'Лесная улица',phone:null},{clinicId:'c',locationId:'d',name:'ВетЛиния',address:'Морская улица',phone:null}]}});const view=await render(<ClinicCatalogScreen onClose={jest.fn()} onOpenClinic={jest.fn()}/>);await fireEvent.changeText(view.getByLabelText('Название клиники или адрес'),' ЛЕСНАЯ ');expect(view.getByText('Забота')).toBeTruthy();expect(view.queryByText('ВетЛиния')).toBeNull();await fireEvent.changeText(view.getByLabelText('Название клиники или адрес'),'нет такой клиники');expect(view.getByText('По этому запросу клиник не найдено')).toBeTruthy();await fireEvent.press(view.getByText('Сбросить поиск'));expect(view.getByText('ВетЛиния')).toBeTruthy();});

});

const C='11111111-1111-4111-8111-111111111111',L='22222222-2222-4222-8222-222222222222',S='33333333-3333-4333-8333-333333333333';
const clinic={clinicId:C,locationId:L,name:'Clinic',address:'Address',phone:null};
const intent={label:'Осмотр',offers:[{clinicId:C,locationId:L,serviceId:S}]};
const serviceSnapshot={clinicId:C,locationId:L,services:[{serviceId:S,name:'Осмотр',price:{kind:'INFORMATIONAL',amount:'1500.00',currency:'RUB'},supportedSpecies:['CAT']}]};
const available={observedAt:'2026-10-14T10:00:00Z',timezone:'Europe/Moscow',slots:[{startsAt:'2026-10-14T11:00:00Z',endsAt:'2026-10-14T11:30:00Z',localDate:'2026-10-14',localTime:'14:00'}]};
const success=(data:unknown)=>({isPending:false,isError:false,isFetching:false,data});
function offerQueries(serviceState=success(serviceSnapshot),availabilityState=success(available),clinics=[clinic]){
 mockUseQuery.mockImplementation((input:{queryKey:unknown[]})=>input.queryKey.includes('clinic-catalog')?success({clinics}):input.queryKey.includes('clinic-services')?serviceState:availabilityState);
}
describe('Clinic catalog selected-service data truth',()=>{
 it('shows informational price and actual future availability for the exact offer',async()=>{
  offerQueries();const open=jest.fn(),view=await render(<ClinicCatalogScreen serviceIntent={intent} petSpecies="CAT" onClose={jest.fn()} onOpenClinic={open}/>);
  expect(view.getByText(/Ориентировочно 1.*500/)).toBeTruthy();expect(view.getByText('Ближайшее окно: 14 октября в 14:00 · МСК')).toBeTruthy();expect(view.queryByText(/От 1/)).toBeNull();
  await fireEvent.press(view.getByText('Открыть клинику'));expect(open).toHaveBeenCalledWith({clinicId:C,locationId:L});
 });
 it('hides stale service price and availability when its read fails',async()=>{
  offerQueries({...success(serviceSnapshot),isError:true});const view=await render(<ClinicCatalogScreen serviceIntent={intent} onClose={jest.fn()} onOpenClinic={jest.fn()}/>);
  expect(view.queryByText(/1.*500/)).toBeNull();expect(view.queryByText(/Ближайшее окно/)).toBeNull();expect(view.getByText(/Условия услуги сейчас неизвестны/)).toBeTruthy();
 });
 it('does not display a mismatched clinic snapshot or request its availability',async()=>{
  offerQueries(success({...serviceSnapshot,locationId:C}));const view=await render(<ClinicCatalogScreen serviceIntent={intent} onClose={jest.fn()} onOpenClinic={jest.fn()}/>);
  expect(view.queryByText(/1.*500/)).toBeNull();expect(mockUseQuery.mock.calls.filter(([i])=>i.queryKey.includes('catalog-offer-availability')).at(-1)[0].enabled).toBe(false);
 });
 it.each([
  [{...success(available),isPending:true,data:undefined},'Проверяем свободное время…'],
  [{...success(available),isError:true},'Свободное время сейчас неизвестно.'],
  [success({...available,slots:[]}), 'На ближайшие 14 дней свободного времени нет.'],
 ])('distinguishes availability loading/error/empty %#',async(state,label)=>{
  offerQueries(success(serviceSnapshot),state);const view=await render(<ClinicCatalogScreen serviceIntent={intent} onClose={jest.fn()} onOpenClinic={jest.fn()}/>);
  expect(view.getByText(label)).toBeTruthy();expect(view.queryByText(/Ближайшее окно/)).toBeNull();
 });
 it('filters past instants using server observedAt',async()=>{
  offerQueries(success(serviceSnapshot),success({...available,observedAt:'2026-10-14T12:00:00Z'}));const view=await render(<ClinicCatalogScreen serviceIntent={intent} onClose={jest.fn()} onOpenClinic={jest.fn()}/>);
  expect(view.getByText('На ближайшие 14 дней свободного времени нет.')).toBeTruthy();
 });
 it('does not request slots or show cost for an unsupported pet species',async()=>{
  offerQueries();const view=await render(<ClinicCatalogScreen serviceIntent={intent} petSpecies="OTHER" onClose={jest.fn()} onOpenClinic={jest.fn()}/>);
  expect(view.getByText('Услуга недоступна для выбранного вида питомца.')).toBeTruthy();expect(view.queryByText(/1.*500/)).toBeNull();
  expect(mockUseQuery.mock.calls.filter(([i])=>i.queryKey.includes('catalog-offer-availability')).at(-1)[0].enabled).toBe(false);
 });
 it('bounds initial clinic cards to six and exposes the next six on explicit action',async()=>{
  const clinics=Array.from({length:25},(_,n)=>({...clinic,clinicId:'c'+n,locationId:'l'+n,name:'Clinic '+n}));offerQueries(success(serviceSnapshot),success(available),clinics);
  const view=await render(<ClinicCatalogScreen onClose={jest.fn()} onOpenClinic={jest.fn()}/>);expect(view.getAllByText('Открыть клинику')).toHaveLength(6);await fireEvent.press(view.getByText('Показать ещё клиники'));expect(view.getAllByText('Открыть клинику')).toHaveLength(12);
 });
});
