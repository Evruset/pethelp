import type {CatalogRegion} from './catalog-region';
import type {OwnerIconName} from '@/ui/OwnerLayout';
import {serviceCategory} from '@/ui/service-category';
import {designTokens as d} from '@/ui/owner-theme';
import {useState} from 'react';
import {Text,View} from 'react-native';
import {useServiceDiscovery} from './use-service-discovery';
import {Button,Field,Screen,StateMessage} from '@/ui/primitives';
import {OwnerColumns,OwnerQuietRow,OwnerSection} from '@/ui/OwnerLayout';
export type ServiceIntent={label:string;composition?:string;origin?:string;offers:{clinicId:string;locationId:string;serviceId:string}[]};
export function ServiceDiscoveryScreen({onSelect,onClinicFirst,onBack,petName,initialSearch='',publicMode=false,initialCategory,region='all'}:{region?:CatalogRegion;initialCategory?:OwnerIconName;initialSearch?:string;publicMode?:boolean;petName?:string;onSelect(value:ServiceIntent):void;onClinicFirst():void;onBack():void}){
 const [search,setSearch]=useState(initialSearch);const [category,setCategory]=useState(initialCategory);
 const query=useServiceDiscovery(publicMode,region);
 const noPublishedServices=!query.isError&&query.data?.length===0;
 const categoryLabel=category?({therapy:'Терапия',vaccination:'Вакцинация',diagnostic:'Диагностика',dental:'Стоматология',surgery:'Хирургия'} as Partial<Record<OwnerIconName,string>>)[category]:undefined;
 const visible=query.isError?[]:query.data?.filter(s=>(!category||serviceCategory(s.label).icon===category)&&s.label.toLocaleLowerCase('ru').includes(search.trim().toLocaleLowerCase('ru')));
 return <Screen title="Записаться" onBack={onBack} backLabel="На главную">{categoryLabel?<View style={{flexDirection:'row',alignItems:'center',gap:d.space.control}}><Text>Категория: {categoryLabel}</Text><Button label="Все услуги" variant="tertiary" onPress={()=>setCategory(undefined)}/></View>:null}
  {petName?<Text style={{fontSize:d.type.label.size,color:d.color.muted}}>Для питомца: {petName}</Text>:null}
  <OwnerColumns primary={<View style={{gap:d.space.section,backgroundColor:d.color.surface,borderRadius:d.radius.panel,padding:d.space.section}}><View style={{gap:d.space.tight}}><Text accessibilityRole="header" style={{fontSize:d.type.title.size,lineHeight:d.type.title.line,fontWeight:'700',color:d.color.ink}}>Что нужно {petName??'питомцу'}?</Text><Text style={{fontSize:d.type.body.size,lineHeight:d.type.body.line,color:d.color.muted}}>Найдите услугу, затем сравните клиники и время.</Text></View><View style={{width:'100%',maxWidth:560}}><Field label="Поиск услуги" value={search} onChangeText={setSearch} placeholder="Название услуги"/></View>
   {query.isPending?<StateMessage kind="loading" title="Загружаем доступные услуги"/>:null}
   {query.isError?<StateMessage kind="error" title="Не удалось загрузить услуги" action={<Button label="Повторить" onPress={()=>{void query.refetch();}}/>}/>:null}
   <OwnerSection title="Услуги для записи">{visible?.map(item=><OwnerQuietRow key={item.offers.map(o=>o.serviceId).join(':')} icon={serviceCategory(item.label).icon} title={item.label} label={(query.data?.filter(x=>x.label===item.label).length??0)>1?`${item.label} · ${item.composition??item.origin??'Состав уточняйте в клинике'}`:item.label} subtitle={item.composition??item.origin??`Предложений: ${item.offers.length}`} onPress={()=>onSelect(item)}/>)}</OwnerSection>
   {visible?.length===0?<StateMessage kind="empty" title={noPublishedServices?'Клиники пока не опубликовали услуги для онлайн-записи':'По вашему запросу услуги не найдены'} action={noPublishedServices?<View style={{gap:d.space.control}}><Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:d.color.muted}}>В справочнике можно выбрать реальный филиал и уточнить состав услуг на его официальном сайте.</Text><Button label="Открыть справочник клиник" variant="secondary" onPress={onClinicFirst}/></View>:<Button label="Сбросить поиск" variant="secondary" onPress={()=>{setSearch('');setCategory(undefined);}}/>}/>:null}
  </View>} secondary={<View style={{gap:d.space.component,padding:d.space.section,backgroundColor:d.color.surface,borderRadius:d.radius.panel}}><OwnerSection title="Начать с клиники"><Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:d.color.muted}}>Если уже знаете, куда обратиться, выберите филиал в каталоге.</Text><Button label="Выбрать клинику сначала" variant="secondary" onPress={onClinicFirst}/></OwnerSection></View>}/>
 </Screen>;
}
