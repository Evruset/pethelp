import{designTokens as d}from'@/ui/owner-theme';
import{availabilityPeriods,periodForTime}from'./availability-periods';
import {useOwnerViewport,OwnerColumns,OwnerIcon,OwnerSection} from '@/ui/OwnerLayout';
import {clinicName,serviceDisplay,timezoneLabel} from '@/ui/product-display';
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ScrollView, Text, View } from "react-native";
import { Button, Card, Screen, StateMessage } from "@/ui/primitives";
import { useSession } from "@/session/SessionProvider";
import {
  availabilityApi,
  type AvailabilityHandoff,
  type AvailabilitySlot,
} from "./availability-api";
import {clinicServiceApi, supportsSpecies, type ClinicServiceHandoff} from './clinic-service-api';
import {formatPrice} from '@/ui/format-price';

const dateLabel = (iso: string) => {
  const [year, month, day] = iso.split("-");
  return `${day}.${month}.${year}`;
};
type AvailabilityScreenProps = {
  publicMode?: boolean;
  context: ClinicServiceHandoff;
  petName?:string;
  petSpecies?:string;
  backLabel?:string;
  authorityGeneration?: string;
  initialSelection?:AvailabilityHandoff;
  onSelectionChange?(value:AvailabilityHandoff|undefined):void;
  onBack(): void;
  onContinue(value: AvailabilityHandoff): void;
};

export function AvailabilityScreen(props: AvailabilityScreenProps) {
  const { session } = useSession();
  const { context, authorityGeneration = "component-session" } = props;
  const scopeKey = `${session?.opaqueCredential ?? ''}:${authorityGeneration}:${context.clinicId}:${context.locationId}:${context.serviceId}`;
  // A new authority scope remounts the stateful flow; no effect-time setState reset.
  return <AvailabilityContent key={scopeKey} {...props} />;
}

