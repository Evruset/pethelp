'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { HoldAuditTrail, ManualConfirmationQueue, ManualConfirmationQueueItem } from '@/lib/api/clinic-queue';
import { BookingHold, BookingHoldParseError, BookingHoldState, parseBookingHold } from '@/lib/api/booking-hold';
import {serviceDisplay,timezoneLabel} from '@/lib/product-display';
import {useClinicDisplayContext} from '@/components/layout/ClinicDisplayContext';
import {journalDayAt} from '@/lib/journal-day';
import {QueueDialog} from './QueueDialog';
import { AlternativeSlotDrawer } from './AlternativeSlotDrawer';

type Props = { clinicId: string; locationId: string; initialQueue: ManualConfirmationQueue; canInspectHold: boolean; canReplayHold: boolean; canProposeAlternative?:boolean; canViewAudit?:boolean; embedded?:boolean; priority?:boolean; pilot?:boolean; day?:string; timezone?:string; canDecide?:boolean; onAccessLost?:()=>void; onReadback?:()=>void; onBusyChange?:(busy:boolean)=>void; onSelectDay?:(day:string)=>void };
type RowState = 'idle' | 'confirming' | 'declining' | 'requestingNotes' | 'fenced';

const SLA_CRITICAL_MS = 180000;
const POLL_MS = 15000;
const SPECIES_LABELS: Record<string, string> = { cat: 'Кошка', dog: 'Собака' };

function timestampMs(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute, second] = match.map(Number);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth || hour > 23 || minute > 59 || second > 59) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

const dt = (value: string,timeZone='UTC') => new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',timeZone }).format(new Date(value));
const tm = (value: string,timeZone='UTC') => new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit',timeZone }).format(new Date(value));
const species = (value: string) => SPECIES_LABELS[value.toLowerCase()] ?? value;
const auditAction = (value: string): string => ({
  'booking.hold.created': 'Заявка создана',
  'booking.confirmed': 'Подтверждена',
  'booking.declined': 'Отклонена',
  'booking.hold.released': 'Освобождена',
  'booking.hold.expired': 'Истекла',
  'booking.notes.requested': 'Запрошены уточнения',
}[value] ?? 'Статус обновлён');

