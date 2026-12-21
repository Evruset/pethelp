import {designTokens as d} from '@/ui/owner-theme';
import {useOwnerViewport} from '@/ui/OwnerLayout';
import {designTokens} from '@/ui/owner-theme';
import {clinicName,serviceDisplay,timezoneLabel} from '@/ui/product-display';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/api/errors';
import { useSession } from '@/session/SessionProvider';
import { Button, Card, Screen, StateMessage, StatusBadge } from '@/ui/primitives';
import { appointmentsApi, type Appointment, type AppointmentDetail } from './appointments-api';

import { AlternativeDecision } from './AlternativeDecision';
import { MedicalSharingScreen } from '@/medical-sharing/MedicalSharingScreen';

import {appointmentDate} from './appointment-date';
export function AppointmentCard({ appointment, onPress, compact=false }: { appointment: Appointment; onPress(): void;compact?:boolean }) {
  const dateParts=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',timeZone:appointment.timezone??'UTC'}).formatToParts(new Date(appointment.startsAt));
  if(compact)return <Pressable accessibilityRole="button" accessibilityLabel={`Открыть запись: ${appointment.pet.name}, ${clinicName(appointment.clinic.name)}, ${appointmentDate(appointment.startsAt,appointment.timezone)}`} onPress={onPress}><Card compact><View style={{flexDirection:'row',gap:d.space.control,alignItems:'flex-start'}}><View style={{width:52,paddingVertical:d.space.tight,borderRadius:10,backgroundColor:'#f3f6fb',alignItems:'center'}}><Text style={{fontSize:d.type.section.size,fontWeight:'700',color:'#19263d'}}>{dateParts.find(p=>p.type==='day')?.value}</Text><Text style={{fontSize:d.type.caption.size,color:'#52657d'}}>{dateParts.find(p=>p.type==='month')?.value}</Text></View><View style={{flex:1,gap:d.space.tight}}><Text style={{fontWeight:'600',fontSize:d.type.body.size}}>{new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:appointment.timezone??'UTC'}).format(new Date(appointment.startsAt))} · {timezoneLabel(appointment.timezone??'UTC')}</Text><Text style={{fontSize:d.type.label.size,color:'#52657d'}}>{appointment.pet.name} · {clinicName(appointment.clinic.name)}</Text><StatusBadge label={appointment.presentation.label} tone={appointment.presentation.tone}/></View><Text style={{color:'#2467E8'}}>›</Text></View></Card></Pressable>;
  return <Pressable accessibilityRole="button" accessibilityLabel={`Открыть запись: ${appointment.pet.name}, ${clinicName(appointment.clinic.name)}, ${appointmentDate(appointment.startsAt,appointment.timezone)}`} onPress={onPress}>
    <Card><View style={{ gap:d.space.tight }}><StatusBadge label={appointment.presentation.label} tone={appointment.presentation.tone}/><Text style={{ fontSize:d.type.section.size, fontWeight: '600' }}>{appointmentDate(appointment.startsAt,appointment.timezone)}</Text><Text>{appointment.pet.name} · {clinicName(appointment.clinic.name)}</Text><Text>{appointment.clinic.address}</Text><Text style={{ color: '#2467E8' }}>Подробнее →</Text></View></Card>
  </Pressable>;
}
export function OwnerAppointmentsScreen({ onBack, onBook, initialHoldId, petId }: { onBack(): void; onBook(): void; initialHoldId?: string; petId?: string }) {
  const {mobile}=useOwnerViewport();
  const { session } = useSession();
  const cache = useQueryClient();
  const [selected, setSelected] = useState(initialHoldId ?? null);
  const [tab, setTab] = useState<'upcoming' | 'history'>('upcoming');
  const query = useQuery({ queryKey: ['owner', session?.cacheScope, 'appointments'], enabled: Boolean(session), queryFn: ({ signal }) => appointmentsApi.list(session!.opaqueCredential, signal) });
  if (selected) return <AppointmentDetails key={`${session?.cacheScope}:${selected}`} holdId={selected} onBack={() => setSelected(null)} onBook={onBook}/>;
  const items = !query.isError ? query.data?.filter(item => (!petId || item.pet.id === petId) && (tab === 'history' ? item.bucket === 'HISTORY' : item.bucket !== 'HISTORY')).sort((a,b) => tab === 'history' ? b.startsAt.localeCompare(a.startsAt) : a.startsAt.localeCompare(b.startsAt)) : undefined;
  return <Screen title="Мои записи" onBack={()=>{void cache.invalidateQueries({queryKey:['owner',session?.cacheScope,'appointments']});onBack();}} backLabel="На главную">
    <View style={{flexDirection:'row',gap:d.space.tight,padding:d.space.micro,borderRadius:12,backgroundColor:'#f3f6fb'}}><View style={{flex:1,backgroundColor:tab==='upcoming'?'#fff':'transparent',borderRadius:8}}><Button label="Предстоящие" variant="ghost" onPress={() => setTab('upcoming')}/></View><View style={{flex:1,backgroundColor:tab==='history'?'#fff':'transparent',borderRadius:8}}><Button label="История" variant="ghost" onPress={() => setTab('history')}/></View></View>
    {query.isPending ? <StateMessage kind="loading" title="Загружаем записи"/> : null}
    {query.isError ? <StateMessage kind="error" title="Не удалось обновить записи. Актуальный статус неизвестен." action={<Button label="Повторить" onPress={() => { void query.refetch(); }}/>} /> : null}
    {items?.length === 0 ? <StateMessage kind="empty" title={tab === 'history' ? 'История приёмов пока пуста' : 'Предстоящих записей пока нет'} action={<Button label="Записать питомца" onPress={onBook}/>} /> : null}
    {items?.some(item=>item.bucket==='REQUIRES_ACTION')?<Text style={{fontWeight:'600',color:'#65409c'}}>Некоторым записям требуется ваше решение — откройте детали.</Text>:null}
    {(tab==='history'?[{label:'История приёмов',items:items??[]}]:[
      {label:'Требуют вашего решения',items:items?.filter(item=>item.bucket==='REQUIRES_ACTION')??[]},
      {label:'Ожидают решения клиники',items:items?.filter(item=>item.bucket!=='REQUIRES_ACTION'&&item.state==='MANUAL_CONFIRM_PENDING')??[]},
      {label:'Подтверждены',items:items?.filter(item=>item.bucket!=='REQUIRES_ACTION'&&item.state==='CONFIRMED')??[]},
      {label:'Другие действующие заявки',items:items?.filter(item=>item.bucket!=='REQUIRES_ACTION'&&item.state!=='MANUAL_CONFIRM_PENDING'&&item.state!=='CONFIRMED')??[]},
    ]).filter(group=>group.items.length>0).map(group=><View key={group.label} style={{gap:d.space.control}}><Text accessibilityRole="header" style={{fontSize:d.type.section.size,fontWeight:'600',color:'#19263d'}}>{group.label}</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:d.space.component,justifyContent:'space-between'}}>{group.items.map(item=><View key={item.holdId} style={{width:mobile?'100%':'48%'}}><AppointmentCard compact appointment={item} onPress={()=>setSelected(item.holdId)}/></View>)}</View></View>)}
    <Button label="Обновить записи" variant="secondary" disabled={query.isFetching} onPress={() => { void query.refetch(); }}/>
  </Screen>;
}
function AppointmentDetails({ holdId, onBack, onBook }: { holdId: string; onBack(): void; onBook(): void }) {
  const {desktop}=useOwnerViewport();
  const { session } = useSession(); const cache = useQueryClient();
  const [historyExpanded,setHistoryExpanded] = useState(false);
  const [confirming, setConfirming] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState<string | null>(null);
  type CancelCommand = { detail: AppointmentDetail; key: string; uncertain: boolean };
  const commandKey = ['owner', session?.cacheScope, 'appointment-cancel-command', holdId];
  const [command, setCommand] = useState<CancelCommand | null>(() => cache.getQueryData<CancelCommand>(commandKey) ?? null);
  const active = useRef(true), flight = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const query = useQuery({ queryKey: ['owner', session?.cacheScope, 'appointment', holdId], enabled: Boolean(session), queryFn: ({ signal }) => appointmentsApi.read(session!.opaqueCredential, holdId, signal) });
  const [sharing,setSharing]=useState(false);
  const detail = !query.isError ? query.data : undefined;
  const pendingRequest=detail?.state==='MANUAL_CONFIRM_PENDING';
  const visitVisible=Boolean(detail?.appointmentId&&detail.clinicalWorkflow&&(detail.clinicalWorkflow.visitState!=='NOT_STARTED'||detail.clinicalWorkflow.documentState==='PUBLISHED'));
  const upcomingConfirmed=Boolean(detail?.state==='CONFIRMED'&&detail.bucket!=='HISTORY'&&Date.parse(detail.endsAt)>Date.now()&&!visitVisible&&!detail.actions.canReviewAlternative&&(!detail.appointmentLifecycle?.state||detail.appointmentLifecycle.state==='CONFIRMED')&&(!detail.clinicalWorkflow?.appointmentState||detail.clinicalWorkflow.appointmentState==='CONFIRMED'));
  async function cancel() {
    if (!session || !detail || flight.current) return;
    const pending = command ?? { detail, key: crypto.randomUUID(), uncertain: false };
    // Manual cancellation has no replay contract. After an uncertain response, only read back.
    if (pending.uncertain && pending.detail.cancellation.cancellationPolicyCode !== 'ACTIVE_HOLD_RELEASE_V1') { void query.refetch(); return; }
    cache.setQueryDefaults(commandKey, { gcTime: Infinity });
    setCommand(pending); cache.setQueryData(commandKey, pending); flight.current = true; setBusy(true); setMessage(null);
    try {
      await appointmentsApi.cancel(session.opaqueCredential, pending.detail, pending.key);
      await cache.invalidateQueries({ queryKey: ['owner', session.cacheScope, 'appointments'] });
      if (!active.current) return;
      setMessage(pending.detail.cancellation.cancellationPolicyCode === 'ACTIVE_HOLD_RELEASE_V1' ? 'Отмена отправлена. Проверьте обновлённый статус.' : 'Запрос на отмену отправлен. Запись остаётся действующей до решения клиники.');
      pending.uncertain = true; cache.setQueryData(commandKey, { ...pending }); setCommand({ ...pending }); setConfirming(false);
      await query.refetch();
    } catch (error) {
      if (!active.current) return;
      const rejected = error instanceof ApiError && error.status && error.status < 500;
      pending.uncertain = !rejected; cache.setQueryData(commandKey, { ...pending }); setCommand({ ...pending });
      if (pending.detail.cancellation.cancellationPolicyCode === 'CLINIC_CONFIRMATION_REQUIRED_V1') setConfirming(false);
      setMessage(rejected ? 'Клиника уже обновила запись или отмена недоступна. Обновите статус.' : 'Ответ не получен. Статус отмены неизвестен. Обновите запись; при необходимости свяжитесь с клиникой.');
      if (rejected) { setCommand(null); cache.removeQueries({ queryKey: commandKey, exact: true }); setConfirming(false); await query.refetch(); }
    } finally { flight.current = false; if (active.current) setBusy(false); }
  }
  const actionPanel=detail?<View style={{width:desktop?360:'100%',gap:d.space.component,padding:d.space.section,borderRadius:20,backgroundColor:d.color.surface}}><Text accessibilityRole="header" style={{fontSize:d.type.section.size,lineHeight:d.type.section.line,fontWeight:'600',color:d.color.ink}}>Действия и связь</Text>
      {detail.location.phone ? <Button label={`Позвонить: ${detail.location.phone}`} variant="secondary" onPress={() => { void Linking.openURL(`tel:${detail.location.phone!.replace(/[^+\d]/g, '')}`).catch(() => setMessage('Не удалось открыть телефон. Номер указан в карточке клиники.')); }}/>:null}
      {detail.state==='CONFIRMED'&&detail.appointmentId ? <Button label="Медицинские данные для этого приёма" variant="secondary" onPress={()=>setSharing(true)}/> : null}
      {detail.cancellation.canCancel && detail.cancellation.cancellationPolicyCode === 'CLINIC_CONFIRMATION_REQUIRED_V1' ? <Card><Text>Для отмены подтверждённого приёма свяжитесь с клиникой. Запись действует до подтверждения отмены сервером.</Text></Card> : null}

      {detail.cancellation.canCancel && detail.cancellation.cancellationPolicyCode === 'ACTIVE_HOLD_RELEASE_V1' && !command?.uncertain && !confirming ? <Button label={pendingRequest?"Отозвать запрос":"Отменить запись"} variant={pendingRequest?"destructive":"secondary"} disabled={busy} onPress={() => setConfirming(true)}/> : null}
      {confirming ? <Card><Text>{detail.cancellation.cancellationPolicyCode === 'ACTIVE_HOLD_RELEASE_V1' ? 'Отозвать запрос и освободить выбранное время?' : 'Отправить клинике запрос на отмену? До решения клиники запись останется действующей.'}</Text><Button label={busy ? 'Отправляем…' : pendingRequest ? 'Отозвать запрос' : 'Подтвердить отмену'} variant={pendingRequest?'destructive':'primary'} disabled={busy} onPress={() => { void cancel(); }}/><Button label="Вернуться к деталям" variant="ghost" disabled={busy || Boolean(command?.uncertain)} onPress={() => setConfirming(false)}/></Card> : null}
      {command?.uncertain && command.detail.cancellation.cancellationPolicyCode === 'ACTIVE_HOLD_RELEASE_V1' && confirming ? <Button label="Проверить отмену повторно" disabled={busy} onPress={() => { void cancel(); }}/> : null}
      {detail.bucket === 'HISTORY' ? <Button label="Записать снова" onPress={onBook}/> : null}
<Button label="Обновить статус" variant="secondary" disabled={busy||query.isFetching} onPress={()=>{void query.refetch();}}/></View>:null;
  if(sharing) return <MedicalSharingScreen initialHoldId={holdId} onBack={()=>setSharing(false)}/>;
  return <Screen title={pendingRequest?"Запрос на запись":upcomingConfirmed?"Вы записаны":"Детали записи"} backLabel="Назад к записям" backDisabled={busy || confirming && Boolean(command?.uncertain)} onBack={()=>{void cache.invalidateQueries({queryKey:['owner',session?.cacheScope,'appointments']});onBack();}}>
    {query.isPending ? <StateMessage kind="loading" title="Загружаем запись"/> : null}
    {query.isError ? <StateMessage kind="error" title="Запись недоступна. Обновите данные или вернитесь к списку."/> : null}
    {detail ? <><View style={{width:'100%',flexDirection:desktop?'row':'column',gap:d.space.section,alignItems:'flex-start'}}><View style={{flexGrow:desktop?1:0,flexShrink:desktop?1:0,flexBasis:'auto',minWidth:0,width:desktop?undefined:'100%',gap:d.space.component,backgroundColor:'#fff',borderRadius:20,padding:d.space.section}}><StatusBadge label={detail.actions.canReviewAlternative?'Предложено другое время':pendingRequest?'Ожидает подтверждения':detail.presentation.label} tone={detail.actions.canReviewAlternative?'info':pendingRequest?'warning':detail.presentation.tone}/>{detail.state!=='CONFIRMED'||detail.actions.canReviewAlternative?<Text>{detail.actions.canReviewAlternative?'Решите, подходит ли предложение клиники. Исходная запись показана отдельно.':detail.presentation.description}</Text>:null}
      {detail.actions.canReviewAlternative ? <AlternativeDecision key={`${session?.cacheScope}:${session?.opaqueCredential}:${holdId}`} token={session!.opaqueCredential} detail={detail} onResolved={()=>{void query.refetch();void cache.invalidateQueries({queryKey:['owner',session?.cacheScope,'appointments']});}}/> : null}{detail.appointmentLifecycle?.state==='CANCELLED_BY_CLINIC'?<Card><Text>Приём отменён клиникой</Text>{detail.appointmentLifecycle.reasonText?<Text>Причина: {detail.appointmentLifecycle.reasonText}</Text>:null}</Card>:null}<View style={{gap:d.space.control}}>{detail.actions.canReviewAlternative?<Text style={{fontWeight:'600',color:'#52657d'}}>Исходная запись</Text>:null}<Text style={{fontSize:d.type.section.size,fontWeight:'700',color:'#19263d'}}>{appointmentDate(detail.startsAt,detail.timezone)}</Text><Text style={{fontSize:d.type.body.size,color:'#52657d'}}>{serviceDisplay(detail.service.name ?? 'Приём').name}</Text></View>
      <View style={{borderTopWidth:1,borderTopColor:'#edf0f4',flexDirection:desktop?'row':'column',flexWrap:'wrap',gap:desktop?d.space.component:0}}><AppointmentFact label="Питомец" value={detail.pet.name}/><AppointmentFact label="Клиника" value={clinicName(detail.clinic.name)}/><AppointmentFact label="Адрес" value={detail.location.address}/>{detail.service.priceAmount!=null&&detail.service.currency?<AppointmentFact label="Стоимость" value={(serviceDisplay(detail.service.name??'',detail.service.priceAmount).fromPrice?'от ':'')+Number(detail.service.priceAmount).toLocaleString('ru-RU')+' '+(detail.service.currency==='RUB'?'₽':detail.service.currency)}/>:null}</View>
      {visitVisible&&detail.clinicalWorkflow?<View><AppointmentFact label="Приём" value={detail.clinicalWorkflow.appointmentState==='NO_SHOW'?'Неявка':({NOT_STARTED:'Не начался',IN_PROGRESS:'Идёт',COMPLETED:'Завершён',INCOMPLETE:'Не завершён'}[detail.clinicalWorkflow.visitState]??'Статус уточняется')}/><AppointmentFact label="Заключение" value={({NOT_CREATED:'Не создано',DRAFT:'Готовится',PUBLISHED:'Опубликовано'}[detail.clinicalWorkflow.documentState]??'Статус уточняется')}/>{detail.clinicalWorkflow.doctorName?<AppointmentFact label="Врач" value={detail.clinicalWorkflow.doctorName}/>:null}{detail.clinicalWorkflow.documentState!=='PUBLISHED'&&['COMPLETED','INCOMPLETE'].includes(detail.clinicalWorkflow.visitState)?<Text>Заключение пока не опубликовано. Срок уточните в клинике.</Text>:null}</View>:null}
      {upcomingConfirmed?<View style={{gap:d.space.tight,padding:d.space.control,borderRadius:12,backgroundColor:'#eef4fe'}}><Text accessibilityRole="header" style={{fontWeight:'600'}}>Подготовка к визиту</Text><Text>Проверьте дату и адрес. Условия подготовки и время прибытия уточните в клинике.</Text></View>:null}
      {detail.service.priceAmount!=null&&detail.service.currency?<Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:'#52657d'}}>Информационная стоимость услуги. Окончательную сумму уточните в клинике.</Text>:null}
