import {render,fireEvent,waitFor} from '@testing-library/react-native';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {GuestBookingScreen} from './GuestBookingScreen';
import {guestApi} from './guest-api';
import {ApiError} from '@/api/errors';
import {clinicServiceApi} from '@/clinics/clinic-service-api';
import {availabilityApi} from '@/clinics/availability-api';
jest.mock('./guest-api',()=>({guestApi:{bootstrap:jest.fn(),create:jest.fn(),read:jest.fn()}}));
jest.mock('./guest-receipt-store',()=>({saveGuestReceipt:jest.fn(async()=>undefined)}));
jest.mock('@/clinics/clinic-service-api',()=>({clinicServiceApi:{read:jest.fn()},supportsSpecies:()=>true}));
jest.mock('@/clinics/availability-api',()=>({availabilityApi:{read:jest.fn()}}));
const id='11111111-1111-4111-8111-111111111111',ctx={clinicId:id,locationId:id,serviceId:id,slotId:id,expectedSlotVersion:1},receipt={submission:'NOT_SENT',token:'gbr_'+'x'.repeat(43),idempotencyKey:id,expiresAt:'2026-11-18T00:00:00Z',context:ctx};
async function setup(){jest.clearAllMocks();(guestApi.bootstrap as jest.Mock).mockResolvedValue(receipt);(clinicServiceApi.read as jest.Mock).mockResolvedValue({name:'Test clinic',address:'Test address',services:[{serviceId:id,name:'Exam',price:{kind:'INFORMATIONAL',amount:'100.00',currency:'RUB'}}]});(availabilityApi.read as jest.Mock).mockResolvedValue({observedAt:'2026-10-18T00:00:00Z',timezone:'Europe/Moscow',slots:[{slotId:id,expectedVersion:1,startsAt:'2026-10-20T12:00:00Z',endsAt:'2026-10-20T12:30:00Z'}]});const onResult=jest.fn(),onBack=jest.fn(),view=await render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false,gcTime:Infinity}}})}><GuestBookingScreen context={ctx} onBack={onBack} onConflict={jest.fn()} onResult={onResult}/></QueryClientProvider>);await waitFor(()=>expect(view.getByText('Test clinic')).toBeTruthy());await waitFor(()=>expect(view.getByRole('button',{name:'Отправить заявку'})).toBeEnabled(),{timeout:3000});return{view,onResult,onBack};}
async function fill(view:Awaited<ReturnType<typeof setup>>['view']){await fireEvent.changeText(view.getByLabelText('Контактное имя'),'Test guest');await fireEvent.changeText(view.getByLabelText('Контактный телефон'),'+79991234567');await fireEvent.changeText(view.getByLabelText('Имя питомца'),'Test pet');await fireEvent.press(view.getByText('Собака'));for(const box of view.getAllByRole('checkbox'))await fireEvent.press(box);}
it('expands the compact visit without another bootstrap or booking submission',async()=>{
 const {view}=await setup();
 expect(view.queryByText('Test address')).toBeNull();
 await fireEvent.press(view.getByRole('button',{name:'Детали визита'}));
 expect(view.getByText('Test address')).toBeTruthy();
 await fireEvent.press(view.getByRole('button',{name:'Скрыть подробности'}));
 expect(view.queryByText('Test address')).toBeNull();
 expect(guestApi.bootstrap).toHaveBeenCalledTimes(1);expect(guestApi.create).not.toHaveBeenCalled();
});
it('shows the server visit details and returns to the slot picker without submitting',async()=>{
 const {view,onBack}=await setup();
 expect(view.getByText('Дата и время')).toBeTruthy();
 expect(view.getByText(/20 октября.*15:00/)).toBeTruthy();
 expect(view.getByText(/В клинике.*100/)).toBeTruthy();
 await fireEvent.press(view.getByRole('button',{name:'Изменить время'}));
 expect(onBack).toHaveBeenCalledTimes(1);
 expect(guestApi.create).not.toHaveBeenCalled();
});
it('requires explicit species, valid contact and both acknowledgements without calling booking',async()=>{const {view}=await setup();await fireEvent.press(view.getByRole('button',{name:'Отправить заявку'}));expect(guestApi.create).not.toHaveBeenCalled();expect(view.getByText('Выберите вид питомца')).toBeTruthy();expect(view.queryByText('Номер телефона для входа')).toBeNull();});
it('submits through guest API only after fresh checks and accepts only its authoritative result',async()=>{const {view,onResult}=await setup();(guestApi.create as jest.Mock).mockResolvedValue({booking:{status:'PENDING_CONFIRMATION'},receiptExpiresAt:'2026-11-18T00:00:00Z'});await fill(view);await fireEvent.press(view.getByRole('button',{name:'Отправить заявку'}));await waitFor(()=>expect(onResult).toHaveBeenCalledWith(expect.objectContaining({submission:'SUBMITTED'})));expect(guestApi.create).toHaveBeenCalledTimes(1);expect(guestApi.create).toHaveBeenCalledWith(receipt,expect.objectContaining({petSpecies:'DOG',termsAcknowledged:true,privacyAcknowledged:true}));expect(clinicServiceApi.read).toHaveBeenCalledTimes(2);});
it('keeps one command/key during uncertain submission and reads status before retry',async()=>{const {view,onResult}=await setup();(guestApi.create as jest.Mock).mockRejectedValueOnce(new ApiError('NETWORK','hidden')).mockResolvedValue({booking:{status:'PENDING_CONFIRMATION'},receiptExpiresAt:'2026-11-18T00:00:00Z'});(guestApi.read as jest.Mock).mockRejectedValue(new ApiError('UNEXPECTED_RESPONSE','hidden',404));await fill(view);await fireEvent.press(view.getByRole('button',{name:'Отправить заявку'}));await waitFor(()=>expect(view.getByRole('button',{name:'Проверить заявку'})).toBeTruthy());expect(view.getByRole('button',{name:'Изменить время'})).toBeDisabled();await fireEvent.press(view.getByRole('button',{name:'Проверить заявку'}));await waitFor(()=>expect(onResult).toHaveBeenCalled());const calls=(guestApi.create as jest.Mock).mock.calls;expect(calls).toHaveLength(2);expect(calls[0]).toEqual(calls[1]);expect(guestApi.read).toHaveBeenCalledTimes(1);});

it('allows a corrected command and fresh slot check after an authoritative rate rejection',async()=>{const {view,onResult}=await setup();(guestApi.create as jest.Mock).mockRejectedValueOnce(new ApiError('UNEXPECTED_RESPONSE','hidden',429)).mockResolvedValue({booking:{status:'PENDING_CONFIRMATION'},receiptExpiresAt:'2026-11-18T00:00:00Z'});await fill(view);await fireEvent.press(view.getByRole('button',{name:'Отправить заявку'}));await waitFor(()=>expect(view.getByText('Слишком много запросов. Подождите и повторите позже.')).toBeTruthy());await fireEvent.changeText(view.getByLabelText('Имя питомца'),'Другое имя');await fireEvent.press(view.getByRole('button',{name:'Отправить заявку'}));await waitFor(()=>expect(onResult).toHaveBeenCalled());expect((guestApi.create as jest.Mock).mock.calls[1][1].petName).toBe('Другое имя');expect(clinicServiceApi.read).toHaveBeenCalledTimes(3);});
