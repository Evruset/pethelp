import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import PublicHomeScreen from '@/app/(public)/index';

jest.mock('@/auth/AuthJourneyProvider', () => ({
  useAuthJourney: () => ({
    phase: 'idle', phone: '', code: '', challenge: null, message: null, resumedIntent: null,
    start: jest.fn(), cancel: jest.fn(), setPhone: jest.fn(), setCode: jest.fn(), requestOtp: jest.fn(), verifyOtp: jest.fn(), resendOtp: jest.fn(), consumeResumedIntent: jest.fn(),
  }),
}));

jest.mock('@/session/SessionProvider',()=>({useSession:()=>({status:'public',session:null})}));
it('shows guest discovery before optional sign-in', async () => {
  const client=new QueryClient({defaultOptions:{queries:{retry:false,gcTime:0}}});const view = await render(<QueryClientProvider client={client}><PublicHomeScreen /></QueryClientProvider>);
  expect(view.getByRole('button',{name:'Войти'})).toBeTruthy();
  expect(view.getByRole('button',{name:'Найти клинику'})).toBeTruthy();expect(view.getByRole('button',{name:'Выбрать услугу'})).toBeTruthy();client.clear();
});
