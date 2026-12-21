import {useEffect,useRef,useState} from 'react';
import {designTokens as d} from '@/ui/owner-theme';
import {Platform,Pressable,StyleSheet,Text,View} from 'react-native';
import {useQuery} from '@tanstack/react-query';
import {ApiError} from '@/api/errors';
import {Button,Field,Screen,StateMessage} from '@/ui/primitives';
import {OwnerColumns,OwnerSection,useOwnerViewport} from '@/ui/OwnerLayout';
import {clinicName,serviceDisplay} from '@/ui/product-display';
import {formatPrice} from '@/ui/format-price';
import {appointmentDate} from '@/appointments/appointment-date';
import {availabilityApi,type AvailabilityHandoff} from '@/clinics/availability-api';
import {clinicServiceApi,supportsSpecies} from '@/clinics/clinic-service-api';
import {guestApi,type GuestReceipt,type GuestCommand} from './guest-api';
import {saveGuestReceipt} from './guest-receipt-store';

export type GuestDraft={contactName:string;phone:string;petName:string;species:''|'DOG'|'CAT'|'OTHER';terms:boolean;privacy:boolean;contextKey:string};
type Failure='network'|'uncertain'|'conflict'|'conditions'|'invalid'|'rate'|'storage'|'access'|'unavailable'|null;
function keyboardSpace(disabled:boolean,activate:()=>void){return Platform.OS==='web'?{onKeyDown:(event:{key:string;preventDefault():void})=>{if(event.key===' '){event.preventDefault();if(!disabled)activate();}}}:{};}
function VisitField({label,value,compact}:{label:string;value:string;compact:boolean}){
 return <View style={[styles.visitField,compact&&styles.compactVisitField]}>
  <Text style={styles.caption}>{label}</Text>
  <Text style={styles.visitValue}>{value}</Text>
 </View>;
}

