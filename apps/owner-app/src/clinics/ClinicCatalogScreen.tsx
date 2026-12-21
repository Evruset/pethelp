import {ClinicVisual} from '@/ui/OwnerArtwork';
import {designTokens as d} from '@/ui/owner-theme';
import {clinicName,serviceDisplay} from '@/ui/product-display';
import {OwnerIcon,useOwnerViewport} from '@/ui/OwnerLayout';
import {useState} from 'react';
import { useQuery } from '@tanstack/react-query';
import { Text, View } from 'react-native';
import { Button, Card, Field, Screen, StateMessage } from '@/ui/primitives';
import { useSession } from '@/session/SessionProvider';
import {availabilityApi} from './availability-api';
import {clinicServiceApi,supportsSpecies} from './clinic-service-api';
import {appointmentDate} from '@/appointments/appointment-date';
import {formatPrice} from '@/ui/format-price';
import { clinicCatalogApi, type ClinicCatalogHandoff } from './clinic-catalog-api';

export function ClinicCatalogScreen({onClose,onOpenClinic,serviceIntent,petName,petSpecies,initialSearch='',publicMode=false}:{initialSearch?:string;publicMode?:boolean;petName?:string;petSpecies?:string;serviceIntent?:{label:string;composition?:string;offers:Array<{clinicId:string;locationId:string;serviceId:string}>};onClose():void;onOpenClinic(clinic:ClinicCatalogHandoff):void}){
  const {session}=useSession();
  const {mobile,width}=useOwnerViewport();
  const [search,setSearch]=useState(initialSearch);
  const [limit,setLimit]=useState(6);
  const term=search.trim().toLocaleLowerCase('ru-RU');
  const query=useQuery({queryKey:['owner',publicMode?'public':session?.cacheScope,'clinic-catalog'],enabled:publicMode||Boolean(session),queryFn:({signal})=>clinicCatalogApi.list((publicMode?undefined:session!.opaqueCredential),signal)});
  const clinics=!query.isError?query.data?.clinics.filter(clinic=>(!serviceIntent||serviceIntent.offers.some(o=>o.clinicId===clinic.clinicId&&o.locationId===clinic.locationId))&&`${clinicName(clinic.name)} ${clinic.address}`.toLocaleLowerCase('ru-RU').includes(term)):undefined;
  return <Screen title="Клиники" onBack={onClose}>
    {serviceIntent||petName?<View style={{padding:d.space.control,backgroundColor:d.color.canvas,borderRadius:10,flexDirection:'row',alignItems:'center',gap:d.space.tight}}><Text style={{flex:1,fontSize:d.type.label.size,lineHeight:d.type.label.line,color:'#52657d'}}>{petName?`Для ${petName} · `:''}<Text style={{fontWeight:'600',color:'#19263d'}}>{serviceIntent?.label??'Любая услуга'}</Text>{serviceIntent?.composition?` · ${serviceIntent.composition}`:''}</Text>{serviceIntent?<Button label="Изменить услугу" variant="ghost" onPress={onClose}/>:null}</View>:<Text>Выберите клинику, услугу и свободное время.</Text>}<View style={{width:'100%',maxWidth:560}}><Field label="Название клиники или адрес" value={search} onChangeText={value=>{setSearch(value);setLimit(6);}} maxLength={100} autoCapitalize="none"/></View>
    {query.isPending?<StateMessage kind="loading" title="Загружаем клиники"/>:null}
    {query.isError?<StateMessage kind="error" title="Не удалось загрузить клиники" action={<Button label="Повторить" onPress={()=>{void query.refetch();}}/>}/>:null}
    {!query.isError&&query.data?.clinics.length===0?<StateMessage kind="empty" title="Сейчас нет клиник для онлайн-записи"/>:null}
    <Text accessibilityRole="header" style={{fontSize:d.type.title.size,lineHeight:d.type.title.line,fontWeight:'700',letterSpacing:-.4,color:d.color.ink}}>Клиники для записи</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:d.space.section,justifyContent:'space-between'}}>{!query.isError&&clinics?.slice(0,limit).map(clinic=><View key={clinic.locationId} style={{width:mobile||clinics.length===1?'100%':width>=1440?'31.8%':'48%'}}><Card><View style={{gap:d.space.section,flexDirection:width>=1440&&clinics.length===1?'row':'column',alignItems:'flex-start'}}><ClinicVisual compact={width>=1440&&clinics.length===1}/><View style={{flexGrow:width>=1440&&clinics.length===1?1:0,flexShrink:width>=1440&&clinics.length===1?1:0,flexBasis:width>=1440&&clinics.length===1?0:'auto',width:mobile||clinics.length!==1?'100%':undefined,minWidth:0,flexDirection:'row',gap:d.space.component,alignItems:'flex-start'}}><View style={{width:44,height:48,borderRadius:14,backgroundColor:d.color.selected,alignItems:'center',justifyContent:'center'}}><OwnerIcon name="clinic" size={24}/></View><View style={{flex:1,minWidth:0,gap:d.space.tight}}><Text style={{fontWeight:'700',fontSize:d.type.body.size,lineHeight:d.type.body.line,color:d.color.ink}}>{clinicName(clinic.name)}</Text><Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:d.color.muted}}>{clinic.address}</Text></View></View>{serviceIntent?<CatalogOffer publicMode={publicMode} clinicId={clinic.clinicId} locationId={clinic.locationId} serviceId={serviceIntent.offers.find(o=>o.clinicId===clinic.clinicId&&o.locationId===clinic.locationId)!.serviceId} petSpecies={petSpecies}/>:<CatalogOverview horizontal={width>=1440&&clinics.length===1} publicMode={publicMode} clinicId={clinic.clinicId} locationId={clinic.locationId} petSpecies={petSpecies}/>}<View style={{alignSelf:'flex-start'}}><Button label="Открыть клинику" variant="ghost" onPress={()=>onOpenClinic({clinicId:clinic.clinicId,locationId:clinic.locationId})}/></View></View></Card></View>)}</View>
    {clinics&&clinics.length>limit?<Button label="Показать ещё клиники" variant="secondary" onPress={()=>setLimit(value=>value+6)}/>:null}
    {clinics?.length===0&&Boolean(term)&&Boolean(query.data?.clinics.length)?<StateMessage kind="empty" title="По этому запросу клиник не найдено" action={<Button label="Сбросить поиск" variant="secondary" onPress={()=>setSearch('')}/>}/>:null}
  </Screen>;
}


