import {render,waitFor} from '@testing-library/react-native';
import {GuestReceiptScreen} from './GuestReceiptScreen';
import {guestApi} from './guest-api';
jest.mock('./guest-api',()=>({guestApi:{read:jest.fn()}}));
jest.mock('./guest-receipt-store',()=>({readGuestReceipts:jest.fn(async()=>[])}));
const receipt={submission:'SUBMITTED' as const,token:'gbr_'+'x'.repeat(43),idempotencyKey:'11111111-1111-4111-8111-111111111111',expiresAt:'2026-11-01T00:00:00Z',context:{clinicId:'c',locationId:'l',serviceId:'s',slotId:'t',expectedSlotVersion:1}};
it.each([['PENDING_CONFIRMATION','Запрос отправлен'],['CONFIRMED','Вы записаны'],['REJECTED','Клиника отклонила заявку'],['CANCELLED','Запись отменена'],['EXPIRED','Срок ожидания истёк'],['UNKNOWN','Статус уточняется']])('renders only authoritative %s',async(status,title)=>{
 (guestApi.read as jest.Mock).mockResolvedValue({status,startsAt:'2026-10-21T06:00:00Z',timezone:'Europe/Moscow',serviceName:'Приём',clinicName:'Клиника',address:'Тестовый адрес'});
 const view=await render(<GuestReceiptScreen receipt={receipt} onHome={jest.fn()} onBack={jest.fn()} onRegister={jest.fn()}/>);await waitFor(()=>expect(view.getByRole('header',{name:title})).toBeTruthy());if(status!=='CONFIRMED')expect(view.queryByText('Вы записаны')).toBeNull();
});
it('does not turn a failed read into confirmation',async()=>{(guestApi.read as jest.Mock).mockRejectedValue(new Error('private diagnostic'));const view=await render(<GuestReceiptScreen receipt={receipt} onHome={jest.fn()} onBack={jest.fn()} onRegister={jest.fn()}/>);await waitFor(()=>expect(view.getByText('Не удалось получить статус. Доступ мог истечь или соединение недоступно.')).toBeTruthy());expect(view.queryByText('Вы записаны')).toBeNull();expect(view.queryByText('private diagnostic')).toBeNull();});