function Acknowledgement({label,checked,onChange,disabled}:{label:string;checked:boolean;onChange():void;disabled:boolean}){return <Pressable {...keyboardSpace(disabled,onChange)} accessibilityRole="checkbox" aria-checked={checked} accessibilityLabel={label} accessibilityState={{checked,disabled}} disabled={disabled} onPress={onChange} style={{flexDirection:'row',alignItems:'flex-start',gap:d.space.control,paddingVertical:d.space.tight,minHeight:48}}><View style={{width:24,height:24,borderRadius:5,borderWidth:2,borderColor:checked?d.color.primary:'#596980',backgroundColor:checked?d.color.primary:'#fff',alignItems:'center',justifyContent:'center'}}>{checked?<Text style={{color:'#fff',fontWeight:'700'}}>✓</Text>:null}</View><Text style={{flex:1,fontSize:d.type.label.size,lineHeight:d.type.label.line,color:'#17233a'}}>{label}</Text></Pressable>;}
export function GuestBookingScreen({context,onBack,onConflict,onResult,draft,onDraftChange}:{draft?:GuestDraft;onDraftChange?:(value:GuestDraft)=>void;context:AvailabilityHandoff;onBack():void;onConflict():void;onResult(receipt:GuestReceipt):void}){
 const {mobile,width}=useOwnerViewport();
 const stacked=width<1100;
 const [visitExpanded,setVisitExpanded]=useState(false);
 const [contactName,setContactName]=useState(draft?.contactName??''),[phone,setPhone]=useState(draft?.phone??''),[petName,setPetName]=useState(draft?.petName??''),[species,setSpecies]=useState<''|'DOG'|'CAT'|'OTHER'>(draft?.species??''),[terms,setTerms]=useState(draft?.contextKey===`${context.clinicId}:${context.locationId}:${context.serviceId}`&&draft.terms),[privacy,setPrivacy]=useState(draft?.contextKey===`${context.clinicId}:${context.locationId}:${context.serviceId}`&&draft.privacy),[receipt,setReceipt]=useState<GuestReceipt>(),[failure,setFailure]=useState<Failure>(null),[busy,setBusy]=useState(false),[attempted,setAttempted]=useState(false),[bootstrapNonce,setBootstrapNonce]=useState(0);
 useEffect(()=>{onDraftChange?.({contactName,phone,petName,species,terms,privacy,contextKey:`${context.clinicId}:${context.locationId}:${context.serviceId}`});},[contactName,phone,petName,species,terms,privacy,context,onDraftChange]);
 const active=useRef(true),flight=useRef(false),bootstrap=useRef<Promise<GuestReceipt>|null>(null),sent=useRef<GuestCommand|null>(null);
 useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
 useEffect(()=>{let alive=true;if(!bootstrap.current)bootstrap.current=guestApi.bootstrap(context).then(async r=>{await saveGuestReceipt(r);await new Promise(resolve=>setTimeout(resolve,1000));return r;});void bootstrap.current.then(r=>{if(alive){setReceipt(r);setFailure(null);}}).catch(error=>{if(alive)setFailure(error instanceof ApiError&&error.status===429?'rate':error instanceof Error&&['GUEST_LOCAL_RECEIPT_LIMIT','WEB_SESSION_STORAGE_UNAVAILABLE'].includes(error.message)?'storage':'network');});return()=>{alive=false;};},[context,bootstrapNonce]);
 const clinicQuery=useQuery({queryKey:['public','guest-review',context.clinicId,context.locationId],queryFn:({signal})=>clinicServiceApi.read(undefined,context.clinicId,context.locationId,signal)});
 const availability=useQuery({queryKey:['public','guest-review-availability',context.clinicId,context.locationId,context.serviceId],queryFn:({signal})=>availabilityApi.read(undefined,context,signal)});
 const clinic=!clinicQuery.isError&&!clinicQuery.isFetching?clinicQuery.data:undefined,service=clinic?.services.find(s=>s.serviceId===context.serviceId),snapshot=!availability.isError&&!availability.isFetching?availability.data:undefined,slot=snapshot?.slots.find(s=>s.slotId===context.slotId&&s.expectedVersion===context.expectedSlotVersion);
 const validName=contactName.trim().length>0&&contactName.trim().length<=80,validPhone=/^\+[1-9]\d{7,14}$/.test(phone),validPet=petName.trim().length>0&&petName.trim().length<=80;
 const valid=validName&&validPhone&&validPet&&Boolean(species)&&terms&&privacy;
 const uncertain=failure==='uncertain',locked=busy||uncertain;
 const messages:Record<Exclude<Failure,null>,string>={network:'Не удалось выполнить операцию. Проверьте соединение и повторите.',uncertain:'Ответ сервера не получен. Проверьте эту же заявку — повторная проверка не создаст вторую запись.',conflict:'Выбранное время уже недоступно. Выберите другое окно.',conditions:'Условия услуги изменились. Вернитесь к выбору и проверьте стоимость.',invalid:'Проверьте контактные данные, питомца и обязательные согласия.',rate:'Слишком много запросов. Подождите и повторите позже.',access:'Доступ к этой операции недоступен. Ранее отправленные заявки не отменяются.',unavailable:'Клиника или услуга сейчас недоступны для записи. Выберите другой вариант.',storage:'Не удалось сохранить доступ к заявке на этом устройстве. Новая заявка не отправлена.'};
 async function submit(){if(flight.current)return;setAttempted(true);if(!uncertain&&!valid){setFailure('invalid');return;}if(!receipt||(!uncertain&&(!service||!snapshot)))return;flight.current=true;setBusy(true);let commandAttempted=false;
  try{
   if(uncertain){try{const status=await guestApi.read(receipt);const updated={...receipt,submission:'SUBMITTED' as const,expiresAt:status.receiptExpiresAt};await saveGuestReceipt(updated);if(active.current)onResult(updated);return;}catch(error){if(!(error instanceof ApiError&&error.status===404))throw error;}}
   let command=sent.current;
   if(!command){if(!service||!snapshot)return;const [freshClinic,fresh]=await Promise.all([clinicServiceApi.read(undefined,context.clinicId,context.locationId),availabilityApi.read(undefined,context)]);const currentService=freshClinic.services.find(s=>s.serviceId===context.serviceId);if(!currentService||!supportsSpecies(currentService,species)||JSON.stringify(currentService.price)!==JSON.stringify(service.price)){if(active.current)setFailure('conditions');return;}if(!fresh.slots.some(s=>s.slotId===context.slotId&&s.expectedVersion===context.expectedSlotVersion&&Date.parse(s.startsAt)>Date.parse(fresh.observedAt))){if(active.current)setFailure('conflict');return;}command={...context,contactName:contactName.trim(),contactPhone:phone,petName:petName.trim(),petSpecies:species as 'DOG'|'CAT'|'OTHER',termsAcknowledged:true,privacyAcknowledged:true,termsVersion:'GUEST_BOOKING_V1'};sent.current=command;}
   await saveGuestReceipt({...receipt,submission:'UNCERTAIN'});commandAttempted=true;const result=await guestApi.create(receipt,command);const updated={...receipt,submission:'SUBMITTED' as const,expiresAt:result.receiptExpiresAt};await saveGuestReceipt(updated);if(active.current)onResult(updated);
  }catch(error){if(!active.current)return;if(error instanceof ApiError&&error.status===429){if(!uncertain)sent.current=null;setFailure(uncertain?'uncertain':'rate');}else if(error instanceof ApiError&&error.status===409)setFailure(error.safeCode==='IDEMPOTENCY_CONFLICT'||error.safeCode==='GUEST_ALREADY_SUBMITTED'?'uncertain':'conflict');else if(error instanceof ApiError&&[401,403,404].includes(error.status??0))setFailure('access');else if(error instanceof ApiError&&error.status===422)setFailure('unavailable');else if(error instanceof ApiError&&error.status===400){if(!uncertain)sent.current=null;setFailure(uncertain?'uncertain':'invalid');}else setFailure(commandAttempted||uncertain?'uncertain':'network');}
  finally{flight.current=false;if(active.current)setBusy(false);}
 }
 const formComplete=Boolean(validName&&validPhone&&validPet&&species&&terms&&privacy);
 const serviceInfo=service&&serviceDisplay(service.name,service.price.amount);
 const price=service&&serviceInfo
  ? `${serviceInfo.fromPrice?'От':'Ориентировочно'} ${formatPrice(service.price.amount,service.price.currency)}`
  : undefined;
 const summary=<View style={styles.visit}>
  <OwnerSection title="Ваш визит">
   {clinic?<VisitField compact={mobile} label="Клиника" value={clinicName(clinic.name)}/>:null}
   {serviceInfo?<VisitField compact={mobile} label="Услуга" value={serviceInfo.name}/>:null}
   {slot&&snapshot?<VisitField compact={mobile} label="Дата и время" value={appointmentDate(slot.startsAt,snapshot.timezone)}/>:null}
   {price?<VisitField compact={mobile} label="Формат и стоимость" value={`В клинике · ${price}`}/>:null}
   {slot?<Button label="Изменить время" variant="secondary" disabled={locked} onPress={onBack}/>:null}
   {stacked&&clinic?<Pressable accessibilityRole="button" accessibilityState={{expanded:visitExpanded}}
    onPress={()=>setVisitExpanded(value=>!value)} style={styles.detailsButton}>
    <Text style={styles.detailsLabel}>{visitExpanded?'Скрыть подробности':'Детали визита'}</Text>
   </Pressable>:null}
   {(!stacked||visitExpanded)&&clinic?<VisitField compact={mobile} label="Адрес" value={clinic.address}/>:null}
   {(!stacked||visitExpanded)&&serviceInfo?<Text style={styles.caption}>
    {serviceInfo.additionalCostConditions??'Дополнительные услуги уточняйте в клинике.'} Выбранное время проверим при отправке.
   </Text>:null}
  </OwnerSection>
 </View>;
 return <Screen summaryActions navigation={false} title="Запись без регистрации" backLabel="Назад к выбору времени"
  onBack={onBack} backDisabled={locked} footer={<>
   {!uncertain&&!formComplete?<Text style={styles.caption}>Заполните контакты, сведения о питомце и оба согласия.</Text>:null}
   <Button label={busy?'Проверяем заявку…':uncertain?'Проверить заявку':'Отправить заявку'}
    disabled={busy||!receipt||(!uncertain&&(!slot||!service))||failure==='conflict'||failure==='conditions'}
    onPress={()=>{void submit();}}/>
  </>}>
  {failure?<StateMessage kind={uncertain?'conflict':'error'} title={messages[failure]}
   action={failure==='conflict'||failure==='conditions'||failure==='access'||failure==='unavailable'
    ?<Button label="Выбрать другое время" variant="secondary" onPress={onConflict}/>
    :!receipt&&!busy?<Button label="Повторить" variant="secondary"
     onPress={()=>{bootstrap.current=null;setBootstrapNonce(n=>n+1);}}/>:undefined}/>:null}
  {clinicQuery.isPending||availability.isPending?<StateMessage kind="loading" title="Проверяем выбранное время"/>:null}
  {clinicQuery.isError||availability.isError?<StateMessage kind="error" title="Не удалось проверить условия записи"
   action={<Button label="Повторить проверку условий" variant="secondary" onPress={()=>{
    void clinicQuery.refetch();
    void availability.refetch();
   }}/>}/>:null}
  {!locked&&snapshot&&clinic&&!slot?<StateMessage kind="conflict" title="Выбранное окно больше недоступно"
   action={<Button label="Выбрать время" onPress={onConflict}/>}/>:null}
  {stacked?summary:null}
  <OwnerColumns primary={<View style={[styles.form,mobile&&styles.mobileForm]}>
   <OwnerSection title="Как с вами связаться">
    <View style={[styles.contacts,!stacked&&styles.contactRow]}>
     <View style={!stacked&&styles.contact}>
      <Field label="Контактное имя" value={contactName} onChangeText={setContactName} editable={!locked}
       maxLength={80} autoComplete="name" error={attempted&&!validName?'Введите имя':undefined}/>
     </View>
     <View style={!stacked&&styles.contact}>
      <Field label="Контактный телефон" value={phone} onChangeText={setPhone} editable={!locked}
       maxLength={16} autoComplete="tel" keyboardType="phone-pad" placeholder="+79991234567"
       error={attempted&&!validPhone?'Введите номер в международном формате':undefined}/>
     </View>
    </View>
    <Text style={styles.caption}>Клиника сможет связаться с вами по этому номеру.</Text>
   </OwnerSection>
   <OwnerSection title="Кого записываем">
    <Field label="Имя питомца" value={petName} onChangeText={setPetName} editable={!locked}
     maxLength={80} error={attempted&&!validPet?'Введите имя питомца':undefined}/>
    <View accessibilityRole="radiogroup" accessibilityLabel="Вид питомца" style={styles.speciesOptions}>
     {(['DOG','CAT','OTHER'] as const).map(value=><Pressable key={value}
      {...keyboardSpace(locked,()=>setSpecies(value))} accessibilityRole="radio" aria-checked={species===value}
      accessibilityState={{checked:species===value,disabled:locked}} disabled={locked} onPress={()=>setSpecies(value)}
      style={[styles.speciesOption,species===value&&styles.speciesSelected]}>
      <Text style={{color:d.color.ink}}>{value==='DOG'?'Собака':value==='CAT'?'Кошка':'Другой вид'}</Text>
     </Pressable>)}
    </View>
    {attempted&&!species?<Text accessibilityRole="alert">Выберите вид питомца</Text>:null}
   </OwnerSection>
   <OwnerSection title="Условия заявки">
    <Text style={styles.caption}>{snapshot?.confirmationMode==='MANUAL_REQUEST'
     ?'Клиника рассмотрит заявку. Решение по выбранному времени появится в статусе заявки.'
     :snapshot?.confirmationMode==='AUTO_CONFIRM_PUBLISHED_SLOT'
      ?'Автоматическое подтверждение после проверки времени.'
      :'Способ подтверждения покажем после проверки заявки.'} Контактные данные и сведения о питомце передаются выбранной клинике для обработки заявки. Аккаунт и постоянный профиль питомца не создаются.</Text>
    <Acknowledgement label="Я ознакомлен с условиями подачи заявки" checked={terms} disabled={locked} onChange={()=>setTerms(!terms)}/>
    <Acknowledgement label="Согласен на обработку контактных данных для этой заявки и передачу выбранной клинике"
     checked={privacy} disabled={locked} onChange={()=>setPrivacy(!privacy)}/>
   </OwnerSection>
  </View>} secondary={stacked?null:summary}/>
 </Screen>;
}

