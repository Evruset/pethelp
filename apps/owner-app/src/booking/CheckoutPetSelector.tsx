import {PetIdentity} from '@/ui/PetIdentity';
import {useOwnerViewport} from '@/ui/OwnerLayout';
import {designTokens as d} from '@/ui/owner-theme';
import {ApiError} from '@/api/errors';
import {useEffect,useRef,useState} from 'react';
import {Text,View} from 'react-native';
import {Button,Card,Field,StateMessage} from '@/ui/primitives';
import {petApi,type Pet,type PetSpecies} from '@/pets/pet-api';
import {supportsSpecies,type ClinicService} from '@/clinics/clinic-service-api';
import {speciesName} from '@/ui/product-display';

export function CheckoutPetSelector({pets,selectedId,service,credential,locked,onSelect,onCreated,onOperationChange}:{pets:Pet[];selectedId:string|null;service?:ClinicService;credential:string;locked:boolean;onSelect(id:string):void;onCreated(pet:Pet):void;onOperationChange(busy:boolean):void}){
 const {desktop}=useOwnerViewport();
 const [adding,setAdding]=useState(false),[name,setName]=useState(''),[species,setSpecies]=useState<PetSpecies>('DOG'),[busy,setBusy]=useState(false),[failure,setFailure]=useState(false),[uncertain,setUncertain]=useState(false);
 const flight=useRef(false),pending=useRef<{key:string;name:string;species:PetSpecies}|null>(null),active=useRef(true);
 useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
 const disabled=locked||busy||uncertain;
 async function create(){if(locked||flight.current||!name.trim()||!service||!supportsSpecies(service,species))return;flight.current=true;onOperationChange(true);setBusy(true);setFailure(false);
  try{if(!pending.current){const key=globalThis.crypto?.randomUUID?.();if(!key)throw new Error('SECURE_RANDOM_UNAVAILABLE');pending.current={key,name:name.trim(),species};}const command=pending.current;const pet=await petApi.create(credential,{name:command.name,species:command.species},command.key);if(active.current){onCreated(pet);pending.current=null;setUncertain(false);setAdding(false);setName('');onOperationChange(false);}}
  catch(error){if(active.current){const rejected=error instanceof ApiError&&error.status!==undefined&&error.status<500;if(rejected)pending.current=null;setFailure(true);setUncertain(Boolean(pending.current));onOperationChange(Boolean(pending.current));}}
  finally{flight.current=false;if(active.current)setBusy(false);}
 }
 return <View style={{gap:d.space.control}}><Text accessibilityRole="header" style={{fontSize:d.type.section.size,fontWeight:'700',color:'#19263d'}}>Кого записываем</Text>
  <View accessibilityRole="radiogroup" accessibilityLabel="Питомец для записи" style={{gap:d.space.tight,flexDirection:desktop?'row':'column',flexWrap:'wrap'}}>{pets.map(pet=>{const eligible=Boolean(service&&supportsSpecies(service,pet.species));return <View key={pet.petId} style={{width:desktop?'48%':'100%'}}><Card compact selected={pet.petId===selectedId} disabled={disabled||!eligible} onPress={()=>onSelect(pet.petId)}><PetIdentity name={pet.name} species={pet.species}/>{!eligible?<Text>Услуга не подходит этому виду питомца</Text>:null}</Card></View>;})}</View>
  {!adding?<Button label="Добавить питомца" variant="ghost" disabled={locked} onPress={()=>setAdding(true)}/>:<View style={{gap:d.space.tight}}><Field label="Имя нового питомца" value={name} onChangeText={setName} editable={!disabled} maxLength={120}/><View accessibilityRole="radiogroup" accessibilityLabel="Вид нового питомца" style={{gap:d.space.tight}}>{(['DOG','CAT','OTHER'] as const).map(value=><Card compact key={value} selected={species===value} disabled={disabled||!service||!supportsSpecies(service,value)} onPress={()=>setSpecies(value)}><Text>{speciesName(value)}</Text></Card>)}</View>
   {failure?<StateMessage kind="error" title="Не удалось сохранить питомца. Повторите сохранение тех же данных."/>:null}
   <Button label={busy?'Сохраняем…':'Сохранить питомца'} variant="secondary" disabled={locked||busy||!name.trim()||!service||!supportsSpecies(service,species)} onPress={()=>void create()}/>
   <Button label="Отмена" variant="ghost" disabled={disabled} onPress={()=>setAdding(false)}/>
  </View>}
 </View>;
}
