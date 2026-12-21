import {inHomeRegion,type HomeRegion} from './public-home-data';
import {useQuery} from '@tanstack/react-query';
import {Text,View,Platform} from 'react-native';
import {Button,Field,Screen,StateMessage} from '@/ui/primitives';
import {OwnerSection,OwnerQuietRow} from '@/ui/OwnerLayout';
import {clinicCatalogApi,type ClinicCatalogHandoff} from '@/clinics/clinic-catalog-api';
import {useServiceDiscovery} from '@/clinics/use-service-discovery';
import type {ServiceIntent} from '@/clinics/ServiceDiscoveryScreen';
import {serviceCategory} from '@/ui/service-category';
import {homeClinics} from './clinic-directory';
import {HomeClinicCards} from './HomeClinicCards';
export type ResultKind='all'|'clinics'|'services';
export function PublicSearchResults({region='all',search,onSearch,kind,onKind,onBack,onClinic,onService}:{region?:HomeRegion;search:string;onSearch(value:string):void;kind:ResultKind;onKind(value:ResultKind):void;onBack():void;onClinic(value:ClinicCatalogHandoff):void;onService(value:ServiceIntent):void}){
 const clinics=useQuery({queryKey:['owner','public','clinic-catalog'],queryFn:({signal})=>clinicCatalogApi.list(undefined,signal)});
 const services=useServiceDiscovery(true,region);
 const eligible=homeClinics(clinics.data?.clinics??[],'',!clinics.isError).filter(row=>inHomeRegion(row,region));
 const rows=homeClinics(clinics.data?.clinics??[],search,!clinics.isError).filter(row=>inHomeRegion(row,region));
 const term=search.trim().toLocaleLowerCase('ru');
 const choices=services.isError?[]:services.data?.filter(s=>s.label.toLocaleLowerCase('ru').includes(term)).map(s=>({...s,offers:s.offers.filter(o=>eligible.some(r=>r.kind==='booking'&&r.clinic.clinicId===o.clinicId&&r.clinic.locationId===o.locationId))})).filter(s=>s.offers.length)??[];
 return <Screen title={kind==='clinics'?'Справочник клиник':'Результаты поиска'} onBack={onBack} backLabel="На главную">
  {region!=='all'?<Text>Регион: {region==='mo'?'Московская область':'Москва'}</Text>:null}
  <Field label="Поиск услуги, клиники или адреса" placeholder="Услуга, клиника или адрес" value={search} onChangeText={onSearch}/>
  {search.trim()?<View style={{alignSelf:'flex-start'}}><Button label="Сбросить поиск" variant="secondary" onPress={()=>onSearch('')}/></View>:null}
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{([['all','Все'],['services','Услуги'],['clinics','Клиники']] as const).map(([value,label])=><Button key={value} label={label} variant={kind===value?'primary':'secondary'} onPress={()=>onKind(value)}/>)}</View>
  {kind!=='clinics'?<OwnerSection title="Услуги">
   {services.isPending?<StateMessage kind="loading" title="Загружаем услуги"/>:services.isError?<StateMessage kind="error" title="Не удалось загрузить услуги" action={<Button label="Повторить загрузку услуг" onPress={()=>{void services.refetch();}}/>}/>:choices.length?choices.map(item=><OwnerQuietRow key={JSON.stringify(item.offers)} icon={serviceCategory(item.label).icon} title={item.label} label={choices.filter(x=>x.label===item.label).length>1?`${item.label} · ${item.composition??item.origin??'Состав уточняйте в клинике'}`:item.label} subtitle={item.composition??item.origin??`Предложений: ${item.offers.length}`} onPress={()=>onService(item)}/>):<Text>Услуги по этому запросу не найдены.</Text>}
  </OwnerSection>:null}
  {kind!=='services'?<OwnerSection title={`Клиники · ${rows.length}`}>
   <Text>Справочные карточки ведут на официальные сайты. Запись через Vetora доступна только у подключённых клиник.</Text>
   {clinics.isPending?<StateMessage kind="loading" title="Загружаем подключённые клиники"/>:null}
   {clinics.isError?<StateMessage kind="error" title="Подключённые клиники временно недоступны. Справочник доступен." action={<Button label="Повторить загрузку клиник" onPress={()=>{void clinics.refetch();}}/>}/>:null}
   {Platform.OS==='web'?<HomeClinicCards rows={rows} onClinic={onClinic}/>:null}
   {!rows.length&&!clinics.isPending?<Text>Клиники по этому запросу не найдены.</Text>:null}
  </OwnerSection>:null}
 </Screen>;
}
