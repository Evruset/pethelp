import {designTokens as d} from '@/ui/owner-theme';
import {CheckoutPetSelector} from './CheckoutPetSelector';
import {OwnerColumns,OwnerIcon,useOwnerViewport} from '@/ui/OwnerLayout';
import {clinicName,serviceDisplay,timezoneLabel} from '@/ui/product-display';
import { formatPrice } from '@/ui/format-price';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Text, View } from 'react-native';
import { ApiError } from '@/api/errors';
import { availabilityApi, type AvailabilityHandoff, type AvailabilitySnapshot } from '@/clinics/availability-api';
import { clinicServiceApi, supportsSpecies, type ClinicServiceSnapshot } from '@/clinics/clinic-service-api';
import type { Pet } from '@/pets/pet-api';
import { useSession } from '@/session/SessionProvider';
import { Button, Screen, StateMessage } from '@/ui/primitives';
import { bookingApi, type BookingCommand, type BookingResult } from './booking-api';

const randomKey = () => {
  const value = globalThis.crypto?.randomUUID?.();
  if (!value) throw new Error('SECURE_RANDOM_UNAVAILABLE');
  return value;
};

export function BookingReviewScreen({ petId, context, authorityGeneration, onBack, onConflict, onDone, onOpenAppointment, availablePets, onPetChange }: {
  petId: string|null; availablePets?:Pet[]; onPetChange?(id:string):void; context: AvailabilityHandoff; authorityGeneration: string; onBack(): void; onConflict(): void; onDone?(): void; onOpenAppointment?(holdId: string): void;
}) {
  const {mobile,desktop}=useOwnerViewport();
  const { session } = useSession();
  const queryClient = useQueryClient();
  const [result, setResult] = useState<BookingResult | null>(null);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<'conflict'|'conditions'|'identity'|'technical'|'uncertain'|null>(null);
  const idempotencyKey = useRef(randomKey());
  const generation = useRef(0);
  const inFlight = useRef(false);
  const commandSent = useRef(false);
  const pendingCommand=useRef<BookingCommand|null>(null);
  const submittedPet=useRef<Pet|null>(null);
  const petOperation=useRef(false);
  const [petBusy,setPetBusy]=useState(false);
  useEffect(() => () => { generation.current += 1; inFlight.current = false; }, [authorityGeneration]);

  const pets = availablePets ?? queryClient.getQueryData<Pet[]>(['owner', session?.cacheScope, 'pets']) ?? [];
  const clinic = queryClient.getQueryData<ClinicServiceSnapshot>(['owner', session?.cacheScope, 'clinic-services', context.clinicId, context.locationId]);
  const availability = queryClient.getQueryData<AvailabilitySnapshot>(['owner', session?.cacheScope, 'session', authorityGeneration, 'availability', context.clinicId, context.locationId, context.serviceId]);
  const pet = pets.find((item) => item.petId === petId);
  const service = clinic?.services.find((item) => item.serviceId === context.serviceId);
  const slot = availability?.slots.find((item) => item.slotId === context.slotId && item.expectedVersion === context.expectedSlotVersion);
  const completeContext = Boolean(session && clinic && service && availability && slot);
  const complete = Boolean(completeContext && pet && service && supportsSpecies(service,pet.species));
  const command = useMemo(() => ({ petId:petId??'', ...context }), [context, petId]);

  const submit = async () => {
    if (!session || !complete || petOperation.current || inFlight.current || result) return;
    inFlight.current = true; setSending(true); setFailure(null);
    const request = ++generation.current;
    try {
      // Retry an ambiguous command unchanged: its own hold may have consumed the slot.
      if (!commandSent.current) {
        const [freshClinic, freshAvailability] = await Promise.all([
          clinicServiceApi.read(session.opaqueCredential, context.clinicId, context.locationId),
          availabilityApi.read(session.opaqueCredential, context),
        ]);
        if (generation.current !== request) return;
        const freshService = freshClinic.services.find(item => item.serviceId === context.serviceId);
        const freshSlot = freshAvailability.slots.find(item => item.slotId === context.slotId && item.expectedVersion === context.expectedSlotVersion && Date.parse(item.startsAt) > Date.parse(freshAvailability.observedAt));
        if (!freshService || !supportsSpecies(freshService,pet!.species) || freshService.name !== service!.name || JSON.stringify(freshService.price) !== JSON.stringify(service!.price)) {setFailure('conditions');return;}
        if (!freshSlot) {setFailure('conflict');return;}
        pendingCommand.current=command;submittedPet.current=pet!;commandSent.current = true;
      }
      const created = await bookingApi.create(session.opaqueCredential, pendingCommand.current!, idempotencyKey.current);
      if (generation.current === request) setResult(created);
    } catch (error) {
      if (generation.current !== request) return;
      if (error instanceof ApiError && error.safeCode === 'BOOKING_STATE_CONFLICT') setFailure('conflict');
      else if (error instanceof ApiError && error.safeCode === 'IDEMPOTENCY_CONFLICT') setFailure('identity');
      else if ((error instanceof ApiError && error.status === 409) || (typeof error === 'object' && error !== null && (error as { status?: unknown }).status === 409)) setFailure('conflict');
      else if (error instanceof ApiError && (error.kind === 'TIMEOUT' || error.kind === 'NETWORK')) setFailure(commandSent.current ? 'uncertain' : 'technical');
      else if (error instanceof ApiError && error.status && error.status < 500) setFailure('technical');
      else setFailure(commandSent.current ? 'uncertain' : 'technical');
    } finally {
      if (generation.current === request) setSending(false);
      inFlight.current = false;
    }
  };

  if (result) return <Screen navigation={false} title="Результат записи" footer={onOpenAppointment?<Button label="Открыть запись" onPress={()=>onOpenAppointment(result.holdId)}/>:undefined}>
    <OwnerColumns primary={<View style={{gap:d.space.component,backgroundColor:'#fff',padding:mobile?0:24,borderRadius:20}}>
    <View accessibilityRole="summary" style={{alignItems:'center',gap:d.space.control,paddingTop:d.space.tight,paddingBottom:d.space.component}}>
      <View accessible={false} style={{width:64,height:64,borderRadius:16,backgroundColor:result.status==='CONFIRMED'?'#e6f2ee':'#fff0df',alignItems:'center',justifyContent:'center'}}><OwnerIcon name={result.status==='CONFIRMED'?'check':'clock'} size={24} color={result.status==='CONFIRMED'?'#187b5a':'#8e5a21'}/></View>
      <Text accessibilityRole="header" style={{fontSize:d.type.title.size,lineHeight:d.type.title.line,fontWeight:'700',textAlign:'center',color:'#19263d'}}>{result.status === 'CONFIRMED' ? 'Вы записаны' : 'Запрос отправлен'}</Text>
      <Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,textAlign:'center',color:'#52657d'}}>{result.status === 'CONFIRMED' ? 'Клиника подтвердила выбранное время. Подробности и актуальный статус — в ваших записях.' : 'Это ещё не подтверждённая запись. Клиника рассмотрит заявку; актуальный статус доступен в ваших записях.'}</Text>
    </View>
    </View>} secondary={<View style={{gap:d.space.component,backgroundColor:'#fff',padding:mobile?0:24,borderRadius:20}}>
    <View style={{gap:d.space.control,paddingVertical:d.space.component,borderTopWidth:1,borderBottomWidth:1,borderColor:'#edf0f4'}}><View style={{flexDirection:'row',justifyContent:'space-between',gap:d.space.control}}><Text style={{flex:1,fontWeight:'600'}}>{(submittedPet.current??pet)?.name}{service?` · ${serviceDisplay(service.name).name}`:''}</Text><Text style={{maxWidth:'40%',textAlign:'right',fontWeight:'600'}}>{slot?.localDate} · {slot?.localTime} · {timezoneLabel(availability?.timezone??'UTC')}</Text></View><Text style={{color:'#52657d'}}>{clinic?clinicName(clinic.name):''}{clinic?.address?` · ${clinic.address}`:''}</Text></View>
    {result.status!=='CONFIRMED'?<View style={{gap:d.space.tight,padding:d.space.component,borderRadius:12,backgroundColor:'#fff0df'}}><Text style={{fontWeight:'600',color:'#19263d'}}>Ожидает подтверждения</Text><Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:'#52657d'}}>Выбранное время ещё не подтверждено. Решение клиники будет доступно в деталях заявки.</Text></View>:null}

    {onDone ? <Button label="На главную" variant="ghost" onPress={onDone} /> : null}
