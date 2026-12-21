import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import { AvailabilityScreen } from "./AvailabilityScreen";
const C = "11111111-1111-4111-8111-111111111111",
  L = "22222222-2222-4222-8222-222222222222",
  S = "33333333-3333-4333-8333-333333333333",
  T = "44444444-4444-4444-8444-444444444444";
const context = { clinicId: C, locationId: L, serviceId: S };
const slot = {
  slotId: T,
  startsAt: "2026-08-14T08:00:00.000Z",
  endsAt: "2026-08-14T08:30:00.000Z",
  localDate: "2026-08-14",
  localTime: "11:00",
  expectedVersion: 2,
};
const data = {
  observedAt: "2026-08-13T08:00:00.000Z",
  clinicName: "Clinic",
  serviceName: "Осмотр",
  timezone: "Europe/Moscow",
  horizonEndsAt: "2026-08-27T08:00:00.000Z",
  slots: [slot],
};
const mockUseQuery = jest.fn();
let mockServiceState:Record<string,unknown>;
beforeEach(()=>{mockServiceState={isError:false,isFetching:false,data:{services:[{serviceId:S,name:'Осмотр',price:{amount:'1200.00',currency:'RUB'},supportedSpecies:['DOG','CAT']}]}};});
jest.mock("@tanstack/react-query", () => ({
  useQuery: (input: {queryKey:string[]}) => {const result=mockUseQuery(input);return input.queryKey.includes('clinic-services')&&!result?.data?.services?mockServiceState:result;},
}));
jest.mock("@/session/SessionProvider", () => ({
  useSession: () => ({
    session: { cacheScope: "owner-a", opaqueCredential: "token-a" },
  }),
}));
describe("AvailabilityScreen", () => {
  it("restores only the exact retained slot/version and still refreshes before continuation", async () => {
    const onContinue=jest.fn(),refetch=jest.fn().mockResolvedValue({isError:false,data});
    mockUseQuery.mockReturnValue({isPending:false,isError:false,data,refetch});
    const screen=await render(<AvailabilityScreen context={context} initialSelection={{...context,slotId:T,expectedSlotVersion:2}} onBack={jest.fn()} onContinue={onContinue}/>);
    expect(screen.getByText('Выбрано: 14.08.2026 в 11:00')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button',{name:'Продолжить'}));
    await waitFor(()=>expect(refetch).toHaveBeenCalledTimes(1));
    expect(onContinue).toHaveBeenCalledWith({...context,slotId:T,expectedSlotVersion:2});
  });
  it("recovers from an empty schedule without offering checkout or creating a selection", async () => {
    const empty={...data,slots:[]};const onBack=jest.fn(),onContinue=jest.fn(),refetch=jest.fn().mockResolvedValue({isError:false,data:empty});
    mockUseQuery.mockReturnValue({isPending:false,isError:false,data:empty,refetch});
    const screen=await render(<AvailabilityScreen context={context} onBack={onBack} onContinue={onContinue}/>);
    expect(screen.queryByRole('button',{name:'Продолжить'})).toBeNull();
    await fireEvent.press(screen.getByRole('button',{name:'Обновить время'}));
    await waitFor(()=>expect(refetch).toHaveBeenCalledTimes(1));
    await fireEvent.press(screen.getByRole('button',{name:'Выбрать другую услугу'}));
    expect(onBack).toHaveBeenCalledTimes(1);expect(onContinue).not.toHaveBeenCalled();
  });
  it("does not offer cached slots while a background authority refresh is active", async () => {
    mockUseQuery.mockReturnValue({isPending:false,isError:false,isFetching:true,data,refetch:jest.fn()});
    const screen=await render(<AvailabilityScreen context={context} onBack={jest.fn()} onContinue={jest.fn()}/>);
    expect(screen.getByText("Обновляем доступное время")).toBeTruthy();expect(screen.queryByText("11:00")).toBeNull();
    expect(screen.getByRole("button",{name:"Продолжить"}).props.accessibilityState.disabled).toBe(true);
  });
  it("shows clinic-local time, selects exactly one and refreshes before handoff", async () => {
    const onContinue = jest.fn(),
      refetch = jest.fn().mockResolvedValue({ isError: false, data });
    mockUseQuery.mockReturnValue({
      isPending: false,
      isError: false,
      data,
      refetch,
    });
    const screen = await render(
      <AvailabilityScreen
        context={context}
        onBack={jest.fn()}
        onContinue={onContinue}
      />,
    );
    await fireEvent.press(screen.getByText("11:00"));
    await waitFor(() =>
      expect(screen.getByText("Выбрано: 14.08.2026 в 11:00")).toBeTruthy(),
    );
    await fireEvent.press(screen.getByText("Продолжить"));
    await waitFor(() =>
      expect(onContinue).toHaveBeenCalledWith({
        ...context,
        slotId: T,
        expectedSlotVersion: 2,
      }),
    );
    await waitFor(() =>
      expect(screen.getByText("Обновить время")).toBeTruthy(),
    );
    expect(refetch).toHaveBeenCalledTimes(1);
  });
  it("clears a slot that became unavailable", async () => {
    const onContinue = jest.fn(),
      refetch = jest
        .fn()
        .mockResolvedValue({ isError: false, data: { ...data, slots: [] } });
    mockUseQuery.mockReturnValue({
      isPending: false,
      isError: false,
      data,
      refetch,
    });
    const screen = await render(
      <AvailabilityScreen
        context={context}
        onBack={jest.fn()}
        onContinue={onContinue}
      />,
    );
    await fireEvent.press(screen.getByText("11:00"));
    await waitFor(() =>
      expect(screen.getByText("Выбрано: 14.08.2026 в 11:00")).toBeTruthy(),
    );
    await fireEvent.press(screen.getByText("Продолжить"));
    await waitFor(() =>
      expect(
        screen.getByText("Выбранное время больше недоступно. Выберите другое."),
      ).toBeTruthy(),
    );
    await waitFor(() =>
      expect(screen.getByText("Обновить время")).toBeTruthy(),
    );
    expect(onContinue).not.toHaveBeenCalled();
  });
  it("never continues on failed refresh with stale cached data", async () => {
    const onContinue = jest.fn(),
      refetch = jest.fn().mockResolvedValue({ isError: true, data });
    mockUseQuery.mockReturnValue({
      isPending: false,
      isError: false,
      data,
      refetch,
    });
    const screen = await render(
      <AvailabilityScreen
        context={context}
        onBack={jest.fn()}
        onContinue={onContinue}
      />,
    );
    await fireEvent.press(screen.getByText("11:00"));
    await waitFor(() =>
      expect(screen.getByText("Выбрано: 14.08.2026 в 11:00")).toBeTruthy(),
    );
    await fireEvent.press(screen.getByText("Продолжить"));
    await waitFor(() =>
      expect(
        screen.getByText("Не удалось проверить время. Повторите попытку."),
      ).toBeTruthy(),
    );
    await waitFor(() =>
      expect(screen.getByText("Обновить время")).toBeTruthy(),
    );
    expect(onContinue).not.toHaveBeenCalled();
  });
  it.each([
    [{ isPending: true, isError: false }, "Загружаем доступное время"],
    [
      { isPending: false, isError: false, data: { ...data, slots: [] } },
      "На ближайшие 14 дней свободного времени нет",
    ],
    [
      { isPending: false, isError: true, data, refetch: jest.fn() },
      "Не удалось загрузить доступное время",
    ],
  ])("renders state %# without stale content", async (state, label) => {
    mockUseQuery.mockReturnValue(state);
    const screen = await render(
      <AvailabilityScreen
        context={context}
        onBack={jest.fn()}
        onContinue={jest.fn()}
      />,
    );
    expect(screen.getByText(label)).toBeTruthy();
    if (state.isError) expect(screen.queryByText("11:00")).toBeNull();
  });
  it("single-flights Continue and ignores a late result after authority replacement", async () => {
    let resolve!: (value: unknown) => void;
    const deferred = new Promise((value) => {
      resolve = value;
    });
    const onContinue = jest.fn();
    const refetch = jest.fn().mockReturnValue(deferred);
    const second = {
      ...slot,
      slotId: "55555555-5555-4555-8555-555555555555",
      localTime: "12:00",
      startsAt:"2026-08-14T09:00:00.000Z",endsAt:"2026-08-14T09:30:00.000Z",
    };
    const both = { ...data, slots: [slot, second] };
    mockUseQuery.mockReturnValue({
      isPending: false,
      isError: false,
      data: both,
      refetch,
    });
    const screen = await render(
      <AvailabilityScreen
        authorityGeneration="session-a"
        context={context}
        onBack={jest.fn()}
        onContinue={onContinue}
      />,
    );
    await fireEvent.press(screen.getByText("11:00"));
    await waitFor(() =>
      expect(screen.getByText("Выбрано: 14.08.2026 в 11:00")).toBeTruthy(),
    );
    await fireEvent.press(screen.getByText("Продолжить"));
    await fireEvent.press(screen.getByText("Продолжить"));
    await waitFor(() =>
      expect(
        screen
          .getAllByRole("radio")
          .every((item) => item.props.accessibilityState.disabled),
      ).toBe(true),
    );
    await fireEvent.press(screen.getByRole("button",{name:"День, 1 вариантов, показать"}));
    expect(screen.queryByText("12:00")).toBeNull();
    expect(refetch).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Выбрано: 14.08.2026 в 12:00")).toBeNull();
    expect(
      screen.getByLabelText("Выбор доступного времени").props.accessibilityRole,
    ).toBe("radiogroup");
    await screen.rerender(
      <AvailabilityScreen
        authorityGeneration="session-b"
        context={context}
        onBack={jest.fn()}
        onContinue={onContinue}
      />,
    );
    await act(async () => { resolve({ isError: false, data: both }); });
    await waitFor(() => expect(onContinue).not.toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole('button', { name: 'Назад к услугам' }).props.accessibilityState.disabled).toBe(false));
    refetch.mockResolvedValue({ isError: false, data: both });
    await fireEvent.press(screen.getByText('11:00'));
    await fireEvent.press(screen.getByText('Продолжить'));
    await waitFor(() => expect(onContinue).toHaveBeenCalledTimes(1));
  });
});


