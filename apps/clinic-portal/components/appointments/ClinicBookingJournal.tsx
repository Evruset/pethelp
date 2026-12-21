'use client';

import Link from 'next/link';
import {ClinicalOversight} from '@/components/clinical/ClinicalTasks';
import {useCallback, useEffect, useRef, useState} from 'react';
import {useEffectiveSession} from '@/components/auth/EffectiveSessionProvider';
import {ClinicQueueClientV2, isQueuePayload} from '@/components/queue/ClinicQueueClientV2';
import type {ManualConfirmationQueue} from '@/lib/api/clinic-queue';
import {fetchClinicWorkspaceHome, type ClinicWorkspaceHome} from '@/lib/api/clinic-workspace-home';
import {loadJournalAppointments, journalAppointmentsComplete, type JournalAppointments} from '@/lib/journal-appointments';
import {isJournalDay, journalDayAt, journalReturnHref, shiftJournalDay} from '@/lib/journal-day';
import {timezoneLabel} from '@/lib/product-display';
import {AppointmentCard} from './ClinicAppointmentsRegistry';

type Props = {workspace?:ClinicWorkspaceHome; onScopeLoss?:()=>void; onDecision?:()=>void; clinicId:string; locationId:string; initialDay?:string; alternativeEnabled:boolean; auditEnabled:boolean; patientsEnabled:boolean};

export function ClinicBookingJournal(props:Props) {
  const effective=useEffectiveSession();
  if(effective.loading)return <p role="status">Проверяем доступ к журналу…</p>;
  if(effective.error||!effective.session||!effective.hasClinicScope(props.clinicId,props.locationId)
    ||!effective.hasCapability('appointment.registry.read')&&!effective.hasCapability('booking.queue.read')) return <p role="alert">Нет доступа к журналу этой локации.</p>;
  const identity=JSON.stringify([effective.session.subjectId,effective.session.roles,effective.session.effectiveCapabilities,effective.session.clinicScopes,props.clinicId,props.locationId]);
  return <ScopedJournal key={identity} {...props}/>;
}

