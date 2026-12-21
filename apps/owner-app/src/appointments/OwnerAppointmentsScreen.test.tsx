import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from '@/api/errors';
import { OwnerAppointmentsScreen } from './OwnerAppointmentsScreen';
jest.mock('./AlternativeDecision',()=>({AlternativeDecision:()=>null}));
const mockList=jest.fn(),mockRead=jest.fn(),mockCancel=jest.fn();
jest.mock('./appointments-api',()=>({appointmentsApi:{list:(...args:unknown[])=>mockList(...args),read:(...args:unknown[])=>mockRead(...args),cancel:(...args:unknown[])=>mockCancel(...args)}}));
jest.mock('@/session/SessionProvider',()=>({useSession:()=>({session:{cacheScope:'owner-a',opaqueCredential:'credential-a'}})}));
const holdId='11111111-1111-4111-8111-111111111111';
const fixture={holdId,state:'CONFIRMED',bucket:'ACTIVE',startsAt:'2020-10-20T10:00:00.000Z',endsAt:'2020-10-20T10:30:00.000Z',presentation:{tone:'success',label:'Подтверждена сервером',description:'Запись действующая'},clinic:{id:holdId,name:'Клиника',address:'Улица'},pet:{id:holdId,name:'Барсик',species:'CAT'},actions:{canReviewAlternative:false},service:{name:'Осмотр'},location:{address:'Улица',phone:null},timeline:[],cancellation:{canCancel:true,aggregateVersion:3,cancellationPolicyCode:'CLINIC_CONFIRMATION_REQUIRED_V1'}};
async function screen(initialHoldId?:string){return render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false,gcTime:0}}})}><OwnerAppointmentsScreen initialHoldId={initialHoldId} onBack={jest.fn()} onBook={jest.fn()}/></QueryClientProvider>);}
describe('Owner appointment screens',()=>{
 beforeAll(()=>Object.defineProperty(globalThis,'crypto',{configurable:true,value:{randomUUID:()=>holdId}}));
 beforeEach(()=>{mockList.mockReset().mockResolvedValue([fixture]);mockRead.mockReset().mockResolvedValue(fixture);mockCancel.mockReset().mockResolvedValue({});});
 it('uses server bucket rather than device clock to classify an active appointment',async()=>{const view=await screen();await waitFor(()=>expect(view.getByText('Подтверждена сервером')).toBeTruthy());await fireEvent.press(view.getByText('История'));await waitFor(()=>expect(view.getByText('История приёмов пока пуста')).toBeTruthy());});
 it('renders returned history and exact detail without fabricating clinical facts',async()=>{mockList.mockResolvedValue([{...fixture,bucket:'HISTORY',presentation:{tone:'success',label:'Отменена',description:'Отменена клиникой'}}]);const view=await screen();await waitFor(()=>expect(view.getByText('Предстоящих записей пока нет')).toBeTruthy());await fireEvent.press(view.getByText('История'));await waitFor(()=>expect(view.getByText('Отменена')).toBeTruthy());await fireEvent.press(view.getByRole('button',{name:/Открыть запись:/}));await waitFor(()=>expect(mockRead).toHaveBeenCalledWith('credential-a',holdId,expect.any(AbortSignal)));await waitFor(()=>expect(view.getByText(/Осмотр/)).toBeTruthy());});
 it('shows errors without claiming empty appointments',async()=>{mockList.mockRejectedValue(new ApiError('FORBIDDEN','denied',403));const view=await screen();await waitFor(()=>expect(view.getByText(/Актуальный статус неизвестен/)).toBeTruthy());expect(view.queryByText('Предстоящих записей пока нет')).toBeNull();});
 it('offers contact rather than an unavailable manual cancellation',async()=>{const view=await screen(holdId);await waitFor(()=>expect(view.getByText(/Для отмены подтверждённого приёма/)).toBeTruthy());expect(view.queryByText('Отменить запись')).toBeNull();expect(mockCancel).not.toHaveBeenCalled();});
 it('preserves an uncertain cancellation across detail/list navigation',async()=>{mockRead.mockResolvedValue({...fixture,cancellation:{...fixture.cancellation,cancellationPolicyCode:'ACTIVE_HOLD_RELEASE_V1'}});mockCancel.mockRejectedValue(new ApiError('TIMEOUT','unknown'));const view=await screen(holdId);await waitFor(()=>expect(view.getByText('Отменить запись')).toBeTruthy());await fireEvent.press(view.getByText('Отменить запись'));await fireEvent.press(view.getByText('Подтвердить отмену'));await waitFor(()=>expect(view.getByText(/Статус отмены неизвестен/)).toBeTruthy());await fireEvent.press(view.getByText('Обновить статус'));expect(mockCancel).toHaveBeenCalledTimes(1);expect(mockCancel).toHaveBeenCalledTimes(1);});
 it('shows actual informational cost and preserves an explicitly sourced from price',async()=>{mockRead.mockResolvedValue({...fixture,service:{name:'Осмотр · СИНТЕТИКА · от 1500 ₽; консультация',priceAmount:'1500',currency:'RUB'}});const view=await screen(holdId);await waitFor(()=>expect(view.getByText('Стоимость')).toBeTruthy());expect(view.getByText(/от 1.*500 ₽/)).toBeTruthy();expect(view.getByText(/Информационная стоимость/)).toBeTruthy();});
 it('omits cost when the response has no price',async()=>{const view=await screen(holdId);await waitFor(()=>expect(view.getByText(/Осмотр/)).toBeTruthy());expect(view.queryByText('Стоимость')).toBeNull();});
});

