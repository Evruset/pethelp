import {ProfileScreen} from '@/home/ProfileScreen';
import {router} from 'expo-router';
import {OwnerNavigationProvider,type OwnerDestination} from '@/ui/OwnerLayout';
import {OwnerHomeView} from '@/home/OwnerHomeView';
import {ServiceDiscoveryScreen,type ServiceIntent} from '@/clinics/ServiceDiscoveryScreen';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useSession } from '@/session/SessionProvider';
import { useAuthJourney } from '@/auth/AuthJourneyProvider';
import { usePetJourney } from '@/pets/PetJourneyProvider';
import { PetJourneyScreen } from '@/pets/PetJourneyScreen';
import { petApi } from '@/pets/pet-api';
import { ClinicCatalogScreen } from '@/clinics/ClinicCatalogScreen';
import type { ClinicCatalogHandoff } from '@/clinics/clinic-catalog-api';
import { ClinicServiceScreen } from '@/clinics/ClinicServiceScreen';
import type { ClinicServiceHandoff } from '@/clinics/clinic-service-api';
import { AvailabilityScreen } from '@/clinics/AvailabilityScreen';
import type { AvailabilityHandoff } from '@/clinics/availability-api';
import { BookingReviewScreen } from '@/booking/BookingReviewScreen';
import { PetDiaryScreen } from '@/pets/PetDiaryScreen';
import { MedicalSharingScreen } from '@/medical-sharing/MedicalSharingScreen';
import { OwnerAppointmentsScreen } from '@/appointments/OwnerAppointmentsScreen';
import { appointmentsApi } from '@/appointments/appointments-api';
import {PetIdentity} from '@/ui/PetIdentity';
import { Button, StateMessage } from '@/ui/primitives';