function CatalogOffer({clinicId,locationId,serviceId,petSpecies,initialSearch='',publicMode=false}:{initialSearch?:string;publicMode?:boolean;clinicId:string;locationId:string;serviceId:string;petSpecies?:string}){
 const {session}=useSession();
 const serviceQuery=useQuery({queryKey:['owner',publicMode?'public':session?.cacheScope,'clinic-services',clinicId,locationId],enabled:publicMode||Boolean(session),queryFn:({signal})=>clinicServiceApi.read((publicMode?undefined:session!.opaqueCredential),clinicId,locationId,signal)});
 const snapshot=!serviceQuery.isError&&!serviceQuery.isFetching&&(publicMode||session)?serviceQuery.data:undefined;
 const service=snapshot?.clinicId===clinicId&&snapshot.locationId===locationId?snapshot.services.find(item=>item.serviceId===serviceId):undefined;
 const eligible=Boolean(service&&supportsSpecies(service,petSpecies));
 const availability=useQuery({queryKey:['owner',publicMode?'public':session?.cacheScope,'catalog-offer-availability',clinicId,locationId,serviceId],enabled:Boolean((publicMode||session)&&eligible),queryFn:({signal})=>availabilityApi.read((publicMode?undefined:session!.opaqueCredential),{clinicId,locationId,serviceId},signal)});
 if(serviceQuery.isPending||serviceQuery.isFetching)return <Text style={{fontSize:d.type.label.size,color:'#52657d'}}>Проверяем условия услуги…</Text>;
 if(serviceQuery.isError||!service)return <Text style={{fontSize:d.type.label.size,color:'#52657d'}}>Условия услуги сейчас неизвестны. Проверьте их в карточке клиники.</Text>;
 if(!eligible)return <Text style={{fontSize:d.type.label.size,color:'#52657d'}}>Услуга недоступна для выбранного вида питомца.</Text>;
 const current=!availability.isError&&!availability.isFetching?availability.data:undefined;
 const nearest=current?.slots.filter(slot=>Date.parse(slot.startsAt)>Date.parse(current.observedAt)).sort((a,b)=>a.startsAt.localeCompare(b.startsAt))[0];
 return <View style={{gap:d.space.tight}}><Text style={{fontWeight:'600'}}>{serviceDisplay(service.name,service.price.amount).fromPrice?'От':'Ориентировочно'} {formatPrice(service.price.amount,service.price.currency)}</Text><Text style={{fontSize:d.type.label.size,color:'#52657d'}}>{availability.isPending||availability.isFetching?'Проверяем свободное время…':availability.isError||!current?'Свободное время сейчас неизвестно.':nearest?('Ближайшее окно: '+appointmentDate(nearest.startsAt,current.timezone)):'На ближайшие 14 дней свободного времени нет.'}</Text></View>;
}

function CatalogOverview({clinicId,locationId,petSpecies,publicMode,horizontal}:{horizontal:boolean;clinicId:string;locationId:string;petSpecies?:string;publicMode:boolean}){
 const {session}=useSession();
 const q=useQuery({queryKey:['owner',publicMode?'public':session?.cacheScope,'clinic-services',clinicId,locationId],enabled:publicMode||Boolean(session),queryFn:({signal})=>clinicServiceApi.read(publicMode?undefined:session!.opaqueCredential,clinicId,locationId,signal)});
 // Keep the child observer mounted during background refresh; remounting it restarts the shared stale query.
 const snapshot=!q.isError&&q.data?.clinicId===clinicId&&q.data.locationId===locationId?q.data:undefined;
 const services=snapshot?.services?.filter(s=>supportsSpecies(s,petSpecies));const first=services?.[0];
 if(!first)return null;
 return <View style={{gap:d.space.tight,minWidth:0,flexGrow:horizontal?1:0,flexShrink:horizontal?1:0,flexBasis:horizontal?0:'auto',width:horizontal?undefined:'100%'}}><Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:d.color.muted}}>Доступно услуг: {services!.length}</Text><Text style={{fontSize:d.type.body.size,lineHeight:d.type.body.line,fontWeight:'600',color:d.color.ink}}>{serviceDisplay(first.name).name}</Text><CatalogOffer clinicId={clinicId} locationId={locationId} serviceId={first.serviceId} petSpecies={petSpecies} publicMode={publicMode}/></View>;
}