<View style={{gap:d.space.component}}>
      <Button label={historyExpanded?'Скрыть историю статуса':'Показать историю статуса'} variant="ghost" onPress={()=>setHistoryExpanded(value=>!value)}/>{historyExpanded?detail.timeline.map((event,index) => <Card row compact key={`${event.at}:${index}`}><Text>{appointmentDate(event.at,detail.timezone)} · {event.label}</Text><Text>{event.description}</Text></Card>):null}
      </View></View>{actionPanel}</View>

    </> : null}
    {message || command?.uncertain ? <Text accessibilityRole="alert">{message ?? "Предыдущий запрос на отмену уже отправлялся. Проверьте актуальный статус или свяжитесь с клиникой."}</Text> : null}
    {!detail?<Button label="Обновить статус" variant="secondary" disabled={busy || query.isFetching} onPress={() => { void query.refetch(); }}/>:null}
  </Screen>;
}


function AppointmentFact({label,value}:{label:string;value:string}){
 const {desktop}=useOwnerViewport();
 return <View style={{width:desktop?'48%':'100%',flexDirection:desktop?'column':'row',alignItems:'flex-start',gap:desktop?d.space.tight:d.space.component,paddingVertical:d.space.component,borderBottomWidth:1,borderBottomColor:'#edf0f4'}}><Text style={{width:desktop?undefined:96,fontSize:d.type.label.size,lineHeight:d.type.label.line,color:'#52657d'}}>{label}</Text><Text style={{flexGrow:desktop?0:1,flexShrink:1,fontSize:d.type.label.size,lineHeight:d.type.label.line,fontWeight:'600',textAlign:desktop?'left':'right',color:'#19263d'}}>{value}</Text></View>;
}