function clock(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(sec / 60).toString().padStart(2, '0')}:${(sec % 60).toString().padStart(2, '0')}`;
}

function correlationId(): string {
  const key = 'vethelp.clinic.correlation-id';
  const current = window.sessionStorage.getItem(key);
  if (current) return current;
  const next = crypto.randomUUID();
  window.sessionStorage.setItem(key, next);
  return next;
}

function errorCode(payload: unknown): string {
  return typeof payload === 'object' && payload !== null && 'code' in payload && typeof payload.code === 'string'
    ? payload.code
    : 'BACKEND_UNAVAILABLE';
}

export function isQueuePayload(payload: unknown, clinicId: string, locationId: string): payload is ManualConfirmationQueue {
  if (!payload || typeof payload !== 'object') return false;
  const candidate = payload as Partial<ManualConfirmationQueue>;
  if (candidate.clinicId !== clinicId || candidate.locationId !== locationId || timestampMs(candidate.serverNow) === null || !Array.isArray(candidate.items)) return false;
  const ids = new Set<string>();
  return candidate.items.every((item) => {
    if (!item || typeof item !== 'object' || typeof item.holdId !== 'string' || !Number.isInteger(item.version) || item.version < 1 || ids.has(item.holdId)) return false;
    ids.add(item.holdId);
    return timestampMs(item.confirmationSlaExpiresAt) !== null
      && timestampMs(item.holdExpiresAt) !== null
      && timestampMs(item.manualConfirmPendingAt) !== null
      && timestampMs(item.slot?.startsAt) !== null
      && timestampMs(item.slot?.endsAt) !== null
      && (item.latestAudit == null || timestampMs(item.latestAudit.occurredAt) !== null)
      && typeof item.pet?.name === 'string';
  });
}

export function ClinicQueueClientV2({ clinicId, locationId, initialQueue, canInspectHold, canReplayHold, canProposeAlternative=true, canViewAudit=true, embedded=false, priority=false, pilot=false, day, timezone, canDecide=true, onAccessLost, onReadback, onBusyChange, onSelectDay }: Props) {
  const display=useClinicDisplayContext(),zone=timezone??display?.timezone??'UTC';
  const Root=embedded?'section':'main';
  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  const [queue, setQueue] = useState(initialQueue);
  const [accessLost,setAccessLost]=useState(false);
  const rejectAccess=useCallback(()=>{setAccessLost(true);setQueue(value=>({...value,items:[]}));onAccessLost?.();},[onAccessLost]);
  const [offsetMs, setOffsetMs] = useState(() => Date.parse(initialQueue.serverNow) - Date.now());
  const [now, setNow] = useState(Date.now());
  const [notice, setNotice] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState(Date.now());
  const [rowState, setRowState] = useState<Record<string, RowState>>({});
  const [alternativeItem, setAlternativeItem] = useState<ManualConfirmationQueueItem | null>(null);
  const [notesItem, setNotesItem] = useState<ManualConfirmationQueueItem | null>(null);
  const [declineItem, setDeclineItem] = useState<ManualConfirmationQueueItem | null>(null);
  const [auditItem, setAuditItem] = useState<ManualConfirmationQueueItem | null>(null);
  const [auditTrail, setAuditTrail] = useState<HoldAuditTrail | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [holdItem, setHoldItem] = useState<ManualConfirmationQueueItem | null>(null);
  const commandKeys = useRef(new Map<string, string>());
  const refreshRequest = useRef<AbortController | null>(null);
  const refreshDone = useRef<Promise<void> | null>(null);
  const refreshWaiters = useRef<Array<() => void>>([]);
  const scopeRef = useRef(`${clinicId}:${locationId}`);

  const commandKey = (holdId: string, action: 'confirm' | 'decline' | 'requestNotes'): string => `${holdId}:${action}`;

  const refresh = useCallback(async function refreshQueue(quiet = false, authoritative = false): Promise<void> {
    if (quiet && !authoritative && document.visibilityState === 'hidden') return;
    if (refreshDone.current) {
      if (!authoritative) return;
      return new Promise<void>((resolve) => refreshWaiters.current.push(resolve));
    }
    const scope = `${clinicId}:${locationId}`;
    const controller = new AbortController();
    refreshRequest.current = controller;
    const work = (async () => { try {
      const response = await fetch(`/api/clinic/${clinicId}/locations/${locationId}/booking-queue`, { cache: 'no-store', signal: controller.signal });
      if (controller.signal.aborted || scopeRef.current !== scope) return;
      if (!mounted.current) return;
      if (response.status === 401 || response.status === 403) {
        rejectAccess();
        return;
      }
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok || !isQueuePayload(payload, clinicId, locationId)) throw new Error('queue');
      setQueue(payload);
      if(authoritative)onReadback?.();
      setOffsetMs(timestampMs(payload.serverNow)! - Date.now());
      setOnline(true);
      setLastSyncedAt(Date.now());
      if (!quiet) setNotice(null);
    } catch {
      if (controller.signal.aborted || scopeRef.current !== scope) return;
      setOnline(false);
      if (!quiet) setNotice('Нет связи с VetHelp. Показаны последние полученные данные.');
    } finally {
      if (refreshRequest.current === controller) refreshRequest.current = null;
    } })();
    refreshDone.current = work;
    try {
      await work;
    } finally {
      if (refreshDone.current === work) refreshDone.current = null;
      if (refreshWaiters.current.length > 0 && scopeRef.current === scope) {
        const waiters = refreshWaiters.current.splice(0);
        await refreshQueue(true, true);
        waiters.forEach((resolve) => resolve());
      }
    }
  }, [clinicId, locationId, rejectAccess, onReadback]);

  useEffect(() => {
    scopeRef.current = `${clinicId}:${locationId}`;
    refreshRequest.current?.abort();
    refreshRequest.current = null;
    refreshDone.current = null;
    refreshWaiters.current.splice(0).forEach((resolve) => resolve());
    setQueue(initialQueue);
    setOffsetMs((timestampMs(initialQueue.serverNow) ?? Date.now()) - Date.now());
    setOnline(true);
    setLastSyncedAt(Date.now());
    setRowState({});
    commandKeys.current.clear();
    return () => {
      refreshRequest.current?.abort();
      refreshRequest.current = null;
      refreshDone.current = null;
      refreshWaiters.current.splice(0).forEach((resolve) => resolve());
    };
  }, [clinicId, locationId, initialQueue]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const poller = window.setInterval(() => void refresh(true), POLL_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        setNow(Date.now());
        void refresh(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(poller);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refresh]);

  const confirm = useCallback(async (item: ManualConfirmationQueueItem) => {
    const holdId = item.holdId;
    if ((rowState[holdId] ?? 'idle') !== 'idle') return;
    const mapKey = commandKey(holdId, 'confirm');
    const key = commandKeys.current.get(mapKey) ?? crypto.randomUUID();
    commandKeys.current.set(mapKey, key);
    setRowState((state) => ({ ...state, [holdId]: 'confirming' }));
    setNotice(null);
    try {
      const response = await fetch(`/api/clinic/booking-holds/${holdId}/confirm`, {
        method: 'POST',
        headers: { 'Idempotency-Key': key, 'If-Match': String(item.version), 'X-Correlation-ID': correlationId() },
      });
      if(!mounted.current)return;
      if(response.status===401||response.status===403){rejectAccess();return;}
      const payload = await response.json().catch(() => null);
      if(!mounted.current)return;
      const code = errorCode(payload);
      if (response.ok) {
        commandKeys.current.delete(mapKey);
        setRowState((state) => ({ ...state, [holdId]: 'idle' }));
        setNotice('Запись подтверждена. Очередь обновлена.');
        await refresh(true, true);
        return;
      }
      if (response.status === 409 && code === 'SLOT_LOCKED_RETRY') {
        commandKeys.current.delete(mapKey);
        setRowState((state) => ({ ...state, [holdId]: 'idle' }));
        setNotice('Обновляем состояние заявки.');
        await refresh(true, true);
        return;
      }
      if (response.status === 409 && code === 'QUEUE_FIFO_VIOLATION') {
        commandKeys.current.delete(mapKey);
        setRowState((state) => ({ ...state, [holdId]: 'idle' }));
        setNotice('Сначала обработайте более раннюю заявку. Очередь обновлена.');
        await refresh(true, true);
        return;
      }
      if ([409, 422, 423].includes(response.status)) {
        commandKeys.current.delete(mapKey);
        setRowState((state) => ({ ...state, [holdId]: 'fenced' }));
        setNotice('Заявка изменилась или срок действия истёк. Очередь обновлена.');
        await refresh(true, true);
        return;
      }
      if (response.status < 500) commandKeys.current.delete(mapKey);
      setRowState((state) => ({ ...state, [holdId]: 'idle' }));
      setNotice('Не удалось подтвердить запись.');
    } catch {
      setRowState((state) => ({ ...state, [holdId]: 'idle' }));
      setNotice('Нет связи с VetHelp. Подтверждение не отправлено.');
    }
  }, [refresh, rowState, rejectAccess]);

  const decline = useCallback(async (item: ManualConfirmationQueueItem, declineReason: string) => {
    const holdId = item.holdId;
    if ((rowState[holdId] ?? 'idle') !== 'idle') return;

    const mapKey = commandKey(holdId, 'decline');
    const key = commandKeys.current.get(mapKey) ?? crypto.randomUUID();
    commandKeys.current.set(mapKey, key);
    setRowState((state) => ({ ...state, [holdId]: 'declining' }));
    setNotice(null);
    try {
      const response = await fetch(`/api/clinic/booking-holds/${holdId}/decline`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': key,
          'If-Match': String(item.version),
          'X-Correlation-ID': correlationId(),
        },
        body: JSON.stringify({ declineReason }),
      });
      if(!mounted.current)return;
      if(response.status===401||response.status===403){rejectAccess();return;}
      const payload = await response.json().catch(() => null);
      if(!mounted.current)return;
      const code = errorCode(payload);
      if (response.ok) {
        commandKeys.current.delete(mapKey);
        setRowState((state) => ({ ...state, [holdId]: 'idle' }));
        setDeclineItem(null);
        setNotice('Заявка отклонена, слот освобождён. Очередь обновлена.');
        await refresh(true, true);
        return;
      }
      if (response.status === 409 && code === 'QUEUE_FIFO_VIOLATION') {
        commandKeys.current.delete(mapKey);
        setRowState((state) => ({ ...state, [holdId]: 'idle' }));
        setNotice('Сначала обработайте более раннюю заявку. Очередь обновлена.');
        await refresh(true, true);
        return;
      }
      if ([409, 422, 423].includes(response.status)) {
        setRowState((state) => ({ ...state, [holdId]: 'fenced' }));
        setNotice('Заявка изменилась или срок действия истёк. Очередь обновлена.');
        await refresh(true, true);
        return;
      }
      setRowState((state) => ({ ...state, [holdId]: 'idle' }));
      setNotice('Не удалось отклонить заявку.');
    } catch {
      setRowState((state) => ({ ...state, [holdId]: 'idle' }));
      setNotice('Нет связи с VetHelp. Отклонение не отправлено.');
    }
  }, [refresh, rowState, rejectAccess]);

  const openAudit = useCallback(async (item: ManualConfirmationQueueItem) => {
    setAuditItem(item);
    setAuditTrail(null);
    setAuditError(null);
    setAuditLoading(true);
    try {
      const response = await fetch(`/api/clinic/${clinicId}/locations/${locationId}/booking-holds/${item.holdId}/audit-trail`, { cache: 'no-store' });
      if (!mounted.current) return;
      if (response.status === 401 || response.status === 403) {
        rejectAccess();
        return;
      }
      const payload = await response.json().catch(() => null) as HoldAuditTrail | null;
      if (!response.ok || !payload) {
        setAuditError('Не удалось загрузить историю заявки.');
        return;
      }
      setAuditTrail(payload);
    } catch {
      setAuditError('Нет связи с VetHelp. История недоступна.');
    } finally {
      setAuditLoading(false);
    }
  }, [clinicId, locationId, rejectAccess]);

  const requestNotes = useCallback(async (item: ManualConfirmationQueueItem, noteRequest: string) => {
    const holdId = item.holdId;
    if ((rowState[holdId] ?? 'idle') !== 'idle') return;
    const mapKey = commandKey(holdId, 'requestNotes');
    const key = commandKeys.current.get(mapKey) ?? crypto.randomUUID();
    commandKeys.current.set(mapKey, key);
    setRowState((state) => ({ ...state, [holdId]: 'requestingNotes' }));
    setNotice(null);
    try {
      const response = await fetch(`/api/clinic/booking-holds/${holdId}/request-notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': key,
          'If-Match': String(item.version),
          'X-Correlation-ID': correlationId(),
        },
        body: JSON.stringify({ noteRequest }),
      });
      if(!mounted.current)return;
      if(response.status===401||response.status===403){rejectAccess();return;}
      const payload = await response.json().catch(() => null);
      if(!mounted.current)return;
      const code = errorCode(payload);
      if (response.ok) {
        commandKeys.current.delete(mapKey);
        setRowState((state) => ({ ...state, [holdId]: 'idle' }));
        setNotesItem(null);
        setNotice('Запрос уточнений отправлен владельцу. Очередь обновлена.');
        await refresh(true, true);
        return;
      }
      if (response.status === 409 && code === 'QUEUE_FIFO_VIOLATION') {
        commandKeys.current.delete(mapKey);
        setRowState((state) => ({ ...state, [holdId]: 'idle' }));
        setNotice('Сначала обработайте более раннюю заявку. Очередь обновлена.');
        await refresh(true, true);
        return;
      }
      if ([409, 422, 423].includes(response.status)) {
        setRowState((state) => ({ ...state, [holdId]: 'fenced' }));
        setNotice('Заявка изменилась или срок действия истёк. Очередь обновлена.');
        await refresh(true, true);
        return;
      }
      setRowState((state) => ({ ...state, [holdId]: 'idle' }));
      setNotice('Не удалось запросить уточнения.');
    } catch {
      setRowState((state) => ({ ...state, [holdId]: 'idle' }));
      setNotice('Нет связи с VetHelp. Запрос уточнений не отправлен.');
    }
  }, [refresh, rowState, rejectAccess]);

  const busy=Boolean(alternativeItem||notesItem||declineItem||auditItem||holdItem||Object.values(rowState).some(value=>value!=='idle'&&value!=='fenced'));
  useEffect(()=>{onBusyChange?.(busy);},[busy,onBusyChange]);
  const serverNowMs = now + offsetMs;
  // The server only counts earlier unexpired requests for FIFO. Keep the branch order
  // before selecting the visible day. Pilot deadlines use the confirmation SLA alone.
  const pending = queue.items.map((item, index) => ({item, index})).filter(({item}) =>
    !priority || (Date.parse(item.confirmationSlaExpiresAt) > serverNowMs &&
      (pilot || Date.parse(item.holdExpiresAt) > serverNowMs)));
  const first = pending[0];
  const headDay = first ? journalDayAt(first.item.slot.startsAt, zone) : null;
  const firstActionableIndex = first && Date.parse(first.item.confirmationSlaExpiresAt) > serverNowMs ? first.index : -1;
  const visible = pending.filter(({item}) => !day || journalDayAt(item.slot.startsAt, zone) === day);

  if(accessLost)return <p role="alert">Доступ к заявкам утрачен. Защищённые данные скрыты.</p>;
  return (
    <Root data-pending={priority ? visible.length > 0 : undefined} className={embedded?"vh-journal-requests":"min-h-screen px-4 py-6 sm:px-8 lg:px-12"}>
      <section className="mx-auto max-w-7xl">
        {priority ? (visible.length > 0 || !online) && <div className="desk-requests-header">
          <span className="desk-badge">{visible.length} на согласовании</span>
          {!online && <span role="alert">Нет соединения. Данные на {tm(new Date(lastSyncedAt).toISOString(), zone)}</span>}
          <button type="button" onClick={() => void refresh(false)}>Обновить</button>
        </div> : <>
        <header className="vh-parity-queue-header flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>

            {embedded?<h2 id="journal-requests-title" className="text-xl font-semibold">Заявки на выбранный день</h2>:<h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Заявки</h1>}
            <p className="mt-2 text-sm text-slate-600">Обрабатывайте заявки по порядку поступления. Срок ответа синхронизирован с клиникой.</p><p className="mt-1 text-sm text-slate-600">{timezone?`Время: ${timezoneLabel(zone)}`:display?`Время филиала: ${timezoneLabel(zone)}`:"Часовой пояс филиала недоступен · время показано в UTC"}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${online ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`} aria-live="polite">
              {online ? 'Синхронизировано' : `Нет соединения · данные на ${tm(new Date(lastSyncedAt).toISOString())}`}
            </span>
            <button type="button" onClick={() => void refresh(false)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Обновить</button>
          </div>
        </header>

        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          {embedded?`Показано на этот день: ${visible.length}. Загружено по филиалу: ${queue.items.length}.`:`Заявок ожидают решения: ${queue.items.length}.`} После подтверждения приём появится в записях и расписании.
        </div>
        </>}
        {embedded&&queue.items.length===50?<p role="status">Загружены первые 50 заявок филиала. Список за день может быть неполным.</p>:null}
        {embedded&&headDay&&headDay!==day&&(!priority||visible.length>0)?<p className="vh-journal-note">Сначала обработайте первую заявку филиала за {headDay}. <button type="button" disabled={busy} onClick={()=>onSelectDay?.(headDay)}>Открыть этот день</button></p>:null}
        {notice ? <div className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700" role="status">{notice}</div> : null}

        {(!priority || visible.length > 0) && <div className="vh-queue-panel mt-4">
          {visible.length === 0 ? (embedded?<p className="p-5">{queue.items.length===50?"Среди загруженных заявок нет заявок на этот день. Полнота списка не подтверждена.":"Нет ожидающих заявок на выбранный день."}</p>:<Empty />) : (
            <table className="block text-left" role="table" aria-label="Заявки в очереди">
              <thead className="sr-only">
                <tr>
                  <th scope="col">Визит · {timezoneLabel(zone)}</th>
                  <th scope="col">Заявка</th>
                  <th scope="col">Срок ответа</th>
                  <th scope="col">Действия</th>
                </tr>
              </thead>
              <tbody className="grid gap-3" role="rowgroup">
                {visible.map(({item, index}) => <QueueRow compact={priority} notice={notice} timezone={zone} key={item.holdId} item={item} position={index + 1} serverNowMs={serverNowMs} state={rowState[item.holdId] ?? 'idle'} canAct={canDecide && online && firstActionableIndex === index} onConfirm={canDecide?confirm:undefined} onDecline={canDecide?setDeclineItem:undefined} onAlternative={item.subjectKind!=='GUEST'&&canDecide&&canProposeAlternative?setAlternativeItem:undefined} onNotes={canDecide?setNotesItem:undefined} onAudit={canViewAudit?openAudit:undefined} onHold={canInspectHold ? setHoldItem : undefined} />)}
              </tbody>
            </table>
          )}
        </div>}
      </section>
      <AlternativeSlotDrawer timezone={zone} serverNow={new Date(serverNowMs).toISOString()} onAccessLost={onAccessLost} locationId={locationId} item={alternativeItem} onClose={() => setAlternativeItem(null)} onProposed={async (succeeded=true) => { setNotice(succeeded?'Альтернативное время отправлено владельцу.':'Заявка изменилась. Очередь обновлена.'); await refresh(true, true); }} />
      <RequestNotesDrawer item={notesItem} submitting={notesItem ? rowState[notesItem.holdId] === 'requestingNotes' : false} onClose={() => setNotesItem(null)} onSubmit={requestNotes} />
      <DeclineDialog item={declineItem} submitting={declineItem ? rowState[declineItem.holdId] === 'declining' : false} onClose={() => setDeclineItem(null)} onConfirm={decline} />
      <AuditTrailDrawer item={auditItem} trail={auditTrail} loading={auditLoading} error={auditError} onClose={() => { setAuditItem(null); setAuditTrail(null); setAuditError(null); }} />
      {canInspectHold ? <BookingHoldDrawer item={holdItem} canReplay={canReplayHold} onClose={() => setHoldItem(null)} /> : null}
    </Root>
  );
}

function Empty() {
  return <div className="px-6 py-10 text-center"><p className="text-lg font-semibold text-slate-900">Нет заявок, ожидающих подтверждения</p><p className="mt-2 text-sm text-slate-600">Новые заявки появятся здесь в порядке поступления.</p></div>;
}

function QueueRow({ compact,notice,timezone='UTC',item, position, serverNowMs, state, canAct, onConfirm, onDecline, onAlternative, onNotes, onAudit, onHold }: { compact:boolean;notice:string|null;timezone?:string;item: ManualConfirmationQueueItem; position: number; serverNowMs: number; state: RowState; canAct: boolean; onConfirm?: (item: ManualConfirmationQueueItem) => void; onDecline?: (item: ManualConfirmationQueueItem) => void; onAlternative?: (item: ManualConfirmationQueueItem) => void; onNotes?: (item: ManualConfirmationQueueItem) => void; onAudit?: (item: ManualConfirmationQueueItem) => void; onHold?: (item: ManualConfirmationQueueItem) => void }) {
  const [opened,setOpened]=useState(false);const dialog=useRef<HTMLDialogElement>(null);const decisionTrigger=useRef<HTMLButtonElement>(null);
  const closeRequest=()=>{dialog.current?.close();setOpened(false);decisionTrigger.current?.focus();};
  useEffect(()=>{if(opened&&dialog.current&&!dialog.current.open){dialog.current.showModal();dialog.current.querySelector('h2')?.focus();}},[opened]);
  const expiresAtMs = timestampMs(item.confirmationSlaExpiresAt);
  const remainingMs = expiresAtMs === null ? null : expiresAtMs - serverNowMs;
  const breached = remainingMs !== null && remainingMs <= 0;
  const critical = remainingMs !== null && remainingMs > 0 && remainingMs <= SLA_CRITICAL_MS;
  const normal = remainingMs !== null && remainingMs > SLA_CRITICAL_MS;
  const notApplicable = item.confirmationSlaExpiresAt == null;
  const blocked = !normal && !critical || state === 'fenced' || !canAct;
  const slaLabel = breached
    ? 'Срок ответа истёк'
    : critical
      ? `Ответьте в ближайшее время · ${clock(remainingMs!)}`
      : compact && remainingMs !== null && remainingMs >= 3_600_000
        ? `Ответить до ${dt(item.confirmationSlaExpiresAt, timezone)}`
      : normal
        ? `Осталось на ответ · ${clock(remainingMs!)}`
        : notApplicable
          ? 'Срок ответа не задан'
          : 'Не удалось получить срок ответа';
  const actionLabel = state === 'confirming'
    ? 'Подтверждаем...'
    : state === 'declining'
      ? 'Отклоняем...'
      : state === 'requestingNotes'
        ? 'Запрашиваем...'
    : breached || state === 'fenced'
      ? 'Недоступно'
      : !canAct
        ? 'Ожидает очередь'
        : 'Подтвердить';
  const disabled = blocked || state !== 'idle';
  return (
    <tr role="row" data-critical={compact && critical || undefined} className={`vh-queue-card ${breached ? 'bg-red-50 text-red-950' : critical ? 'bg-red-50/70 text-slate-950' : 'bg-white text-slate-900'}`}>
      <td role="cell">
        <time dateTime={item.slot.startsAt} className="block text-sm font-semibold text-slate-800">{compact ? `${tm(item.slot.startsAt, timezone)}–${tm(item.slot.endsAt, timezone)}` : dt(item.slot.startsAt, timezone)}</time>
        {!compact && <p className="mt-1 text-xs text-slate-600">{tm(item.slot.startsAt, timezone)}–{tm(item.slot.endsAt, timezone)}</p>}
      </td>
      <td role="cell">
        <p className="text-sm font-semibold">{item.pet.name} <span className="text-xs font-normal text-slate-600">· {species(item.pet.species)}</span></p>
        <p className="text-sm text-slate-700">{serviceDisplay(item.service?.displayName ?? 'Услуга не указана').name}</p>
        {!compact && <p className="mt-1 text-xs text-slate-600">№ {position} · Поступила <time dateTime={item.manualConfirmPendingAt}>{dt(item.manualConfirmPendingAt, timezone)}</time></p>}
        {!compact && item.latestAudit ? <p className="mt-1 text-xs text-slate-600">Последнее: {auditAction(item.latestAudit.action)} · {dt(item.latestAudit.occurredAt, timezone)}</p> : null}
      </td>
      <td role="cell"><span className={`inline-flex rounded-full px-2.5 py-1 text-sm font-semibold ${(critical || breached) ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-700'}`} aria-live={critical || breached ? 'polite' : undefined}>{slaLabel}</span>{(critical || breached) ? <p className="mt-2 text-xs font-medium text-red-800">{breached ? 'Срок ответа истёк. Обновите очередь, чтобы проверить статус.' : 'Внимание: срок подтверждения истекает.'}</p> : !canAct ? <p className="mt-2 text-xs text-slate-600">Сначала обработайте более раннюю заявку.</p> : null}</td>
      <td role="cell" className="vh-queue-card-actions"><button ref={decisionTrigger} type="button" className="vh-parity-decision-button" onClick={()=>setOpened(true)}>Решить заявку →</button>{opened?<dialog ref={dialog} className="vh-parity-request" aria-labelledby={`request-title-${item.holdId}`} onCancel={event=>{event.preventDefault();if(state==='idle'||state==='fenced')closeRequest();}}><header><h2 id={`request-title-${item.holdId}`} tabIndex={-1}>Заявка · {item.pet.name}</h2><button type="button" disabled={state!=='idle'&&state!=='fenced'} onClick={closeRequest} className="shrink-0" aria-label="К списку заявок">К списку</button></header><p className="vh-parity-request-sub">Выбранное время ещё не подтверждено. Заявки обрабатываются по порядку поступления.</p><p>Срок ответа: {slaLabel}</p>{notice?<p role="status">{notice}</p>:null}<div className="vh-parity-request-grid"><section><p className="vh-parity-request-status">Ожидает решения клиники</p><h3>{dt(item.slot.startsAt,timezone)} · {timezoneLabel(timezone)}</h3><p>{serviceDisplay(item.service?.displayName??'Услуга не указана').name}</p><dl><dt>Питомец</dt><dd>{item.pet.name} · {species(item.pet.species)}</dd>{item.subjectKind==='GUEST'?<><dt>Гостевая заявка</dt><dd>{item.guestContact?.displayName??'Имя не указано'}{item.guestContact?.phone?` · ${item.guestContact.phone}`:''}<span className="block text-xs text-slate-600">Телефон не подтверждён</span></dd></>:null}<dt>Поступила</dt><dd>{dt(item.manualConfirmPendingAt,timezone)}</dd></dl><div className="vh-queue-actions">{onConfirm?<button type="button" disabled={blocked || state !== 'idle'} onClick={() => onConfirm(item)} className="w-full rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600">{actionLabel}</button>:null}{onAlternative?<button type="button" disabled={blocked || state !== 'idle'} onClick={() => {setOpened(false);onAlternative(item);}} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400">Другое время</button>:null}{onNotes?<button type="button" disabled={blocked || state !== 'idle'} onClick={() => {setOpened(false);onNotes(item);}} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400">Уточнения</button>:null}{onDecline?<button type="button" disabled={blocked || state !== 'idle'} onClick={() => {setOpened(false);onDecline(item);}} className="w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400">Отклонить</button>:null}{onHold ? <button type="button" onClick={() => {closeRequest();onHold(item);}} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">Состояние удержания</button> : null}{onAudit?<button type="button" onClick={() => {setOpened(false);onAudit(item);}} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">История</button>:null}</div></section><aside><strong>Решение регистратора</strong><p>{slaLabel}</p><p>Подтверждение фиксирует запись на сервере. Предложение другого времени требует решения владельца.</p>{!canAct?<p>Сначала обработайте более раннюю заявку или обновите очередь.</p>:null}</aside></div></dialog>:null}</td>
    </tr>
  );
}

function RequestNotesDrawer({ item, submitting, onClose, onSubmit }: { item: ManualConfirmationQueueItem | null; submitting: boolean; onClose: () => void; onSubmit: (item: ManualConfirmationQueueItem, noteRequest: string) => void }) {
  const [noteRequest, setNoteRequest] = useState('');

  useEffect(() => {
    setNoteRequest('');
  }, [item?.holdId]);

  if (!item) return null;

  const normalized = noteRequest.trim();
  return (
    <QueueDialog labelledBy="notes-title" busy={submitting} onClose={onClose}>
      <button type="button" aria-label="Close" className="absolute inset-0 bg-slate-950/40" onClick={onClose} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        <header className="border-b border-slate-200 px-6 py-5">

          <h2 id="notes-title" className="mt-1 text-2xl font-semibold text-slate-950">Запросить уточнения</h2>
          <p className="mt-2 text-sm text-slate-600">{item.pet.name} · {serviceDisplay(item.service?.displayName ?? 'Услуга не указана').name}</p>
        </header>
        <section className="flex-1 px-6 py-4">
          <label htmlFor="note-request" className="text-sm font-semibold text-slate-900">Что нужно уточнить у владельца</label>
          <textarea
            id="note-request"
            value={noteRequest}
            onChange={(event) => setNoteRequest(event.target.value.slice(0, 1000))}
            rows={8}
            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
            placeholder="Например: уточните, были ли анализы за последние 14 дней, и приложите фото назначения."
          />
          <p className="mt-2 text-xs text-slate-500">Запрос фиксируется в audit trail и отправляется через backend outbox.</p>
        </section>
        <footer className="flex gap-3 border-t border-slate-200 px-6 py-4">
          <button type="button" onClick={onClose} disabled={submitting} className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400">Отмена</button>
          <button type="button" disabled={normalized.length < 3 || submitting} onClick={() => onSubmit(item, normalized)} className="flex-1 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600">
            {submitting ? 'Отправляем...' : 'Запросить'}
          </button>
        </footer>
      </aside>
    </QueueDialog>
  );
}

function DeclineDialog({ item, submitting, onClose, onConfirm }: { item: ManualConfirmationQueueItem | null; submitting: boolean; onClose: () => void; onConfirm: (item: ManualConfirmationQueueItem, declineReason: string) => void }) {
  const [declineReason, setDeclineReason] = useState('');

  useEffect(() => {
    setDeclineReason('');
  }, [item?.holdId]);

  if (!item) return null;
  const normalized = declineReason.trim();

  return (
    <QueueDialog labelledBy="decline-title" busy={submitting} onClose={onClose}>
      <button type="button" aria-label="Закрыть" className="absolute inset-0 bg-slate-950/40" onClick={onClose} disabled={submitting} />
      <section className="absolute left-1/2 top-1/2 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white shadow-2xl">
        <header className="border-b border-slate-200 px-6 py-5">
          <p className="text-sm font-semibold text-red-700">VetHelp · booking queue</p>
          <h2 id="decline-title" className="mt-1 text-2xl font-semibold text-slate-950">Отклонить заявку</h2>
          <p className="mt-2 text-sm text-slate-600">{item.pet.name} · {serviceDisplay(item.service?.displayName ?? 'Услуга не указана').name}</p>
        </header>
        <div className="px-6 py-5 text-sm text-slate-700">
          <p>Слот будет освобождён, а владелец увидит актуальный статус заявки.</p>
          <label htmlFor="decline-reason" className="mt-4 block font-semibold text-slate-900">Причина отклонения</label>
          <textarea
            id="decline-reason"
            value={declineReason}
            onChange={(event) => setDeclineReason(event.target.value.slice(0, 1000))}
            rows={4}
            aria-describedby="decline-reason-hint"
            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
          />
          <p id="decline-reason-hint" className="mt-2 text-xs text-slate-500">Минимум 3 символа. Текст сохранится, если связь прервётся.</p>
        </div>
        <footer className="flex gap-3 border-t border-slate-200 px-6 py-4">
          <button type="button" onClick={onClose} disabled={submitting} className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400">Отмена</button>
          <button type="button" onClick={() => onConfirm(item, normalized)} disabled={submitting || normalized.length < 3} className="flex-1 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600">
            {submitting ? 'Отклоняем...' : 'Отклонить заявку'}
          </button>
        </footer>
      </section>
    </QueueDialog>
  );
}

function AuditTrailDrawer({ item, trail, loading, error, onClose }: { item: ManualConfirmationQueueItem | null; trail: HoldAuditTrail | null; loading: boolean; error: string | null; onClose: () => void }) {
  if (!item) return null;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="audit-title">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-slate-950/40" onClick={onClose} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        <header className="border-b border-slate-200 px-6 py-5">
          <p className="text-sm font-semibold text-blue-700">VetHelp audit trail</p>
          <h2 id="audit-title" className="mt-1 text-2xl font-semibold text-slate-950">История заявки</h2>
          <p className="mt-2 text-sm text-slate-600">{item.pet.name} · {dt(item.slot.startsAt)}</p>
        </header>
        <section className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <div className="space-y-3">{Array.from({ length: 5 }).map((_, index) => <div key={index} className="h-20 animate-pulse rounded-xl bg-slate-100" />)}</div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</div>
          ) : !trail || trail.items.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-600">История пока пуста.</div>
          ) : (
            <ol className="space-y-3">
              {trail.items.map((event) => (
                <li key={event.id} className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-950">{auditAction(event.action)}</p>
                      <p className="mt-1 text-xs text-slate-500">{event.actorType}{event.actorId ? ` · ${event.actorId}` : ''}</p>
                    </div>
                    <time className="shrink-0 text-xs text-slate-500">{dt(event.occurredAt)}</time>
                  </div>
                  {event.correlationId ? <p className="mt-2 text-xs text-slate-500">Correlation: {event.correlationId}</p> : null}
                  {event.causationId ? <p className="mt-1 text-xs text-slate-500">Causation: {event.causationId}</p> : null}
                  {event.traceparent ? <p className="mt-1 break-all text-xs text-slate-500">Traceparent: {event.traceparent}</p> : null}
                  <p className="mt-2 break-all text-xs text-slate-500">Ссылка: {event.eventRef}</p>
                  <p className="mt-1 text-xs text-slate-500">Хранить до: {dt(event.retainedUntil)}</p>
                  <pre className="mt-3 max-h-32 overflow-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{JSON.stringify(event.payload, null, 2)}</pre>
                </li>
              ))}
            </ol>
          )}
        </section>
        <footer className="border-t border-slate-200 px-6 py-4">
          <button type="button" onClick={onClose} className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Закрыть</button>
        </footer>
      </aside>
    </div>
  );
}

