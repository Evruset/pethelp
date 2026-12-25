import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { OwnerBookingDetailScreen } from './OwnerBookingDetailScreen';
import { ownerBookingDetailApi } from './owner-booking-detail-api';
import { ApiError } from '@/api/errors';

jest.mock('@/session/SessionProvider', () => ({ useSession: () => ({ session: { opaqueCredential: 'credential', cacheScope: 'scope' } }) }));
const id = '11111111-1111-4111-8111-111111111111';
const item: any = { holdId:id,bucket:'ACTIVE',version:2,startsAt:'2026-09-20T09:00:00.000Z',endsAt:'2026-09-20T09:30:00.000Z',latestStatusUpdateAt:'2026-09-19T08:00:00.000Z',presentation:{label:'Запись подтверждена',description:'Клиника ждёт вас.',tone:'success'},clinic:{name:'VetHelp',address:'Москва'},location:{address:'Москва'},pet:{name:'Жучка',species:'DOG'},service:{name:'Осмотр',priceAmount:'1200.00',currency:'RUB'},timeline:[],actions:{canCancel:true},cancellation:{canCancel:true,aggregateVersion:2,safeReason:null} };
const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={new QueryClient({ defaultOptions:{queries:{retry:false,gcTime:Infinity}} })}>{children}</QueryClientProvider>;

beforeAll(() => Object.defineProperty(globalThis, 'crypto', { configurable: true, value: { randomUUID: () => '22222222-2222-4222-8222-222222222222' } }));
afterEach(() => jest.restoreAllMocks());

it('dismisses cancellation after the server deadline even on a skewed device clock', async () => {
  jest.useFakeTimers();
  try {
    jest.spyOn(ownerBookingDetailApi,'read').mockResolvedValue({...item,state:'CONFIRMED',serverNow:'2026-09-20T07:59:55.000Z',
      cancellation:{...item.cancellation,cancellationDeadlineAt:'2026-09-20T08:00:00.000Z'}});
    const cancel=jest.spyOn(ownerBookingDetailApi,'cancel').mockResolvedValue(undefined);
    const view=await render(<OwnerBookingDetailScreen bookingId={id} onBack={jest.fn()}/>,{wrapper});
    await fireEvent.press(await view.findByText('Отменить запись'));
    expect(view.getByText('Да, отменить')).toBeTruthy();
    await act(async()=>{jest.advanceTimersByTime(5001);});
    expect(view.queryByText('Да, отменить')).toBeNull();
    expect(view.queryByText('Отменить запись')).toBeNull();
    expect(view.getByText(/Срок самостоятельной отмены прошёл/)).toBeTruthy();
    expect(cancel).not.toHaveBeenCalled();
    await view.unmount();
  } finally {jest.useRealTimers();}
});

it('reads by identifier, confirms destructive action, and renders only authoritative CANCELLED readback', async () => {
  jest.spyOn(ownerBookingDetailApi,'read').mockResolvedValueOnce(item).mockResolvedValueOnce({ ...item, bucket:'HISTORY', presentation:{label:'Запись отменена',description:'Запись отменена.',tone:'neutral'}, actions:{canCancel:false}, cancellation:{...item.cancellation,canCancel:false}, version:3 });
  let accept!: () => void;
  const pending = new Promise<void>(resolve => { accept = resolve; });
  jest.spyOn(ownerBookingDetailApi,'cancel').mockReturnValue(pending);
  const view=await render(<OwnerBookingDetailScreen bookingId={id} onBack={jest.fn()}/>,{wrapper});
  await waitFor(() => expect(view.getByText('Запись подтверждена')).toBeTruthy()); await act(async () => fireEvent.press(view.getByText('Отменить запись')));
  expect(view.getByText('Отменить запись?')).toBeTruthy(); await fireEvent.press(view.getByText('Да, отменить'));
  expect(view.queryByText('Запись отменена')).toBeNull();
  await act(async () => { accept(); await pending; });
  await waitFor(() => expect(view.getByText('Запись отменена')).toBeTruthy()); expect(ownerBookingDetailApi.cancel).toHaveBeenCalledTimes(1); expect(view.queryByText('Отменить запись')).toBeNull();
});

it('refreshes stale state and never fabricates cancellation on conflict', async () => {
  jest.spyOn(ownerBookingDetailApi,'read').mockResolvedValue(item);
  jest.spyOn(ownerBookingDetailApi,'cancel').mockRejectedValue(new ApiError('CONFLICT','stale',409));
  const view=await render(<OwnerBookingDetailScreen bookingId={id} onBack={jest.fn()}/>,{wrapper}); await waitFor(() => expect(view.getByText('Запись подтверждена')).toBeTruthy()); await act(async () => fireEvent.press(view.getByText('Отменить запись'))); await fireEvent.press(view.getByText('Да, отменить'));
  await waitFor(() => expect(view.getByText('Запись уже изменилась')).toBeTruthy()); expect(view.queryByText('Запись отменена')).toBeNull(); await waitFor(()=>expect(ownerBookingDetailApi.read).toHaveBeenCalledTimes(2));
});