function ScopedJournal({workspace,onScopeLoss,onDecision,clinicId,locationId,initialDay,alternativeEnabled,auditEnabled,patientsEnabled}:Props) {
  const effective=useEffectiveSession();
  const queueAllowed=effective.hasCapability('booking.queue.read');
  const registryAllowed=effective.hasCapability('appointment.registry.read');
  const canDecide=Boolean(effective.session?.roles.some(role=>role==='CLINIC_ADMIN'||role==='CLINIC_RECEPTIONIST'));
  const [search,setSearch]=useState('');
  const [standalone,setMetadata]=useState<ClinicWorkspaceHome|null>(null);
  const metadata=workspace??standalone;
  const embedded=Boolean(workspace);
  const ready=Boolean(metadata);
  const [metadataError,setMetadataError]=useState(false);
  const [day,setDay]=useState<string|null>(isJournalDay(initialDay)?initialDay:workspace?journalDayAt(workspace.serverNow,workspace.context?.timezone??"UTC"):null);
  const [queue,setQueue]=useState<ManualConfirmationQueue|null>(null);
  const [queueError,setQueueError]=useState(false);
  const [appointments,setAppointments]=useState<JournalAppointments|null>(null);
  const [appointmentError,setAppointmentError]=useState(false);
  const [loading,setLoading]=useState(false);
  const [lost,setLost]=useState(false);
  const [busy,setBusy]=useState(false);
  const [revision,setRevision]=useState(0);
  const active=useRef<AbortController|null>(null);
  const alive=useRef(true);
  const initialRequest=useRef<AbortController|null>(null);
  const timezone=metadata?.context?.timezone??'UTC';
  const base=`/clinics/${encodeURIComponent(clinicId)}/locations/${encodeURIComponent(locationId)}`;
  const loseAccess=useCallback(()=>{active.current?.abort();initialRequest.current?.abort();setQueue(null);setAppointments(null);setMetadata(null);setLost(true);onScopeLoss?.();},[onScopeLoss]);
  const accessError=useCallback((error:unknown)=>{
    if(error&&typeof error==='object'&&'status' in error&&(error.status===401||error.status===403)){loseAccess();return true;}return false;
  },[loseAccess]);
  const readback=useCallback(()=>{onDecision?.();setRevision(value=>value+1);requestAnimationFrame(()=>document.getElementById('journal-title')?.focus());},[onDecision]);

  useEffect(()=>{
    alive.current=true;const controller=new AbortController();initialRequest.current=controller;
    if(!embedded)void fetchClinicWorkspaceHome({clinicId,locationId,signal:controller.signal}).then(value=>{
      if(controller.signal.aborted)return;setMetadata(value);setDay(current=>current??journalDayAt(value.serverNow,value.context?.timezone??'UTC'));
    }).catch(error=>{if(!controller.signal.aborted&&!accessError(error))setMetadataError(true);});
    if(queueAllowed)void fetch(`/api/clinic/${clinicId}/locations/${locationId}/booking-queue`,{cache:'no-store',signal:controller.signal}).then(async response=>{
      if(response.status===401||response.status===403)throw {status:response.status};
      const value:unknown=await response.json();if(!response.ok||!isQueuePayload(value,clinicId,locationId))throw new Error('QUEUE_UNAVAILABLE');
      if(!controller.signal.aborted)setQueue(value);
    }).catch(error=>{if(!controller.signal.aborted&&!accessError(error))setQueueError(true);});
    return()=>{alive.current=false;controller.abort();active.current?.abort();};
  },[clinicId,locationId,queueAllowed,accessError,embedded]);

  const loadAppointments=useCallback(async (more=false)=>{
    if(!day||!ready||!registryAllowed||lost)return;
    active.current?.abort();const controller=new AbortController();active.current=controller;
    setLoading(true);setAppointmentError(false);
    try{
      const value=await loadJournalAppointments({clinicId,locationId,day,timezone,signal:controller.signal},more?appointments??undefined:undefined);
      if(!controller.signal.aborted&&alive.current)setAppointments(value);
    }catch(error){if(!controller.signal.aborted&&alive.current&&!accessError(error))setAppointmentError(true);}
    finally{if(active.current===controller){active.current=null;setLoading(false);}}
  },[day,ready,registryAllowed,lost,clinicId,locationId,timezone,appointments,accessError]);
  useEffect(()=>{setAppointments(null);void loadAppointments();return()=>active.current?.abort();
    // Snapshot updates must not restart the scan. Day/context/authoritative readback do.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[day,ready,timezone,revision]);

  const selectDay=useCallback((value:string)=>{
    if(!isJournalDay(value)||busy||value===day)return;active.current?.abort();setAppointments(null);setDay(value);
    if(!embedded)window.history.replaceState(window.history.state,'',journalReturnHref(clinicId,locationId,value));
  },[busy,clinicId,locationId,day,embedded]);
  if(lost)return <p role="alert">Доступ к журналу утрачен. Защищённые данные скрыты.</p>;
  if(metadataError)return <section role="alert"><h1>Журнал временно недоступен</h1><p>Не удалось получить серверное время филиала.</p><button type="button" onClick={()=>window.location.reload()}>Повторить</button></section>;
  if(!metadata||!day)return <p role="status" aria-busy="true">Загружаем рабочий день филиала…</p>;
  const today=journalDayAt(metadata.serverNow,timezone);
  const current=appointments?.day===day?appointments:null;
  const complete=current&&journalAppointmentsComplete(current);
  const matching=current?.items.filter(item=>[item.pet.name,item.service?.displayName??''].join(' ').toLocaleLowerCase('ru-RU').includes(search.trim().toLocaleLowerCase('ru-RU')))??[];
  const Root=embedded?'section':'main';
  const dateLabel=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
  return <Root className="vh-journal vh-ds-workspace" data-layout="wide" aria-labelledby="journal-title">
    {!embedded && <header className="vh-journal-header"><div><h1 id="journal-title" tabIndex={-1}>Журнал записи</h1>
      <p>{timezoneLabel(timezone)}{!metadata.context?' · Часовой пояс филиала недоступен, показано UTC':''}</p></div></header>}
    <div className="crm-hero">
      <div><small>{canDecide?'Регистратура':'Рабочий стол'}</small>
        <h2 id={embedded?'journal-title':undefined} tabIndex={embedded?-1:undefined}>Сегодня главное — движение записей</h2>
        <p>{queueAllowed && canDecide?'Обрабатывайте заявки по порядку поступления. ':''}Проверяйте время и статус визитов на выбранную дату.</p>
      </div>
      {effective.hasCapability('schedule.read')&&<Link href={`${base}/schedule`}>Календарь клиники</Link>}
    </div>
    {canDecide?<ClinicalOversight clinicId={clinicId} locationId={locationId}/>:null}
    <div className="vh-journal-day" aria-label="Рабочий день">
      <button type="button" disabled={busy||day==='0001-01-01'} aria-label="Предыдущий день" onClick={()=>selectDay(shiftJournalDay(day,-1))}>←</button>
      <label><span className="sr-only">Рабочий день</span><input type="date" value={day} min="0001-01-01" max="9999-12-31" disabled={busy} onChange={event=>selectDay(event.target.value)}/></label>
      <button type="button" disabled={busy||day==='9999-12-31'} aria-label="Следующий день" onClick={()=>selectDay(shiftJournalDay(day,1))}>→</button>
      <button type="button" disabled={busy} onClick={()=>selectDay(today)}>Сегодня</button>
      {registryAllowed && <>
        <input type="search" aria-label="Поиск в загруженных записях" value={search} maxLength={100} onChange={event=>setSearch(event.target.value)} placeholder="Питомец или услуга"/>
        <Link href={`${base}/appointments?view=registry`}>Все записи</Link>
      </>}
    </div>
    {registryAllowed && <div className="crm-counts">
      {Object.entries({SCHEDULED:'В расписании',COMPLETED:'Завершены',NO_SHOW:'Неявки',CANCELLED:'Отменены'}).map(([code,label])=>
        <div key={code}><span>{label}</span><strong>{current&&!appointmentError&&!loading?current.items.filter(item=>item.statusCode===code).length:'—'}</strong>
          <small>{complete&&!appointmentError&&!loading?dateLabel:'По загруженным записям'}</small></div>)}
    </div>}
    <div className="crm-feeds">
    {registryAllowed&&<section className="vh-journal-appointments" aria-labelledby="journal-appointments-title">
      <header><div><h2 id="journal-appointments-title">Записи на {dateLabel}</h2><p>Время филиала · {timezoneLabel(timezone)}</p></div><button type="button" disabled={loading||busy} onClick={()=>void loadAppointments()}>Обновить записи</button></header>
<p role="status">Найдено: {matching.length} из {current?.items.length??0} загруженных записей. Поиск ограничен выбранным днём и загруженными страницами.</p>
      {loading&&<p role="status" aria-busy="true">Загружаем записи…</p>}
      {appointmentError&&<p role="alert">Не удалось получить полный актуальный список. {current?'Показаны ранее загруженные данные. ':''}<button type="button" disabled={loading} onClick={()=>void loadAppointments()}>Повторить</button></p>}
      {current&&!complete&&<p role="status">Список за день загружен частично. <button type="button" disabled={loading} onClick={()=>void loadAppointments(true)}>Загрузить ещё</button></p>}
      {current?.items.length===0&&complete&&!appointmentError&&!loading&&<p className="vh-journal-empty">На выбранный день записей нет.</p>}
      {current&&<ul className="vh-journal-list">{matching.map(item=><AppointmentCard key={item.appointmentId} item={item} clinicId={clinicId} locationId={locationId} journalDay={day} timezone={timezone} patientsEnabled={patientsEnabled} />)}</ul>}
    </section>}
    {queueAllowed?<>{queue?<ClinicQueueClientV2 clinicId={clinicId} locationId={locationId} initialQueue={queue} embedded day={day} timezone={timezone} canDecide={canDecide} canInspectHold={effective.hasCapability('booking.hold.read')} canReplayHold={effective.hasCapability('booking.replay.read')} canProposeAlternative={alternativeEnabled} canViewAudit={auditEnabled} onAccessLost={loseAccess} onReadback={readback} onBusyChange={setBusy} onSelectDay={selectDay}/>:queueError?<p role="alert">Заявки временно недоступны. <button type="button" onClick={()=>window.location.reload()}>Повторить</button></p>:<p role="status">Загружаем заявки…</p>}</>:null}
    </div>
  </Root>;
}