it('groups actual pending and confirmed records without inventing statuses or hiding either',async()=>{
 const pending={...fixture,holdId:'22222222-2222-4222-8222-222222222222',state:'MANUAL_CONFIRM_PENDING',pet:{...fixture.pet,name:'Ожидающий питомец'},presentation:{tone:'info',label:'Ожидаем клинику',description:'Сервер ожидает решение'}};
 mockList.mockResolvedValue([fixture,pending]);const view=await screen();await waitFor(()=>expect(view.getByText('Ожидают решения клиники')).toBeTruthy());expect(view.getByText('Подтверждены')).toBeTruthy();
 const cards=view.getAllByRole('button',{name:/Открыть запись:/});expect(cards).toHaveLength(2);expect(cards[0].props.accessibilityLabel).toContain('Ожидающий питомец');expect(cards[1].props.accessibilityLabel).toContain('Барсик');
});

it('makes the returned alternative action the primary detail status without confirming its proposed time',async()=>{
 mockRead.mockResolvedValue({...fixture,actions:{canReviewAlternative:true}});const view=await screen(holdId);
 await waitFor(()=>expect(view.getByText('Предложено другое время')).toBeTruthy());expect(view.queryByText('Подтверждена сервером')).toBeNull();expect(view.getByText(/Исходная запись показана отдельно/)).toBeTruthy();
});

it('shows pending request semantics and hides premature clinical fields and sharing',async()=>{
 mockRead.mockResolvedValue({...fixture,state:'MANUAL_CONFIRM_PENDING',appointmentId:null,clinicalWorkflow:{bookingState:'MANUAL_CONFIRM_PENDING',appointmentState:null,visitState:'NOT_STARTED',documentState:'NOT_CREATED',doctorName:null},cancellation:{...fixture.cancellation,cancellationPolicyCode:'ACTIVE_HOLD_RELEASE_V1'}});
 const v=await screen(holdId);await waitFor(()=>expect(v.getByText('Ожидает подтверждения')).toBeTruthy());expect(v.getByRole('header',{name:'Запрос на запись'})).toBeTruthy();expect(v.getByText('Отозвать запрос')).toBeTruthy();expect(v.queryByText('Отменить запись')).toBeNull();expect(v.queryByText('Не начался')).toBeNull();expect(v.queryByText('Не создано')).toBeNull();expect(v.queryByText('Медицинские данные для этого приёма')).toBeNull();expect(v.queryByText('Подготовка к визиту')).toBeNull();
});
it('shows preparation for confirmed future visit without premature clinical status',async()=>{
 mockRead.mockResolvedValue({...fixture,startsAt:'2099-11-01T09:00:00Z',endsAt:'2099-11-01T09:30:00Z',appointmentId:holdId,clinicalWorkflow:{bookingState:'CONFIRMED',appointmentState:'CONFIRMED',visitState:'NOT_STARTED',documentState:'NOT_CREATED',doctorName:null}});
 const v=await screen(holdId);await waitFor(()=>expect(v.getByRole('header',{name:'Вы записаны'})).toBeTruthy());expect(v.getByText('Подготовка к визиту')).toBeTruthy();expect(v.queryByText('Не начался')).toBeNull();expect(v.queryByText('Не создано')).toBeNull();
});

it.each(['CANCELLED_BY_CLINIC','CANCELLED_BY_USER','NO_SHOW','RESCHEDULE_PROPOSED'])('does not call a confirmed hold an upcoming visit when effective lifecycle is %s',async state=>{
 mockRead.mockResolvedValue({...fixture,startsAt:'2099-11-01T09:00:00Z',endsAt:'2099-11-01T09:30:00Z',appointmentId:holdId,appointmentLifecycle:{state,reasonText:null},clinicalWorkflow:{bookingState:'CONFIRMED',appointmentState:state,visitState:'NOT_STARTED',documentState:'NOT_CREATED',doctorName:null}});
 const v=await screen(holdId);await waitFor(()=>expect(v.getByRole('header',{name:'Детали записи'})).toBeTruthy());expect(v.queryByText('Вы записаны')).toBeNull();expect(v.queryByText('Подготовка к визиту')).toBeNull();
});
it('keeps completed visit facts without future preparation or active booking heading',async()=>{
 mockRead.mockResolvedValue({...fixture,appointmentId:holdId,clinicalWorkflow:{bookingState:'CONFIRMED',appointmentState:'CONFIRMED',visitState:'COMPLETED',documentState:'PUBLISHED',doctorName:'Врач'}});
 const v=await screen(holdId);await waitFor(()=>expect(v.getByText('Опубликовано')).toBeTruthy());expect(v.queryByText('Вы записаны')).toBeNull();expect(v.queryByText('Подготовка к визиту')).toBeNull();
});