const styles=StyleSheet.create({
 caption:{fontSize:d.type.caption.size,lineHeight:d.type.label.line,color:d.color.muted},
 visit:{padding:d.space.component,borderRadius:d.radius.card,backgroundColor:d.color.selected},
 visitField:{backgroundColor:d.color.surface,borderRadius:d.radius.control,padding:d.space.control,gap:d.space.tight},
 compactVisitField:{backgroundColor:'transparent',padding:0,gap:2},
 visitValue:{fontSize:d.type.label.size,lineHeight:d.type.label.line,fontWeight:'600',color:d.color.ink},
 detailsButton:{minHeight:44,justifyContent:'center',alignSelf:'flex-start',paddingHorizontal:d.space.tight},
 detailsLabel:{fontSize:d.type.label.size,fontWeight:'600',color:d.color.primary},
 form:{width:'100%',padding:d.space.section,borderRadius:d.radius.card,backgroundColor:d.color.surface,
  borderWidth:1,borderColor:d.color.border,gap:d.space.section},
 mobileForm:{padding:0,borderWidth:0},
 contacts:{gap:d.space.control},
 contactRow:{flexDirection:'row'},
 contact:{flex:1,minWidth:0},
 speciesOptions:{flexDirection:'row',flexWrap:'wrap',gap:d.space.tight},
 speciesOption:{minHeight:48,justifyContent:'center',padding:d.space.control,borderWidth:1,
  borderRadius:d.radius.control,borderColor:d.color.border,backgroundColor:d.color.surface},
 speciesSelected:{borderColor:d.color.primary,backgroundColor:d.color.selected},
});