describe("date picker authority", () => {
  it("shows only the chosen day's slots and clears selection when the day changes", async () => {
    const later = { ...slot, slotId: '55555555-5555-4555-8555-555555555555', startsAt: '2026-08-15T09:00:00Z', endsAt: '2026-08-15T09:30:00Z', localDate: '2026-08-15', localTime: '12:00' };
    mockUseQuery.mockReturnValue({ isPending: false, isError: false, data: { ...data, slots: [later, slot] }, refetch: jest.fn() });
    const screen = await render(<AvailabilityScreen context={context} onBack={jest.fn()} onContinue={jest.fn()}/>);
    await waitFor(()=>expect(screen.getAllByRole('radio')).toHaveLength(1));
    expect(screen.queryByText('12:00')).toBeNull();
    await fireEvent.press(screen.getByText('11:00'));
    await waitFor(()=>expect(screen.getByRole('button', { name: 'Продолжить' }).props.accessibilityState.disabled).toBe(false));
    await fireEvent.press(screen.getByRole('button',{name:'Дата 15.08.2026'}));
    await waitFor(()=>expect(screen.queryByText('11:00')).toBeNull());
    expect(screen.getByText('12:00')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Продолжить' }).props.accessibilityState.disabled).toBe(true);
  });
});

 it('collapses equivalent resource times while preserving the restored exact slot and version',async()=>{
  const second={...slot,slotId:'55555555-5555-4555-8555-555555555555',expectedVersion:4};const snapshot={...data,slots:[slot,second]},onContinue=jest.fn();
  mockUseQuery.mockReturnValue({isPending:false,isError:false,data:snapshot,refetch:jest.fn().mockResolvedValue({isError:false,data:snapshot})});
  const screen=await render(<AvailabilityScreen context={context} initialSelection={{...context,slotId:second.slotId,expectedSlotVersion:4}} onBack={jest.fn()} onContinue={onContinue}/>);
  await waitFor(()=>expect(screen.getAllByRole('radio')).toHaveLength(1));await fireEvent.press(screen.getByRole('button',{name:'Продолжить'}));
  await waitFor(()=>expect(onContinue).toHaveBeenCalledWith({...context,slotId:second.slotId,expectedSlotVersion:4}));
 });

 it('shows scoped service cost and chosen pet without turning an informational amount into a fixed quote',async()=>{
  mockUseQuery.mockImplementation((input:{queryKey:unknown[]})=>input.queryKey.includes('clinic-services')?{isPending:false,isError:false,isFetching:false,data:{services:[{serviceId:S,name:'Осмотр',price:{kind:'INFORMATIONAL',amount:'1500.00',currency:'RUB'}}]}}:{isPending:false,isError:false,data,refetch:jest.fn()});
  const screen=await render(<AvailabilityScreen context={context} petName="Барсик" onBack={jest.fn()} onContinue={jest.fn()}/>);
  expect(screen.getAllByText(/Ориентировочно 1.*500/).length).toBeGreaterThan(0);expect(screen.getByText(/для Барсик/)).toBeTruthy();expect(screen.queryByText(/От 1.*500/)).toBeNull();
 });
 it('hides stale service cost after its read fails while retaining independent availability state',async()=>{
  mockUseQuery.mockImplementation((input:{queryKey:unknown[]})=>input.queryKey.includes('clinic-services')?{isPending:false,isError:true,data:{services:[{serviceId:S,name:'Осмотр',price:{kind:'INFORMATIONAL',amount:'1500.00',currency:'RUB'}}]}}:{isPending:false,isError:false,data,refetch:jest.fn()});
  const screen=await render(<AvailabilityScreen context={context} onBack={jest.fn()} onContinue={jest.fn()}/>);
  expect(screen.queryByText(/Ориентировочно/)).toBeNull();expect(screen.getByText('11:00')).toBeTruthy();
 });

 it('keeps legitimate clinic-local night slots and opens later periods without changing their instant/version',async()=>{
 const night={...slot,slotId:'66666666-6666-4666-8666-666666666666',startsAt:'2026-08-13T22:00:00Z',endsAt:'2026-08-13T22:30:00Z',localTime:'01:00',expectedVersion:7};const snapshot={...data,slots:[slot,night]};const onContinue=jest.fn();mockUseQuery.mockReturnValue({isPending:false,isError:false,data:snapshot,refetch:jest.fn().mockResolvedValue({data:snapshot,isError:false})});const view=await render(<AvailabilityScreen context={context} onBack={jest.fn()} onContinue={onContinue}/>);
 expect(view.getByText('01:00')).toBeTruthy();expect(view.queryByText('11:00')).toBeNull();await fireEvent.press(view.getByRole('button',{name:'Утро, 1 вариантов, показать'}));expect(view.getByText('11:00')).toBeTruthy();await fireEvent.press(view.getByRole('button',{name:'Ночь, 1 вариантов, показать'}));await fireEvent.press(view.getByText('01:00'));await fireEvent.press(view.getByRole('button',{name:'Продолжить'}));await waitFor(()=>expect(onContinue).toHaveBeenCalledWith({...context,slotId:night.slotId,expectedSlotVersion:7}));
 });

describe('profile pet eligibility after direct service handoff',()=>{
 it('blocks unsupported species without requiring repeated service selection',async()=>{
  mockUseQuery.mockReturnValue({isPending:false,isError:false,data,refetch:jest.fn()});
  const forward=jest.fn(),v=await render(<AvailabilityScreen context={context} petSpecies="OTHER" onBack={jest.fn()} onContinue={forward}/>);
  expect(v.getByText('Услуга недоступна для выбранного вида питомца. Выберите другую услугу.')).toBeTruthy();
  await fireEvent.press(v.getByText('11:00'));await fireEvent.press(v.getByText('Продолжить'));expect(forward).not.toHaveBeenCalled();
  expect(v.getByRole('button',{name:'Продолжить'}).props.accessibilityState.disabled).toBe(true);
 });
 it('shows authoritative manual confirmation before checkout',async()=>{
  mockUseQuery.mockReturnValue({isPending:false,isError:false,data:{...data,confirmationMode:'MANUAL_REQUEST'}});
  const v=await render(<AvailabilityScreen context={context} onBack={jest.fn()} onContinue={jest.fn()}/>);
  expect(v.getByText('По запросу · клиника должна подтвердить время')).toBeTruthy();
 });
});