</View>}/>

  </Screen>;

  return <Screen summaryActions navigation={false} title="Запись на приём" footer={completeContext?<Button label={sending ? 'Отправляем…' : failure === 'uncertain' ? 'Проверить заявку' : 'Отправить заявку'} disabled={!complete || petBusy || sending || failure === 'conflict' || failure === 'conditions' || failure === 'identity'} onPress={() => { void submit(); }} />:undefined} backLabel="Назад к времени" backDisabled={petBusy || sending || failure === 'uncertain'} onBack={!result ? () => { generation.current += 1; onBack(); } : undefined}>
    {!completeContext ? <StateMessage kind="error" title="Данные записи устарели. Вернитесь и выберите время заново." action={<Button label="Выбрать другое время" onPress={onConflict}/>} /> : <>
      <OwnerColumns primary={<View style={{gap:d.space.component,backgroundColor:'#fff',padding:mobile?0:24,borderRadius:20}}>
      {onPetChange&&session?<CheckoutPetSelector pets={pets} selectedId={petId} service={service} credential={session.opaqueCredential} onOperationChange={busy=>{petOperation.current=busy;setPetBusy(busy);}} locked={sending||commandSent.current||Boolean(result)} onSelect={onPetChange} onCreated={created=>{queryClient.setQueryData<Pet[]>(['owner',session.cacheScope,'pets'],(current=[])=>current.some(p=>p.petId===created.petId)?current:[...current,created]);onPetChange(created.petId);}}/>:null}
      <Text accessibilityRole="header" style={{fontSize:d.type.section.size,fontWeight:'700',color:'#19263d'}}>Детали приёма</Text>
      <View style={{flexDirection:desktop?'row':'column',flexWrap:'wrap',gap:desktop?d.space.component:0}}>{[
        ...(onPetChange?[]:[['Питомец',pet?.name??'Выберите питомца выше']]),['Услуга',serviceDisplay(service!.name).name],['Клиника',clinicName(clinic!.name)],['Адрес',clinic!.address],
        ['Время',`${new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(`${slot!.localDate}T12:00:00Z`))} · ${slot!.localTime} · ${timezoneLabel(availability!.timezone)}`],
      ].map(([label,value])=><View key={label} style={{width:desktop?'48%':'100%',flexDirection:desktop?'column':'row',alignItems:'flex-start',justifyContent:'space-between',gap:d.space.tight,paddingVertical:d.space.control,borderBottomWidth:1,borderColor:'#edf0f4'}}><Text style={{fontSize:d.type.label.size,color:'#52657d'}}>{label}</Text><Text style={{fontSize:d.type.label.size,fontWeight:'600',textAlign:desktop?'left':'right',maxWidth:desktop?'100%':'68%',color:'#19263d'}}>{value}</Text></View>)}</View>
      </View>} secondary={<View style={{gap:d.space.component,backgroundColor:'#fff',padding:mobile?0:24,borderRadius:20}}>
      <Text accessibilityRole="header" style={{fontSize:d.type.section.size,fontWeight:'700',marginTop:d.space.tight,color:'#19263d'}}>Стоимость</Text>
      <View style={{gap:d.space.control,paddingVertical:d.space.component,borderTopWidth:1,borderBottomWidth:1,borderColor:'#edf0f4'}}><View style={{flexDirection:'row',justifyContent:'space-between',gap:d.space.component}}><Text style={{flex:1,color:'#52657d',fontSize:d.type.label.size}}>{serviceDisplay(service!.name).name}</Text><Text style={{fontWeight:'600',maxWidth:'48%',textAlign:'right',fontSize:d.type.label.size}}>{serviceDisplay(service!.name,service!.price.amount).fromPrice?'От':'Ориентировочно'} {formatPrice(service!.price.amount,service!.price.currency)}</Text></View><Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:'#52657d'}}>{serviceDisplay(service!.name).additionalCostConditions??'Состав услуги и дополнительные расходы уточняйте в клинике.'}</Text></View>
      <View style={{padding:d.space.control,borderRadius:12,backgroundColor:'#f3f6fb'}}><Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:'#52657d'}}>{availability?.confirmationMode==='MANUAL_REQUEST'?'По запросу: клиника должна подтвердить выбранное время.':availability?.confirmationMode==='AUTO_CONFIRM_PUBLISHED_SLOT'?'Клиника подтверждает запись автоматически после проверки времени.':'Результат и необходимость подтверждения покажем после проверки заявки.'}</Text></View>
      {failure === 'conflict' ? <StateMessage kind="error" title="Это время уже недоступно. Выберите другое." action={<Button label="Выбрать другое время" onPress={onConflict}/>} /> : null}
      {failure === 'conditions' ? <StateMessage kind="conflict" title="Условия услуги изменились. Вернитесь к выбору и проверьте услугу и стоимость." action={<Button label="Вернуться к услугам" onPress={onConflict}/>} /> : null}
      {failure === 'identity' ? <StateMessage kind="error" title="Данные заявки изменились. Вернитесь к выбору и начните отправку заново." action={<Button label="Вернуться к выбору" onPress={onBack}/>} /> : null}
      {failure === 'uncertain' ? <StateMessage kind="error" title="Ответ не получен. Проверьте эту же заявку — новую отправлять не нужно." /> : null}
      {failure === 'technical' ? <StateMessage kind="error" title="Не удалось отправить заявку. Повторите попытку." /> : null}
</View>}/>

    </>}
  </Screen>;
}
