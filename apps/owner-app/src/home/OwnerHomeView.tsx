import {OwnerArtwork} from '@/ui/OwnerArtwork';
import type {ReactNode} from 'react';
import {Text,View} from 'react-native';
import type {Appointment} from '@/appointments/appointments-api';
import {appointmentDate} from '@/appointments/appointment-date';
import {clinicName} from '@/ui/product-display';
import {PetIdentity} from '@/ui/PetIdentity';
import {Button,Screen,StatusBadge} from '@/ui/primitives';
import {OwnerColumns,OwnerQuietRow,OwnerSection,useOwnerViewport} from '@/ui/OwnerLayout';
import {designTokens as d} from '@/ui/owner-theme';
type Pet={petId:string;name:string;species:string};
export function OwnerHomeView({pet,next,pending,onPets,onBook,onClinics,onProfile,onOpenAppointment,onAppointments,feedback,petFeedback,emptyPet,appointmentsReady,onExplore}:{onExplore?():void;appointmentsReady:boolean;pet?:Pet;next?:Appointment;pending?:Appointment;onPets():void;onBook():void;onClinics():void;onProfile():void;onOpenAppointment():void;onAppointments():void;feedback:ReactNode;petFeedback:ReactNode;emptyPet?:ReactNode}){
 const {mobile,width}=useOwnerViewport();const panel={backgroundColor:d.color.surface,borderRadius:d.radius.panel,padding:d.space.section,gap:d.space.component};
 const visit=next??pending;
 return <Screen title="Здравствуйте">{feedback}
  <OwnerColumns primary={<View style={{...panel,backgroundColor:d.color.selected,padding:mobile?d.space.section:d.space.page,gap:d.space.section}}>
   <View style={{flexDirection:width>=1440?'row':'column',alignItems:'center',gap:d.space.section}}><View style={{flexGrow:1,flexShrink:1,flexBasis:'auto',maxWidth:720,gap:d.space.control}}><Text style={{color:d.color.primary,fontSize:d.type.label.size,fontWeight:'600'}}>Забота о питомце — каждый день</Text><Text accessibilityRole="header" style={{fontSize:mobile?d.type.title.size:d.type.display.size,lineHeight:mobile?d.type.title.line:d.type.display.line,fontWeight:'700',color:d.color.ink}}>Найдите подходящий приём</Text><Text style={{fontSize:d.type.body.size,lineHeight:d.type.body.line,color:d.color.muted}}>Выберите услугу или клинику. Питомца и детали заявки укажете после выбора времени.</Text></View>{width>=1440?<OwnerArtwork kind="care" width={260} height={180} decorative priority/>:null}</View>
   <View style={{flexDirection:mobile?'column':'row',flexWrap:'wrap',gap:d.space.control}}><Button label={pet?'Записать питомца':'Выбрать услугу'} accessibilityLabel="Записать питомца" onPress={pet?onBook:onExplore??onClinics}/><Button label="Найти клинику" variant="secondary" onPress={pet?onClinics:onExplore??onClinics}/></View>
  </View>} secondary={visit?<View style={panel}><OwnerSection title={next?'Ближайший приём':'Ожидаем решения клиники'}><StatusBadge label={visit.presentation.label} tone={next?visit.presentation.tone:'warning'}/><Text style={{fontSize:d.type.title.size,lineHeight:d.type.title.line,fontWeight:'700',color:d.color.ink}}>{appointmentDate(visit.startsAt,visit.timezone)}</Text><Text style={{fontSize:d.type.body.size,color:d.color.ink}}>{visit.pet.name}</Text><Text style={{fontSize:d.type.label.size,lineHeight:d.type.label.line,color:d.color.muted}}>{clinicName(visit.clinic.name)} · {visit.clinic.address}</Text><Button label={next?'Посмотреть запись':'Проверить заявку'} variant="secondary" onPress={next?onOpenAppointment:onAppointments}/></OwnerSection></View>:<View style={panel}><OwnerSection title="Ваши записи">{appointmentsReady?<Text style={{color:d.color.muted}}>Предстоящих записей пока нет.</Text>:null}<Button label="Мои записи и заявки" variant="secondary" onPress={onAppointments}/></OwnerSection></View>}/>
  <View style={{flexDirection:mobile?'column':'row',gap:d.space.section,alignItems:'flex-start'}}>
   <View style={{...panel,flex:mobile?undefined:1,width:mobile?'100%':undefined}}><OwnerSection title="Ваши питомцы">{petFeedback}{pet?<><PetIdentity name={pet.name} species={pet.species}/><OwnerQuietRow icon="paw" title="Карточка и история здоровья" subtitle="Профиль питомца и опубликованные результаты" onPress={onProfile}/><Button label="Все питомцы" variant="tertiary" onPress={onPets}/></>:emptyPet}</OwnerSection></View>
   <View style={{...panel,flex:mobile?undefined:1,width:mobile?'100%':undefined}}><OwnerSection title="Записи и поиск"><OwnerQuietRow icon="calendar" title="Мои записи и заявки" subtitle="Статус, решения клиники и история" onPress={onAppointments}/>{onExplore?<OwnerQuietRow icon="search" title="Поиск без выбора питомца" subtitle="Посмотреть услуги и клиники" onPress={onExplore}/>:null}</OwnerSection></View>
  </View>
 </Screen>;
}