const HOLD_LABELS: Record<BookingHoldState, string> = {
  MANUAL_CONFIRM_PENDING: 'Ожидает подтверждения клиникой',
  MIS_RESERVATION_PENDING: 'Ожидает подтверждения внешней системой',
  MIS_HELD: 'Слот удерживается',
  CONFIRMED: 'Запись подтверждена',
  EXPIRED: 'Срок удержания истёк',
  RELEASED: 'Удержание освобождено',
  MIS_BOOKING_FAILED: 'Внешнее бронирование не завершено',
};

function BookingHoldDrawer({ item, canReplay, onClose }: { item: ManualConfirmationQueueItem | null; canReplay: boolean; onClose: () => void }) {
  const [hold, setHold] = useState<BookingHold | null>(null);
  const [phase, setPhase] = useState<'initial-loading' | 'unavailable' | 'recoverable' | 'retrying' | 'ready'>('initial-loading');
  const requestRef = useRef<AbortController | null>(null);
  const [replayOpen, setReplayOpen] = useState(false);

  const load = useCallback(async (retry = false) => {
    if (!item || requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    setHold(null);
    setPhase(retry ? 'retrying' : 'initial-loading');
    try {
      const response = await fetch(`/api/booking-holds/${item.holdId}`, { cache: 'no-store', signal: controller.signal });
      if (!response.ok) {
        setPhase(response.status >= 500 ? 'recoverable' : 'unavailable');
        return;
      }
      const payload: unknown = await response.json().catch(() => null);
      setHold(parseBookingHold(payload));
      setPhase('ready');
    } catch (error) {
      if (controller.signal.aborted) return;
      setPhase(error instanceof BookingHoldParseError ? 'unavailable' : 'recoverable');
    } finally {
      if (requestRef.current === controller) requestRef.current = null;
    }
  }, [item]);

  useEffect(() => {
    if (!item) return;
    void load();
    return () => {
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, [item?.holdId]); // a selected item is the request identity

  useEffect(() => { setReplayOpen(false); }, [item?.holdId]);
  if (!item) return null;
  return (
    <QueueDialog labelledBy="hold-inspector-title" onClose={onClose}>
      <div aria-hidden="true" className="absolute inset-0 bg-slate-950/40" onClick={onClose} />
      <aside aria-labelledby="hold-inspector-title" className="absolute right-0 top-0 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        <header className="border-b border-slate-200 px-6 py-5"><h2 id="hold-inspector-title" className="mt-1 text-2xl font-semibold text-slate-950">Состояние удержания слота</h2><p className="mt-2 text-sm text-slate-600">{item.pet.name} · {dt(item.slot.startsAt)}</p></header>
        <section className="flex-1 overflow-y-auto px-6 py-4" aria-live="polite">
          {phase === 'initial-loading' ? <p role="status" className="text-sm text-slate-600">Загружаем состояние удержания…</p> : null}
          {phase === 'unavailable' ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Состояние удержания сейчас недоступно.</p> : null}
          {(phase === 'recoverable' || phase === 'retrying') ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900" role="alert"><p>Не удалось загрузить состояние удержания.</p>{phase === 'retrying' ? <p role="status" className="mt-2">Повторная попытка выполняется…</p> : null}<button type="button" disabled={phase === 'retrying'} onClick={() => void load(true)} className="mt-3 rounded-lg border border-red-300 bg-white px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60">{phase === 'retrying' ? 'Повторная попытка…' : 'Повторить'}</button></div> : null}
          {phase === 'ready' && hold ? <dl className="space-y-4"><div><dt className="text-sm text-slate-600">Статус</dt><dd className="mt-1 text-base font-semibold text-slate-950">{HOLD_LABELS[hold.state]}</dd></div><div><dt className="text-sm text-slate-600">Слот</dt><dd className="mt-1 break-all text-sm text-slate-900">{hold.slotId}</dd></div><div><dt className="text-sm text-slate-600">Начало визита</dt><dd className="mt-1 text-sm text-slate-900"><time dateTime={hold.startsAt}>{dt(hold.startsAt)}</time></dd></div><div><dt className="text-sm text-slate-600">Окончание визита</dt><dd className="mt-1 text-sm text-slate-900"><time dateTime={hold.endsAt}>{dt(hold.endsAt)}</time></dd></div><div><dt className="text-sm text-slate-600">Действует до</dt><dd className="mt-1 text-sm text-slate-900"><time dateTime={hold.expiresAt}>{dt(hold.expiresAt)}</time></dd></div></dl> : null}
        </section>
        <footer className="flex gap-3 border-t border-slate-200 px-6 py-4">{canReplay ? <button type="button" onClick={() => setReplayOpen(true)} className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">История обработки</button> : null}<button type="button" onClick={onClose} className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Закрыть</button></footer>
      </aside>
      {replayOpen ? <BookingReplayPanel holdId={item.holdId} onClose={() => setReplayOpen(false)} /> : null}
    </QueueDialog>
  );
}

type ReplayEvent = { id: string; occurredAt: string; label: string; source: string; outcome: string; description?: string };
function BookingReplayPanel({ holdId, onClose }: { holdId: string; onClose: () => void }) {
  const [events, setEvents] = useState<ReplayEvent[] | null>(null); const [phase, setPhase] = useState<'initial-loading' | 'ready' | 'empty' | 'recoverable' | 'retrying' | 'unavailable'>('initial-loading'); const requestRef = useRef<AbortController | null>(null);
  const load = useCallback(async (retry = false) => { if (requestRef.current) return; const controller = new AbortController(); requestRef.current = controller; setEvents(null); setPhase(retry ? 'retrying' : 'initial-loading'); try { const response = await fetch(`/api/booking-holds/${holdId}/events`, { cache: 'no-store', signal: controller.signal }); if (!response.ok) { setPhase(response.status >= 500 ? 'recoverable' : 'unavailable'); return; } const payload: unknown = await response.json().catch(() => null); if (!payload || typeof payload !== 'object' || (payload as { holdId?: unknown }).holdId !== holdId || !Array.isArray((payload as { events?: unknown }).events)) { setPhase('unavailable'); return; } const result = (payload as { events: ReplayEvent[] }).events; if (!result.every((event) => event && typeof event.id === 'string' && typeof event.occurredAt === 'string' && typeof event.label === 'string' && typeof event.source === 'string' && typeof event.outcome === 'string')) { setPhase('unavailable'); return; } setEvents(result); setPhase(result.length ? 'ready' : 'empty'); } catch { if (!controller.signal.aborted) setPhase('recoverable'); } finally { if (requestRef.current === controller) requestRef.current = null; } }, [holdId]);
  useEffect(() => { void load(); return () => { requestRef.current?.abort(); requestRef.current = null; }; }, [load]);
  return <QueueDialog labelledBy="booking-replay-title" onClose={onClose}><div aria-hidden="true" tabIndex={-1} className="absolute inset-0 bg-slate-950/40" onClick={onClose} /><section className="absolute bottom-0 right-0 flex h-[85vh] w-full max-w-xl flex-col bg-white shadow-2xl sm:top-0 sm:h-full"><header className="border-b border-slate-200 px-6 py-5"><h2 id="booking-replay-title" className="text-2xl font-semibold text-slate-950">История обработки</h2></header><section className="flex-1 overflow-y-auto px-6 py-4" aria-live="polite">{phase === 'initial-loading' ? <p role="status">Загружаем историю обработки…</p> : null}{phase === 'empty' ? <p>История обработки пока пуста.</p> : null}{phase === 'unavailable' ? <p role="alert">История обработки сейчас недоступна.</p> : null}{(phase === 'recoverable' || phase === 'retrying') ? <div role="alert"><p>Не удалось загрузить историю обработки.</p><button type="button" disabled={phase === 'retrying'} onClick={() => void load(true)}>{phase === 'retrying' ? 'Повторная попытка…' : 'Повторить'}</button></div> : null}{phase === 'ready' ? <ol className="space-y-3">{events?.map((event) => <li key={event.id} className="rounded-xl border border-slate-200 p-3"><p className="font-semibold">{event.label}</p><p>{event.source} · {event.outcome}</p><time dateTime={event.occurredAt}>{dt(event.occurredAt)}</time></li>)}</ol> : null}</section><footer className="border-t border-slate-200 p-4"><button type="button" onClick={onClose}>Закрыть историю обработки</button></footer></section></QueueDialog>;
}