export default function AuthenticatedHomeScreen() {
  const {session}=useSession();
  return <AuthorityScopedHome key={`${session?.cacheScope}:${session?.opaqueCredential}`}/>;
}
function AuthorityScopedHome() {
  const [authorityGeneration,setAuthorityGeneration]=useState(()=>`${Date.now()}-${Math.random()}`);
  const [serviceIntent,setServiceIntent]=useState<ServiceIntent|null>(null);
  const [bookingEntry,setBookingEntry]=useState<'service'|'clinic'>('service');
  const [bookingPetId,setBookingPetId]=useState<string|null>(null);
  const [preferredPet,setPreferredPet]=useState<string|null>(null);
  const [petOrigin,setPetOrigin]=useState<'profile'|'home'>('home');
  const [profile,setProfile]=useState(false);
  const [openedClinic,setOpenedClinic]=useState<ClinicCatalogHandoff|null>(null);
  const [rememberedService,setRememberedService]=useState<ClinicServiceHandoff|null>(null);
  const [rememberedAvailability,setRememberedAvailability]=useState<AvailabilityHandoff|null>(null);
  const [selectedService,setSelectedService]=useState<ClinicServiceHandoff|null>(null);
  const [selectedAvailability,setSelectedAvailability]=useState<AvailabilityHandoff|null>(null);
  const [petIntent,setPetIntent]=useState<'BOOKING'|'DIARY'|null>(null);
  const [sharing,setSharing]=useState(false);
  const [appointments,setAppointments]=useState<{ holdId?: string; petId?: string } | null>(null);
  const [viewedPet,setViewedPet]=useState<string | null>(null);
  const { error, logout, session } = useSession();
  const { resumedIntent, consumeResumedIntent } = useAuthJourney();
  const pets = usePetJourney();
  const petQuery = useQuery({ queryKey: ['owner', session?.cacheScope, 'pets'], enabled: Boolean(session), queryFn: ({ signal }) => petApi.list(session!.opaqueCredential, signal) });
  const appointmentQuery = useQuery({ queryKey: ['owner', session?.cacheScope, 'appointments'], enabled: Boolean(session), queryFn: ({ signal }) => appointmentsApi.list(session!.opaqueCredential, signal) });
  useEffect(()=>{if(pets.continuedPetId)setPreferredPet(pets.continuedPetId);},[pets.continuedPetId]);
  const home = () => { setPetOrigin('home');setProfile(false); setOpenedClinic(null); setSelectedService(null); setSelectedAvailability(null); setPetIntent(null); setAppointments(null); setViewedPet(null);setSharing(false); pets.cancel(); };
  const book = (entry:'service'|'clinic'='service',petId:string|null=null) => { setBookingPetId(petId); setServiceIntent(null);setRememberedService(null);setRememberedAvailability(null);setBookingEntry(entry); setAuthorityGeneration(`${Date.now()}-${Math.random()}`); home(); consumeResumedIntent(); setPetIntent('BOOKING'); };
  const openAppointment = (holdId: string) => { home(); void appointmentQuery.refetch(); setAppointments({ holdId }); };
  const diaryPet = !petQuery.isError ? petQuery.data?.find(pet => pet.petId === viewedPet || petIntent === 'DIARY' && pet.petId === pets.continuedPetId) : undefined;
  const currentPet=!petQuery.isError?(petQuery.data?.find(p=>p.petId===preferredPet)??petQuery.data?.[0]):undefined;
  const active:OwnerDestination=profile?'profile':appointments?'bookings':diaryPet||petIntent==='DIARY'?'health':petIntent==='BOOKING'||openedClinic||selectedService||selectedAvailability?'book':'home';
  function renderContent(){
  if(profile)return <ProfileScreen feedback={error==='SESSION_CLEANUP_FAILED'?<Text accessibilityRole="alert">Не удалось завершить выход. Повторите попытку.</Text>:undefined} onBack={home} onPets={()=>{setPetOrigin('profile');setProfile(false);setPetIntent('DIARY');pets.start();}} onBookings={()=>{setProfile(false);setAppointments({});}} onSharing={()=>{setProfile(false);setSharing(true);}} onLogout={()=>{void logout();}}/>;
  if(sharing)return <MedicalSharingScreen onBack={()=>{setSharing(false);setProfile(true);}}/>;
  if(appointments)return <OwnerAppointmentsScreen initialHoldId={appointments.holdId} petId={appointments.petId} onBack={home} onBook={()=>book()}/>;
  if(diaryPet)return <PetDiaryScreen initialSection="profile" key={diaryPet.petId} petId={diaryPet.petId} petName={diaryPet.name} species={diaryPet.species} createdAt={diaryPet.createdAt} appointments={!appointmentQuery.isError?appointmentQuery.data:undefined} onBack={petOrigin==='profile'?()=>{setViewedPet(null);setPetIntent(null);pets.cancel();setProfile(true);}:home} onSwitchPet={()=>{setViewedPet(null);setPetIntent('DIARY');pets.start();}} onAppointments={()=>{setAppointments({petId:diaryPet.petId});}} onBook={()=>book('service',diaryPet.petId)}/>;
  if(selectedAvailability)return <BookingReviewScreen availablePets={!petQuery.isError?petQuery.data??[]:[]} onPetChange={setBookingPetId} petId={!petQuery.isError?(bookingPetId??(petQuery.data?.length===1?petQuery.data[0].petId:null)):null} context={selectedAvailability} authorityGeneration={authorityGeneration} onBack={()=>setSelectedAvailability(null)} onConflict={()=>setSelectedAvailability(null)} onDone={()=>{home();void appointmentQuery.refetch();}} onOpenAppointment={openAppointment}/>;
  if(selectedService)return <AvailabilityScreen backLabel={serviceIntent?"Назад к клиникам":"Назад к услугам"} petSpecies={petQuery.data?.find(p=>p.petId===(bookingPetId||pets.continuedPetId))?.species} petName={petQuery.data?.find(p=>p.petId===(bookingPetId||pets.continuedPetId))?.name} key={`${authorityGeneration}:${selectedService.clinicId}:${selectedService.locationId}:${selectedService.serviceId}`} authorityGeneration={authorityGeneration} context={selectedService} initialSelection={rememberedAvailability??undefined} onSelectionChange={value=>setRememberedAvailability(value??null)} onBack={()=>{setSelectedService(null);if(serviceIntent)setOpenedClinic(null);}} onContinue={value=>{setRememberedAvailability(value);setSelectedAvailability(value);}}/>;
  if(openedClinic)return <ClinicServiceScreen key={`${session?.opaqueCredential}:${openedClinic.clinicId}:${openedClinic.locationId}`} clinic={openedClinic} petSpecies={petQuery.data?.find(p=>p.petId===(bookingPetId||pets.continuedPetId))?.species} initialServiceId={rememberedService?.clinicId===openedClinic.clinicId&&rememberedService?.locationId===openedClinic.locationId?rememberedService.serviceId:serviceIntent?.offers.find(o=>o.clinicId===openedClinic.clinicId&&o.locationId===openedClinic.locationId)?.serviceId} onBack={()=>setOpenedClinic(null)} onContinue={value=>{if(value.clinicId!==rememberedService?.clinicId||value.locationId!==rememberedService?.locationId||value.serviceId!==rememberedService?.serviceId)setRememberedAvailability(null);setRememberedService(value);setSelectedService(value);}}/>;
  if(petIntent==='BOOKING'){if(bookingEntry==='service'&&!serviceIntent)return <ServiceDiscoveryScreen petName={petQuery.data?.find(p=>p.petId===(bookingPetId||pets.continuedPetId))?.name} onBack={home} onClinicFirst={()=>setBookingEntry('clinic')} onSelect={setServiceIntent}/>;return <ClinicCatalogScreen petSpecies={petQuery.data?.find(p=>p.petId===(bookingPetId||pets.continuedPetId))?.species} petName={petQuery.data?.find(p=>p.petId===(bookingPetId||pets.continuedPetId))?.name} serviceIntent={serviceIntent??undefined} onClose={()=>{if(bookingEntry==='service')setServiceIntent(null);else home();}} onOpenClinic={value=>{setOpenedClinic(value);const offer=serviceIntent?.offers.find(o=>o.clinicId===value.clinicId&&o.locationId===value.locationId);if(offer){if(offer.serviceId!==rememberedService?.serviceId||offer.locationId!==rememberedService?.locationId)setRememberedAvailability(null);setRememberedService(offer);setSelectedService(offer);}}}/>;}
  if (pets.active) return <PetJourneyScreen intent={petIntent==='DIARY'?'health':'booking'} backLabel={petOrigin==='profile'?'Назад в профиль':undefined} onBack={petOrigin==='profile'?()=>{pets.cancel();setPetIntent(null);setProfile(true);}:undefined}/>;
  const selectedPet=!petQuery.isError?(petQuery.data?.find(p=>p.petId===preferredPet)??petQuery.data?.[0]):undefined;
  const next = !appointmentQuery.isError ? appointmentQuery.data?.filter(item => item.bucket !== 'HISTORY' && item.state === 'CONFIRMED' && item.pet.id === selectedPet?.petId).sort((a,b) => a.startsAt.localeCompare(b.startsAt))[0] : undefined;
  const openPets=()=>{setPetOrigin('home');setPetIntent('DIARY');pets.start();};
  return <OwnerHomeView onExplore={()=>router.push('/(app)/explore')} appointmentsReady={appointmentQuery.isSuccess&&!appointmentQuery.isError} pending={!appointmentQuery.isError?appointmentQuery.data?.find(item=>item.bucket!=='HISTORY'&&item.state==='MANUAL_CONFIRM_PENDING'&&item.pet.id===selectedPet?.petId):undefined} pet={selectedPet} next={!appointmentQuery.isError?next:undefined} onPets={openPets} onBook={()=>book()} onClinics={()=>book('clinic')} onProfile={()=>{setPetOrigin('home');if(selectedPet)setViewedPet(selectedPet.petId);else openPets();}} onOpenAppointment={()=>{if(next)openAppointment(next.holdId);}} onAppointments={()=>setAppointments({})}
    feedback={<>
      {resumedIntent?.kind==='START_BOOKING'?<StateMessage kind="empty" title="Вход выполнен. Продолжите запись." action={<Button label="Продолжить запись" onPress={()=>book()}/>}/>:null}
      {error==='SESSION_CLEANUP_FAILED'?<Text accessibilityRole="alert">Не удалось завершить выход. Повторите попытку.</Text>:null}
      {appointmentQuery.isPending?<StateMessage kind="loading" title="Проверяем записи"/>:null}
      {appointmentQuery.isError?<StateMessage kind="error" title="Не удалось обновить ближайшую запись" action={<Button label="Обновить" onPress={()=>{void appointmentQuery.refetch();}}/>}/>:null}
      {!appointmentQuery.isError&&appointmentQuery.data?.some(item=>item.bucket==='REQUIRES_ACTION')?<View style={{gap:8}}><Text style={{fontWeight:'600'}}>Есть записи, требующие внимания</Text><Button label="Посмотреть записи" variant="ghost" onPress={()=>setAppointments({})}/></View>:null}
    </>}
    petFeedback={<>{petQuery.isPending?<StateMessage kind="loading" title="Загружаем питомцев"/>:null}{petQuery.isError?<StateMessage kind="error" title="Не удалось загрузить питомцев" action={<Button label="Повторить" onPress={()=>{void petQuery.refetch();}}/>}/>:null}</>}
    emptyPet={petQuery.isSuccess?<StateMessage kind="empty" title="Сохраните питомца для личной истории здоровья" action={<Button label="Добавить питомца" variant="secondary" onPress={openPets}/>}/>:null}
  />;
  }
  return <OwnerNavigationProvider value={{active,discoveryActive:bookingEntry==='clinic'?'clinics':'services',onClinics:()=>book('clinic'),onServices:()=>book(),onHome:home,onBook:()=>book(),onBookings:()=>{home();void appointmentQuery.refetch();setAppointments({});},onHealth:()=>{home();if(currentPet)setViewedPet(currentPet.petId);else{setPetIntent('DIARY');pets.start();}},onProfile:()=>{home();setProfile(true);}}}>{renderContent()}</OwnerNavigationProvider>;
}