function AvailabilityContent({
  context,
  authorityGeneration = "component-session",
  onBack,
  onContinue,
  initialSelection,
  onSelectionChange,
  petName,
  petSpecies,
  backLabel = "Назад к услугам",
  publicMode = false,
}: AvailabilityScreenProps) {
  const {mobile,desktop}=useOwnerViewport();
  const { session } = useSession();
  const [expandedPeriod,setExpandedPeriod]=useState<string|null>(null);
  const [chosenDate, setChosenDate] = useState<string | null>(null);
  const [selection, writeSelection] = useState<AvailabilitySlot | null>(null);
  const [restoreInitial, setRestoreInitial] = useState(Boolean(initialSelection));
  const setSelected=(slot:AvailabilitySlot|null)=>{setRestoreInitial(false);writeSelection(slot);};
  const [refreshing, setRefreshing] = useState(false);
  const [stale, setStale] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const scopeIdentity = `${session?.opaqueCredential ?? ''}:${authorityGeneration ?? ''}:${context.clinicId}:${context.locationId}:${context.serviceId}`;
  const latestScope = useRef(scopeIdentity);
  const operation = useRef(0);
  const refreshInFlight = useRef(false);
  const selectionGeneration = useRef(0);
  useEffect(() => () => {
    operation.current += 1;
    refreshInFlight.current = false;
  }, []);
  const query = useQuery({
    queryKey: [
      "owner",
      publicMode?'public':session?.cacheScope,
      "session",
      authorityGeneration,
      "availability",
      context.clinicId,
      context.locationId,
      context.serviceId,
    ],
    enabled: publicMode || Boolean(session),
    queryFn: ({ signal }) =>
      availabilityApi.read((publicMode?undefined:session!.opaqueCredential), context, signal),
  });
  const serviceQuery=useQuery({queryKey:['owner',publicMode?'public':session?.cacheScope,'clinic-services',context.clinicId,context.locationId],enabled:publicMode||Boolean(session),queryFn:({signal})=>clinicServiceApi.read((publicMode?undefined:session!.opaqueCredential),context.clinicId,context.locationId,signal)});
  const service=!serviceQuery.isError&&!serviceQuery.isFetching?serviceQuery.data?.services?.find(s=>s.serviceId===context.serviceId):undefined;
  const eligible=Boolean(service&&supportsSpecies(service,petSpecies));
  const cost=service?`${serviceDisplay(service.name,service.price.amount).fromPrice?'От':'Ориентировочно'} ${formatPrice(service.price.amount,service.price.currency)}`:undefined;
  const restoredSlot=restoreInitial&&initialSelection&&!query.isError?query.data?.slots.find(slot=>slot.slotId===initialSelection.slotId&&slot.expectedVersion===initialSelection.expectedSlotVersion)??null:null;
  const selected=selection??restoredSlot;
  const initialSelectionMissing=Boolean(restoreInitial&&initialSelection&&query.data&&!query.isError&&!restoredSlot);
  const current =
    selected &&
    query.data?.slots.find(
      (slot) =>
        slot.slotId === selected.slotId &&
        slot.expectedVersion === selected.expectedVersion,
    );
  const refresh = async (forward: boolean) => {
    if (refreshInFlight.current || latestScope.current !== scopeIdentity) return;
    refreshInFlight.current = true;
    const request = ++operation.current;
    const selectedAtStart = selected;
    const selectedGeneration = selectionGeneration.current;
    setRefreshing(true);
    setRefreshFailed(false);
    setStale(false);
    try {
      const result = await query.refetch();
      if (
        latestScope.current !== scopeIdentity ||
        operation.current !== request ||
        selectionGeneration.current !== selectedGeneration
      )
        return;
      if (result.isError || !result.data) {
        setRefreshFailed(true);
        return;
      }
      if (selectedAtStart) {
        const authoritative = result.data.slots.find(
          (slot) =>
            slot.slotId === selectedAtStart.slotId &&
            slot.expectedVersion === selectedAtStart.expectedVersion,
        );
        if (!authoritative) {
          setSelected(null);
          onSelectionChange?.(undefined);
          setStale(true);
          return;
        }
        if (forward) {
          if (!eligible) return;
          setRefreshing(false);
          refreshInFlight.current = false;
          onContinue({
            ...context,
            slotId: authoritative.slotId,
            expectedSlotVersion: authoritative.expectedVersion,
          });
        }
      }
    } catch {
      if (operation.current === request) setRefreshFailed(true);
    } finally {
      if (operation.current === request) { setRefreshing(false); refreshInFlight.current = false; }
    }
  };
  const authorityRefreshing = Boolean(query.isFetching && !refreshing);
  const sortedSlots=[...(query.data?.slots??[])].filter(slot=>!query.data||Date.parse(slot.startsAt)>Date.parse(query.data.observedAt)).sort((a,b)=>a.startsAt.localeCompare(b.startsAt));
  // Multiple eligible resources can offer the same instant; Owner selects a time, not an unexposed doctor.
  // Keep the selected exact slot/version if it is one of these equivalent display choices.
  const timeChoices=new Map<string,AvailabilitySlot>();for(const slot of sortedSlots){const key=slot.startsAt+'/'+slot.endsAt;if(!timeChoices.has(key)||slot.slotId===selected?.slotId)timeChoices.set(key,slot);}
  const groups = new Map<string, AvailabilitySlot[]>();
  if (!query.isError)
    for (const slot of timeChoices.values())
      groups.set(slot.localDate, [...(groups.get(slot.localDate) ?? []), slot]);
  const visibleDate = chosenDate && groups.has(chosenDate) ? chosenDate : selected&&groups.has(selected.localDate)?selected.localDate:[...groups.keys()][0];
  const hasSlots=Boolean(query.data&&!query.isError&&sortedSlots.length>0);
  return (
    <Screen summaryActions step="Услуга → время → данные → заявка" title="Доступное время" backLabel={backLabel} backDisabled={refreshing} onBack={() => { operation.current += 1; refreshInFlight.current = false; onBack(); }} footer={hasSlots?<>
      {cost?<Text style={{fontWeight:'600',color:'#19263d'}}>{cost}</Text>:null}<Text style={{color:'#52657d'}}>{selected && current ? `Выбрано: ${dateLabel(selected.localDate)} в ${selected.localTime}` : 'Выберите удобные дату и время'}</Text>
      <Button label="Продолжить" disabled={!eligible || !selected || !current || refreshing || authorityRefreshing || query.isError} onPress={() => { void refresh(true); }}/>
    </>:undefined}>
      {service&&!eligible?<StateMessage kind="error" title="Услуга недоступна для выбранного вида питомца. Выберите другую услугу."/>:null}
      <OwnerColumns primary={<View style={{gap:d.space.component,backgroundColor:'#fff',borderRadius:mobile?0:20,padding:mobile?0:24}}>
      {query.isPending ? (
        <StateMessage kind="loading" title="Загружаем доступное время" />
      ) : null}
      {authorityRefreshing && !query.isPending ? <StateMessage kind="loading" title="Обновляем доступное время" /> : null}
      {query.isError ? (
        <StateMessage
          kind="error"
          title="Не удалось загрузить доступное время"
          action={
            <Button
              label="Повторить"
              onPress={() => {
                void query.refetch();
              }}
            />
          }
        />
      ) : null}
      {!query.isError && query.data && !authorityRefreshing ? (
        <>
          <View style={{gap:d.space.tight}}><Text style={{fontSize:d.type.section.size,fontWeight:'700',color:'#19263d'}}>{serviceDisplay(query.data.serviceName).name}</Text><Text style={{fontSize:d.type.label.size,color:'#52657d'}}>{clinicName(query.data.clinicName)}{petName?` · для ${petName}`:''} · {timezoneLabel(query.data.timezone)}</Text></View>
          {service?<Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:d.color.muted}}>{serviceDisplay(service.name).description} {serviceDisplay(service.name).additionalCostConditions}</Text>:null}
          <Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:d.color.muted}}>{query.data.confirmationMode==='MANUAL_REQUEST'?'По запросу · клиника должна подтвердить время':query.data.confirmationMode==='AUTO_CONFIRM_PUBLISHED_SLOT'?'Автоматическое подтверждение после проверки времени':'Способ подтверждения уточняется при отправке заявки'}</Text>
          {hasSlots?<Text accessibilityRole="header" style={{fontSize:d.type.section.size,fontWeight:'600'}}>Дата</Text>:null}
          {sortedSlots.length>0?<Text>Ближайшее из доступных окон: {dateLabel(sortedSlots[0].localDate)} · {sortedSlots[0].localTime}</Text>:null}
          {sortedSlots.length === 0 ? (
            <StateMessage
              kind="empty"
              title="На ближайшие 14 дней свободного времени нет"
              action={<View style={{gap:d.space.control}}><Text style={{color:d.color.muted}}>Выберите другую услугу или обновите расписание.</Text><Button label="Выбрать другую услугу" variant="secondary" disabled={refreshing} onPress={()=>{operation.current+=1;refreshInFlight.current=false;onBack();}}/></View>}
            />
          ) : (
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel="Выбор доступного времени"
            >
              <ScrollView style={{flexGrow:0,flexShrink:0,height:120}} tabIndex={0} horizontal accessibilityLabel="Даты приёма" showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:d.space.tight,paddingVertical:d.space.tight}}>
                {[...groups.keys()].map(date => <View key={date} style={{width:96}}><Card compact role="button" accessibilityLabel={`Дата ${dateLabel(date)}`} selected={date===visibleDate} pressed={date===visibleDate} disabled={refreshing} onPress={() => { if(refreshInFlight.current)return; selectionGeneration.current += 1; setChosenDate(date); setExpandedPeriod(null); setSelected(null); onSelectionChange?.(undefined); setStale(false); }}><Text style={{fontSize:d.type.caption.size,color:'#52657d'}}>{relativeDay(date,query.data!.observedAt,query.data!.timezone)}</Text><Text style={{fontWeight:'700',fontSize:d.type.section.size,textAlign:'center'}}>{Number(date.slice(8,10))}</Text><Text style={{fontSize:d.type.caption.size,color:'#52657d',textAlign:'center'}}>{new Intl.DateTimeFormat('ru-RU',{month:'short',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'))}</Text></Card></View>)}
              </ScrollView>
              {[...groups].filter(([date])=>date===visibleDate).map(([date, slots]) => (
                <View
                  key={date}
                  accessibilityLabel={`Дата ${dateLabel(date)}`}
                  style={{ gap:d.space.tight }}
                >
                  <Text
                    accessibilityRole="header"
                    style={{ fontWeight: "700", fontSize:d.type.section.size }}
                  >
                    {dateLabel(date)}
                  </Text>
                  {availabilityPeriods.map(period=>{const periodSlots=slots.filter(slot=>periodForTime(slot.localTime)===period.id);if(!periodSlots.length)return null;const first=availabilityPeriods.find(p=>slots.some(slot=>periodForTime(slot.localTime)===p.id))!.id;const open=desktop||((expandedPeriod??(selected?periodForTime(selected.localTime):first))===period.id);return <View key={period.id} style={{gap:d.space.tight,marginVertical:d.space.tight}}>{desktop?<View style={{flexDirection:'row',alignItems:'center',gap:d.space.control,paddingVertical:d.space.tight}}><Text style={{fontSize:d.type.body.size,fontWeight:'600',color:d.color.ink}}>{period.label}</Text><Text style={{fontSize:d.type.caption.size,color:d.color.muted}}>{period.range}</Text></View>:<Card compact disabled={refreshing} role="button" accessibilityLabel={`${period.label}, ${periodSlots.length} вариантов, ${open?'свернуть':'показать'}`} expanded={open} onPress={()=>setExpandedPeriod(open?'collapsed':period.id)}><Text style={{fontSize:d.type.body.size,lineHeight:d.type.body.line,fontWeight:'600',color:d.color.ink}}>{period.label} · {periodSlots.length}</Text><Text style={{color:d.color.muted}}>{period.range} · {open?'Свернуть':'Показать время'}</Text></Card>}{open?                  <View style={{ flexDirection:"row", flexWrap:"wrap", gap:d.space.tight }}>
                    {periodSlots.map((slot) => (
                      <View key={slot.slotId} style={{width:desktop?104:undefined,flexBasis:desktop?104:"30%",flexGrow:desktop?0:1,maxWidth:desktop?104:"33%"}}><Card compact
                        disabled={!eligible || refreshing}
                        selected={
                          slot.slotId === selected?.slotId &&
                          slot.expectedVersion === selected.expectedVersion
                        }
                        onPress={() => {
                          if (!eligible || refreshInFlight.current || latestScope.current !== scopeIdentity) return;
                          selectionGeneration.current += 1;
                          setSelected(slot);
                          onSelectionChange?.({...context,slotId:slot.slotId,expectedSlotVersion:slot.expectedVersion});
                          setStale(false);
                          setRefreshFailed(false);
                        }}
                      >
                        <Text style={{ fontSize:d.type.body.size, fontWeight: "600", textAlign:"center" }}>
                          {slot.localTime}
                        </Text>
                      </Card></View>
                    ))}
                  </View>:null}</View>;})}
                </View>
              ))}
            </View>
          )}
        </>
      ) : null}
      {stale || initialSelectionMissing || (selected && !current) ? (
        <StateMessage
          kind="error"
          title="Выбранное время больше недоступно. Выберите другое."
        />
      ) : null}
      {refreshFailed ? (
        <StateMessage
          kind="error"
          title="Не удалось проверить время. Повторите попытку."
        />
      ) : null}

      {mobile&&!query.isError&&service?<Text style={{fontSize:d.type.caption.size,lineHeight:d.type.caption.line,color:'#596980'}}>{serviceDisplay(service.name).additionalCostConditions??'Состав услуги и дополнительные расходы уточняйте в клинике.'}</Text>:null}<Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:'#52657d'}}>Время указано по часовому поясу клиники. Выбор не отправляет заявку.</Text>
      <Button
        label={refreshing ? "Обновляем…" : "Обновить время"}
        variant="ghost"
        disabled={refreshing}
        onPress={() => {
          void refresh(false);
        }}
      />
      </View>} secondary={mobile||!hasSlots?null:<View style={{gap:d.space.section}}><View style={{backgroundColor:'#eef4fe',borderRadius:20,padding:d.space.section,gap:d.space.component}}><OwnerIcon name="calendar" size={24}/><OwnerSection title="Ваш визит">{!query.isError&&service?<View style={{gap:d.space.control,paddingVertical:d.space.component,borderTopWidth:1,borderTopColor:'#edf0f4'}}><Text style={{fontWeight:'600'}}>{serviceDisplay(service.name).name} · {cost}</Text><Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:'#52657d'}}>{serviceDisplay(service.name).additionalCostConditions??'Состав услуги и дополнительные расходы уточняйте в клинике.'}</Text></View>:null}<Text style={{fontSize:d.type.body.size,lineHeight:d.type.body.line,color:d.color.ink}}>{query.data?clinicName(query.data.clinicName):''}</Text><Text style={{color:d.color.muted}}>{query.data?`Часовой пояс клиники: ${timezoneLabel(query.data.timezone)}`:''}</Text><Text style={{fontSize:d.type.section.size,lineHeight:d.type.section.line,fontWeight:'600',color:d.color.ink}}>{selected&&current?`${dateLabel(selected.localDate)} · ${selected.localTime}`:'Выберите время слева'}</Text><Text style={{color:d.color.muted,lineHeight:d.type.body.line}}>После отправки покажем результат. Если нужно решение клиники, заявка будет ожидать подтверждения.</Text></OwnerSection></View></View>}/>

    </Screen>
  );
}

function relativeDay(day:string,now:string,zone:string){const parts=new Intl.DateTimeFormat('en',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now));const part=(type:string)=>parts.find(p=>p.type===type)!.value;const today=`${part('year')}-${part('month')}-${part('day')}`;const tomorrow=new Date(today+'T12:00:00Z');tomorrow.setUTCDate(tomorrow.getUTCDate()+1);return day===today?'Сегодня':day===tomorrow.toISOString().slice(0,10)?'Завтра':new Intl.DateTimeFormat('ru-RU',{weekday:'short',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));}
