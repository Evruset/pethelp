import{designTokens as d}from'@/ui/owner-theme';
import { useState } from 'react';
import { Text, View } from 'react-native';
import {PetIdentity} from '@/ui/PetIdentity';
import {OwnerIcon,useOwnerViewport} from '@/ui/OwnerLayout';
import { Button, Card, Field, Screen, StateMessage } from '@/ui/primitives';
import { usePetJourney } from './PetJourneyProvider';
import type { PetSpecies } from './pet-api';

export function PetJourneyScreen({onBack,backLabel,intent='booking'}:{onBack?():void;backLabel?:string;intent?:'booking'|'health'}={}) {
  const journey = usePetJourney();
  const {mobile,tablet}=useOwnerViewport();
  const [creatingForm, setCreatingForm] = useState(false);
  const [name, setName] = useState('');
  const [species, setSpecies] = useState<PetSpecies>('DOG');
  const normalized = name.trim(); const invalid = Array.from(normalized).length < 1 || Array.from(normalized).length > 120;
  if (journey.loading) return <Screen title="Выберите питомца"><StateMessage kind="loading" title="Загружаем питомцев" /></Screen>;
  if (journey.error) return <Screen title="Выберите питомца"><StateMessage kind="error" title="Не удалось загрузить питомцев" action={<Button label="Повторить" onPress={journey.retry} />} /></Screen>;
  return <Screen title="Выберите питомца" onBack={onBack??journey.cancel} backLabel={backLabel??"На главную"} backDisabled={journey.creating} footer={!creatingForm && journey.pets.length>0 ? <>{!journey.selectedPetId?<Text>Выберите одного питомца, чтобы продолжить</Text>:null}<Button label={intent==='health'?'Открыть карточку':'Продолжить'} disabled={!journey.selectedPetId} onPress={journey.continueSelection}/></> : undefined}>
    <View style={{gap:10,paddingVertical:8}}><Text accessibilityRole="header" style={{fontSize:22,lineHeight:29,fontWeight:'700',letterSpacing:-.6,color:'#17233a'}}>{intent==='health'?'Чья история здоровья?':'Кому нужна помощь?'}</Text><Text style={{fontSize:15,lineHeight:23,color:'#596980'}}>{intent==='health'?'Откройте карточку и опубликованные сведения выбранного питомца.':'Выбранный питомец останется с вами на каждом шаге записи.'}</Text></View>
    {journey.pets.length === 0 && !creatingForm ? <StateMessage kind="empty" title="У вас пока нет питомцев" action={<Button label="Добавить питомца" onPress={() => setCreatingForm(true)} />} /> : null}
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:d.space.component,justifyContent:'flex-start'}}>{journey.pets.map((pet) => <View key={pet.petId} style={{width:mobile?'100%':tablet||journey.pets.length<3?'48%':'31%',maxWidth:mobile?undefined:d.layout.form}}><Card row={mobile} compact selected={journey.selectedPetId===pet.petId} onPress={()=>journey.select(pet.petId)}><View style={{flexDirection:'row',alignItems:'center',gap:12}}><View style={{flex:1,minWidth:0}}><PetIdentity name={pet.name} species={pet.species}/></View>{journey.selectedPetId===pet.petId?<OwnerIcon name="check" size={22}/>:<View style={{width:20,height:20,borderRadius:10,borderWidth:1,borderColor:'#b8c4d4'}}/>}</View></Card></View>)}</View>
    {journey.pets.length > 0 && !creatingForm ? <View style={{alignSelf:'flex-start'}}><Button label="Добавить питомца" variant="ghost" onPress={() => setCreatingForm(true)} /></View> : null}
    {journey.selectionStale ? <StateMessage kind="error" title="Выбранный питомец больше недоступен. Выберите другого или добавьте нового." /> : null}
    {creatingForm ? <View style={{ gap: 12 }}><Field label="Имя питомца" value={name} onChangeText={setName} error={name.length > 0 && invalid ? 'Введите от 1 до 120 символов' : undefined} />
      <View accessibilityRole="radiogroup" style={{ gap: 8 }}>{(['DOG','CAT','OTHER'] as PetSpecies[]).map((value) => <Card key={value} selected={species === value} onPress={() => setSpecies(value)}><Text>{value === 'DOG' ? 'Собака' : value === 'CAT' ? 'Кошка' : 'Другой вид'}</Text></Card>)}</View>
      {journey.createError ? <StateMessage kind="error" title="Не удалось сохранить питомца. Повторите попытку." /> : null}
      <Button label={journey.creating ? 'Сохраняем…' : 'Сохранить питомца'} disabled={invalid || journey.creating} onPress={() => { void journey.create({ name: normalized, species }).then(() => setCreatingForm(false)).catch(() => undefined); }} />
      <Button label="Отмена" variant="secondary" disabled={journey.creating} onPress={() => setCreatingForm(false)} /></View> : null}
  </Screen>;
}
