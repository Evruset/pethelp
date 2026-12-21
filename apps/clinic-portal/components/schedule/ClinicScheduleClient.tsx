'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ClinicSchedule, ClinicSchedulePeriod, ClinicScheduleResource, ClinicScheduleService, ClinicScheduleSlot, ClinicScheduleStaff, ClinicWorkingHoursDay } from '@/lib/api/clinic-schedule';
import {clinicLocalInstant,localInputValue as clinicInputValue} from '@/lib/clinic-time';
import {serviceDisplay,timezoneLabel} from '@/lib/product-display';
import { DoctorShiftInventory } from './DoctorShiftInventory';
import { useBookingCoordinator } from './useBookingCoordinator';

type Props = {
  clinicId: string;
  locationId: string;
  initialSchedule: ClinicSchedule;
  initialRequestRange: { from: string; to: string };
  canCompleteAppointments: boolean;
  canAdministerSchedule: boolean;
};

type ServiceForm = {
  code: string;
  displayName: string;
  durationMinutes: number;
  priceAmount: string;
  currency: string;
  active: boolean;
};

type StaffForm = {
  code: string;
  displayName: string;
  role: string;
  active: boolean;
};

type ResourceForm = {
  code: string;
  displayName: string;
  resourceType: string;
  active: boolean;
};

type PeriodForm = {
  periodType: 'BLACKOUT' | 'VACATION' | 'EMERGENCY_DUTY';
  startsAt: string;
  endsAt: string;
  staffId: string;
  resourceId: string;
  reason: string;
};

type SlotActionState = {
  slotId: string;
  kind: 'blackout' | 'capacity' | 'reopen';
  retryAttempt: number;
};

type SlotErrorSheet = {
  slotId: string;
  title: string;
  description: string;
};

const slotRetryDelays = [1000, 2000, 4000] as const;
const dt = (value: string) => new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
const tm = (value: string) => new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date(value));
const WEEKDAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

function localInputValue(date:Date,timeZone='UTC'){return clinicInputValue(date,timeZone);}

function statusLabel(slot: ClinicScheduleSlot): string {
  if (slot.state === 'CLOSED') return 'Закрыт';
  if (slot.status === 'BOOKED') return 'Заполнен';
  if (slot.status === 'LOCKED_BY_HOLD') return 'Есть удержание';
  return 'Доступен';
}

function isSlotLockedRetry(status: number, code?: string): boolean {
  return status === 409 && code === 'SLOT_LOCKED_RETRY';
}

function isHoldExpired(status: number, code?: string): boolean {
  return status === 422 && code === 'HOLD_EXPIRED';
}

function slotErrorSheet(slotId: string): SlotErrorSheet {
  return {
    slotId,
    title: 'Слот недоступен',
    description: 'Это время уже занято другим процессом. Пожалуйста, обновите расписание',
  };
}

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function serviceToForm(service: ClinicScheduleService): ServiceForm {
  return {
    code: service.code,
    displayName: service.displayName,
    durationMinutes: service.durationMinutes,
    priceAmount: service.priceAmount,
    currency: service.currency,
    active: service.active,
  };
}

function initialServiceDrafts(services: ClinicScheduleService[]): Record<string, ServiceForm> {
  return Object.fromEntries(services.map((service) => [service.id, serviceToForm(service)]));
}

function defaultServiceForm(): ServiceForm {
  return {
    code: '',
    displayName: '',
    durationMinutes: 30,
    priceAmount: '1000.00',
    currency: 'RUB',
    active: true,
  };
}

function staffToForm(staff: ClinicScheduleStaff): StaffForm {
  return {
    code: staff.code,
    displayName: staff.displayName,
    role: staff.role,
    active: staff.active,
  };
}

function resourceToForm(resource: ClinicScheduleResource): ResourceForm {
  return {
    code: resource.code,
    displayName: resource.displayName,
    resourceType: resource.resourceType,
    active: resource.active,
  };
}

function initialStaffDrafts(staff: ClinicScheduleStaff[]): Record<string, StaffForm> {
  return Object.fromEntries(staff.map((item) => [item.id, staffToForm(item)]));
}

function initialResourceDrafts(resources: ClinicScheduleResource[]): Record<string, ResourceForm> {
  return Object.fromEntries(resources.map((item) => [item.id, resourceToForm(item)]));
}

function defaultStaffForm(): StaffForm {
  return {
    code: '',
    displayName: '',
    role: 'VETERINARIAN',
    active: true,
  };
}

function defaultResourceForm(): ResourceForm {
  return {
    code: '',
    displayName: '',
    resourceType: 'CABINET',
    active: true,
  };
}

function defaultPeriodForm(timeZone='UTC'): PeriodForm {
  return {
    periodType: 'BLACKOUT',
    startsAt: localInputValue(new Date(Date.now() + 2 * 60 * 60 * 1000),timeZone),
    endsAt: localInputValue(new Date(Date.now() + 4 * 60 * 60 * 1000),timeZone),
    staffId: '',
    resourceId: '',
    reason: '',
  };
}

function periodLabel(period: ClinicSchedulePeriod): string {
  if (period.periodType === 'VACATION') return 'Отпуск';
  if (period.periodType === 'EMERGENCY_DUTY') return 'Emergency duty';
  return 'Blackout';
}

function downloadText(filename: string, contentType: string, body: string): void {
  const blob = new Blob([body], { type: contentType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

async function recordExportAttempt(clinicId: string, locationId: string, headers: HeadersInit, body: { format: 'JSON' | 'CSV'; scope: 'SCHEDULE' | 'SLOTS'; rowsCount: number }): Promise<boolean> {
  const response = await fetch(`/api/clinic/${clinicId}/locations/${locationId}/schedule/export-attempts`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  return response.ok;
}

function csvCell(value: string | number | null | undefined): string {
  const text = value == null ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function ClinicScheduleClient({ clinicId, locationId, initialSchedule, initialRequestRange, canCompleteAppointments, canAdministerSchedule }: Props) {
  const bookingCoordinator = useBookingCoordinator();
  const [schedule, setSchedule] = useState(initialSchedule);
  const zone=schedule.timezone??'UTC';
  useEffect(()=>{
    const reveal=()=>{const hash=window.location.hash;if(!['#schedule-services','#schedule-staff'].includes(hash))return;document.getElementById('schedule-config')?.setAttribute('open','');requestAnimationFrame(()=>{const target=document.querySelector(hash);target?.scrollIntoView({block:'start'});const heading=target?.querySelector('h2');heading?.setAttribute('tabindex','-1');heading?.focus({preventScroll:true});});};
    reveal();window.addEventListener('hashchange',reveal);return()=>window.removeEventListener('hashchange',reveal);
  },[]);
  const dt=(value:string)=>new Intl.DateTimeFormat('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:zone}).format(new Date(value));
  const tm=(value:string)=>new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:zone}).format(new Date(value));
  const localInputValue=(date:Date)=>clinicInputValue(date,zone);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [serviceId, setServiceId] = useState(initialSchedule.services.find((service) => service.active)?.id ?? '');
  const [staffId, setStaffId] = useState('');
  const [resourceId, setResourceId] = useState('');
  const [newService, setNewService] = useState<ServiceForm>(defaultServiceForm);
  const [newStaff, setNewStaff] = useState<StaffForm>(defaultStaffForm);
  const [newResource, setNewResource] = useState<ResourceForm>(defaultResourceForm);
  const [newPeriod, setNewPeriod] = useState<PeriodForm>(()=>defaultPeriodForm(zone));
  const [importJson, setImportJson] = useState('{\n  "slots": []\n}');
  const [serviceDrafts, setServiceDrafts] = useState<Record<string, ServiceForm>>(() => initialServiceDrafts(initialSchedule.services));
  const [staffDrafts, setStaffDrafts] = useState<Record<string, StaffForm>>(() => initialStaffDrafts(initialSchedule.staff));
  const [resourceDrafts, setResourceDrafts] = useState<Record<string, ResourceForm>>(() => initialResourceDrafts(initialSchedule.resources));
  const [startsAt, setStartsAt] = useState(localInputValue(new Date(Date.now() + 60 * 60 * 1000)));
  const [endsAt, setEndsAt] = useState(localInputValue(new Date(Date.now() + 90 * 60 * 1000)));
  const [capacity, setCapacity] = useState(1);
  const [workingHours, setWorkingHours] = useState<ClinicWorkingHoursDay[]>(initialSchedule.workingHours);
  const [slotAction, setSlotAction] = useState<SlotActionState | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [slotError, setSlotError] = useState<SlotErrorSheet | null>(null);
  const [capacityDialog, setCapacityDialog] = useState<{ slot: ClinicScheduleSlot; value: string } | null>(null);
  const [completionDialog, setCompletionDialog] = useState<{ slot: ClinicScheduleSlot; summary: string } | null>(null);
  const [blackoutDialog, setBlackoutDialog] = useState<ClinicScheduleSlot | null>(null);

  const [viewDate, setViewDate] = useState(() => localInputValue(new Date(initialSchedule.serverNow)).slice(0, 10));
  const [viewDays, setViewDays] = useState(1);
  const [viewStaff, setViewStaff] = useState('');
  const [viewResource, setViewResource] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [readFailed, setReadFailed] = useState(false);
  const request = useRef<AbortController | null>(null);
  const range = useMemo(() => {
    const from=clinicLocalInstant(`${viewDate}T00:00`,zone);const end=new Date(`${viewDate}T12:00:00Z`);end.setUTCDate(end.getUTCDate()+viewDays);return {from,to:clinicLocalInstant(end.toISOString().slice(0,10)+'T00:00',zone)};
  }, [viewDate, viewDays,zone]);
  const rangeKey = range.from + range.to;
  const initialRangeKey = useRef(
    initialRequestRange.from <= range.from && initialRequestRange.to >= range.to ? rangeKey : null,
  );
  const [loadedRange, setLoadedRange] = useState(initialRangeKey.current);
  const loadingPeriod = refreshing || loadedRange !== rangeKey;
  const periodSlots = useMemo(() => schedule.slots.filter(slot =>
    slot.startsAt >= range.from && slot.startsAt < range.to
  ), [schedule.slots, range.from, range.to]);
  const visibleSlots = periodSlots.filter(slot =>
    (!viewStaff || slot.staff?.id === viewStaff) && (!viewResource || slot.resource?.id === viewResource)
  );
  const moveDate = (direction: number) => {
    const next = new Date(`${viewDate}T12:00:00Z`); next.setUTCDate(next.getUTCDate() + direction * viewDays);
    setViewDate(next.toISOString().slice(0, 10));
  };
  const activeServices = useMemo(() => schedule.services.filter((service) => service.active), [schedule.services]);
  const activeStaff = useMemo(() => schedule.staff.filter((staff) => staff.active), [schedule.staff]);
  const activeResources = useMemo(() => schedule.resources.filter((resource) => resource.active), [schedule.resources]);

  const postSlotWithRetry = useCallback(async (
    slot: ClinicScheduleSlot,
    kind: SlotActionState['kind'],
    path: string,
    body: unknown,
  ): Promise<{ ok: true; payload: unknown } | { ok: false; status: number; code?: string; exhaustedRetry?: boolean }> => {
    for (let attempt = 0; attempt <= slotRetryDelays.length; attempt += 1) {
      if (attempt > 0) {
        bookingCoordinator.releaseSlot(slot.id);
        await sleep(slotRetryDelays[attempt - 1]);
      }
      setSlotAction({ slotId: slot.id, kind, retryAttempt: attempt });
      const response = await fetch(path, {
        method: 'POST',
        headers: bookingCoordinator.headersForSlot(slot.id, {
          'Content-Type': 'application/json',
          'If-Match': String(slot.version),
        }),
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => null) as { code?: string } | null;
      if (response.ok) return { ok: true, payload };
      if (isSlotLockedRetry(response.status, payload?.code) && attempt < slotRetryDelays.length) {
        continue;
      }
      return {
        ok: false,
        status: response.status,
        code: payload?.code,
        exhaustedRetry: isSlotLockedRetry(response.status, payload?.code),
      };
    }
    return { ok: false, status: 409, code: 'SLOT_LOCKED_RETRY', exhaustedRetry: true };
  }, [bookingCoordinator]);

  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    setRefreshing(true); setReadFailed(false);
    try {
      const url = new URL(`/api/clinic/${clinicId}/locations/${locationId}/schedule/slots`, window.location.origin);
      url.searchParams.set('from', range.from); url.searchParams.set('to', range.to);
      const response = await fetch(url, { cache: 'no-store', signal: controller.signal });
      if (controller.signal.aborted) return;
      if (response.status === 403) { window.location.assign('/forbidden'); return; }
      const payload = await response.json().catch(() => null) as ClinicSchedule | null;
      if (controller.signal.aborted) return;
      if (!response.ok || !payload || payload.clinicId !== clinicId || payload.locationId !== locationId || !Array.isArray(payload.slots) || !Array.isArray(payload.services) || !Array.isArray(payload.staff) || !Array.isArray(payload.resources) || !Array.isArray(payload.workingHours) || !Array.isArray(payload.periods)) throw new Error('SCHEDULE_UNAVAILABLE');
      setSchedule(payload); setLoadedRange(rangeKey); setWorkingHours(payload.workingHours);
      setServiceDrafts(initialServiceDrafts(payload.services));
      setStaffDrafts(initialStaffDrafts(payload.staff)); setResourceDrafts(initialResourceDrafts(payload.resources));
      setServiceId(current => payload.services.some(service => service.id === current && service.active) ? current : payload.services.find(service => service.active)?.id ?? '');
      setStaffId(current => payload.staff.some(staff => staff.id === current && staff.active) ? current : '');
      setResourceId(current => payload.resources.some(resource => resource.id === current && resource.active) ? current : '');
    } catch {
      if (!controller.signal.aborted) { setReadFailed(true); }
    } finally { if (!controller.signal.aborted) setRefreshing(false); }
  }, [clinicId, locationId, range.from, range.to, rangeKey]);
  useEffect(() => {
    if (initialRangeKey.current === rangeKey) return;
    initialRangeKey.current = null;
    void refresh();
  }, [rangeKey, refresh]);
  useEffect(() => () => { request.current?.abort(); }, []);

  const updateServiceDraft = useCallback((id: string, patch: Partial<ServiceForm>) => {
    setServiceDrafts((current) => ({
      ...current,
      [id]: { ...current[id], ...patch },
    }));
  }, []);

  const updateStaffDraft = useCallback((id: string, patch: Partial<StaffForm>) => {
    setStaffDrafts((current) => ({
      ...current,
      [id]: { ...current[id], ...patch },
    }));
  }, []);

  const updateResourceDraft = useCallback((id: string, patch: Partial<ResourceForm>) => {
    setResourceDrafts((current) => ({
      ...current,
      [id]: { ...current[id], ...patch },
    }));
  }, []);

  const exportJson = useCallback(async () => {
    const audited = await recordExportAttempt(
      clinicId,
      locationId,
      bookingCoordinator.headers({ 'Content-Type': 'application/json' }),
      {
        format: 'JSON',
        scope: 'SCHEDULE',
        rowsCount: periodSlots.length,
      },
    ).catch(() => false);
    if (!audited) setNotice('Экспорт выполнен, но audit временно недоступен.');
    downloadText(
      `vethelp-schedule-${locationId}-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json;charset=utf-8',
      JSON.stringify({
        ...schedule,
        slots: periodSlots,
        doctorShifts: schedule.doctorShifts?.filter(shift => shift.startsAt >= range.from && shift.startsAt < range.to),
      }, null, 2),
    );
  }, [bookingCoordinator, clinicId, locationId, periodSlots, range.from, range.to, schedule]);

  const exportCsv = useCallback(async () => {
    const header = ['slot_id', 'starts_at', 'ends_at', 'service', 'staff', 'resource', 'state', 'status', 'capacity', 'booked_count', 'held_count', 'source', 'integration_mode', 'version'];
    const rows = periodSlots.map((slot) => [
      slot.id,
      slot.startsAt,
      slot.endsAt,
      slot.service?.displayName,
      slot.staff?.displayName,
      slot.resource?.displayName,
      slot.state,
      slot.status,
      slot.capacity,
      slot.bookedCount,
      slot.heldCount,
      slot.source,
      slot.integrationMode,
      slot.version,
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
    const audited = await recordExportAttempt(
      clinicId,
      locationId,
      bookingCoordinator.headers({ 'Content-Type': 'application/json' }),
      {
        format: 'CSV',
        scope: 'SLOTS',
        rowsCount: rows.length,
      },
    ).catch(() => false);
    if (!audited) setNotice('Экспорт выполнен, но audit временно недоступен.');
    downloadText(`vethelp-slots-${locationId}-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8', csv);
  }, [bookingCoordinator, clinicId, locationId, periodSlots]);

  const createPeriod = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/clinic/${clinicId}/locations/${locationId}/schedule/periods`, {
        method: 'POST',
        headers: bookingCoordinator.headersForAttempt({
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({
          periodType: newPeriod.periodType,
          startsAt: clinicLocalInstant(newPeriod.startsAt,zone),
          endsAt: clinicLocalInstant(newPeriod.endsAt,zone),
          staffId: newPeriod.staffId || null,
          resourceId: newPeriod.periodType === 'VACATION' ? null : newPeriod.resourceId || null,
          reason: newPeriod.reason || null,
        }),
      });
      const payload = await response.json().catch(() => null) as { code?: string } | null;
      if (response.ok) {
        setNotice('Период расписания создан.');
        setNewPeriod(defaultPeriodForm(zone));
        await refresh();
        return;
      }
      if (response.status === 409 && payload?.code === 'SCHEDULE_PERIOD_HAS_ACTIVE_BOOKINGS') {
        setNotice('Период пересекается с активными удержаниями или записями.');
        await refresh();
        return;
      }
      setNotice('Не удалось создать период. Проверьте тип, время и scope.');
    } catch {
      setNotice('Нет связи с VetHelp. Период не создан.');
    } finally {
      setBusy(false);
    }
  }, [bookingCoordinator, busy, clinicId, locationId, newPeriod, refresh]);

  const cancelPeriod = useCallback(async (period: ClinicSchedulePeriod) => {
    if (busy || !period.active) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/clinic/${clinicId}/locations/${locationId}/schedule/periods/${period.id}/cancel`, {
        method: 'POST',
        headers: bookingCoordinator.headersForAttempt({
          'Content-Type': 'application/json',
          'If-Match': String(period.version),
        }),
      });
      const payload = await response.json().catch(() => null) as { code?: string } | null;
      if (response.ok) {
        setNotice('Период отменен. Закрытые ранее слоты не переоткрываются автоматически.');
        await refresh();
        return;
      }
      if (response.status === 409 && payload?.code === 'SCHEDULE_PERIOD_VERSION_STALE') {
        setNotice('Период уже изменился. Данные обновлены.');
        await refresh();
        return;
      }
      setNotice('Не удалось отменить период.');
    } catch {
      setNotice('Нет связи с VetHelp. Период не отменен.');
    } finally {
      setBusy(false);
    }
  }, [bookingCoordinator, busy, clinicId, locationId, refresh]);

  const importManualSlots = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const parsed = JSON.parse(importJson) as { slots?: unknown };
      if (!Array.isArray(parsed.slots)) {
        setNotice('JSON должен содержать массив slots.');
        return;
      }
      const response = await fetch(`/api/clinic/${clinicId}/locations/${locationId}/schedule/import`, {
        method: 'POST',
        headers: bookingCoordinator.headersForAttempt({
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({ slots: parsed.slots }),
      });
      const payload = await response.json().catch(() => null) as { imported?: number; code?: string } | null;
      if (response.ok) {
        setNotice(`Импортировано окон: ${payload?.imported ?? 0}.`);
        await refresh();
        return;
      }
      setNotice(`Импорт не выполнен: ${payload?.code ?? 'INVALID_REQUEST'}.`);
    } catch {
      setNotice('Не удалось прочитать JSON импорта.');
    } finally {
      setBusy(false);
    }
  }, [bookingCoordinator, busy, clinicId, importJson, locationId, refresh]);

  const createService = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/clinic/${clinicId}/locations/${locationId}/schedule/services`, {
        method: 'POST',
        headers: bookingCoordinator.headersForAttempt({
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify(newService),
      });
      const payload = await response.json().catch(() => null) as { code?: string; id?: string } | null;
      if (response.ok) {
        setNotice('Услуга создана.');
        setNewService(defaultServiceForm());
        await refresh();
        if (payload?.id) setServiceId(payload.id);
        return;
      }
      if (response.status === 409 && payload?.code === 'SERVICE_CODE_EXISTS') {
        setNotice('Код услуги уже используется в этой локации.');
        return;
      }
      setNotice('Не удалось создать услугу. Проверьте код, цену и длительность.');
    } catch {
      setNotice('Не удалось подтвердить создание услуги. Обновите список перед повторной отправкой.');
    } finally {
      setBusy(false);
    }
  }, [bookingCoordinator, busy, clinicId, locationId, newService, refresh]);

  const saveService = useCallback(async (service: ClinicScheduleService) => {
    if (busy) return;
    const draft = serviceDrafts[service.id];
    if (!draft) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/clinic/${clinicId}/locations/${locationId}/schedule/services/${service.id}`, {
        method: 'POST',
        headers: bookingCoordinator.headersForAttempt({
          'Content-Type': 'application/json',
          'If-Match': String(service.version),
        }),
        body: JSON.stringify(draft),
      });
      const payload = await response.json().catch(() => null) as { code?: string } | null;
      if (response.ok) {
        setNotice('Услуга обновлена.');
        await refresh();
        return;
      }
      if (response.status === 409 && payload?.code === 'SERVICE_HAS_ACTIVE_BOOKINGS') {
        setNotice('Нельзя выключить услугу с будущими удержаниями или записями.');
        await refresh();
        return;
      }
      if (response.status === 409 && payload?.code === 'SERVICE_VERSION_STALE') {
        setNotice('Услуга уже изменилась. Данные обновлены.');
        await refresh();
        return;
      }
      if (response.status === 409 && payload?.code === 'SERVICE_CODE_EXISTS') {
        setNotice('Код услуги уже используется в этой локации.');
        return;
      }
      setNotice('Не удалось обновить услугу.');
    } catch {
      setNotice('Не удалось подтвердить сохранение услуги. Обновите список перед повторной отправкой.');
    } finally {
      setBusy(false);
    }
  }, [bookingCoordinator, busy, clinicId, locationId, refresh, serviceDrafts]);

  const createStaff = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/clinic/${clinicId}/locations/${locationId}/schedule/staff`, {
        method: 'POST',
        headers: bookingCoordinator.headersForAttempt({
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify(newStaff),
      });
      const payload = await response.json().catch(() => null) as { code?: string; id?: string } | null;
      if (response.ok) {
        setNotice('Специалист создан.');
        setNewStaff(defaultStaffForm());
        await refresh();
        if (payload?.id) setStaffId(payload.id);
        return;
      }
      if (response.status === 409 && payload?.code === 'STAFF_CODE_EXISTS') {
        setNotice('Код специалиста уже используется в этой локации.');
        return;
      }
      setNotice('Не удалось создать специалиста.');
    } catch {
      setNotice('Нет связи с VetHelp. Специалист не создан.');
    } finally {
      setBusy(false);
    }
  }, [bookingCoordinator, busy, clinicId, locationId, newStaff, refresh]);

  const saveStaff = useCallback(async (staff: ClinicScheduleStaff) => {
    if (busy) return;
    const draft = staffDrafts[staff.id];
    if (!draft) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/clinic/${clinicId}/locations/${locationId}/schedule/staff/${staff.id}`, {
        method: 'POST',
        headers: bookingCoordinator.headersForAttempt({
          'Content-Type': 'application/json',
          'If-Match': String(staff.version),
        }),
        body: JSON.stringify(draft),
      });
      const payload = await response.json().catch(() => null) as { code?: string } | null;
      if (response.ok) {
        setNotice('Специалист обновлен.');
        await refresh();
        return;
      }
      if (response.status === 409 && payload?.code === 'STAFF_HAS_ACTIVE_BOOKINGS') {
        setNotice('Нельзя выключить специалиста с будущими удержаниями или записями.');
        await refresh();
        return;
      }
      if (response.status === 409 && payload?.code === 'STAFF_VERSION_STALE') {
        setNotice('Специалист уже изменился. Данные обновлены.');
        await refresh();
        return;
      }
      if (response.status === 409 && payload?.code === 'STAFF_CODE_EXISTS') {
        setNotice('Код специалиста уже используется в этой локации.');
        return;
      }
      setNotice('Не удалось обновить специалиста.');
    } catch {
      setNotice('Нет связи с VetHelp. Специалист не обновлен.');
    } finally {
      setBusy(false);
    }
  }, [bookingCoordinator, busy, clinicId, locationId, refresh, staffDrafts]);

  const createResource = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/clinic/${clinicId}/locations/${locationId}/schedule/resources`, {
        method: 'POST',
        headers: bookingCoordinator.headersForAttempt({
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify(newResource),
      });
      const payload = await response.json().catch(() => null) as { code?: string; id?: string } | null;
      if (response.ok) {
        setNotice('Ресурс создан.');
        setNewResource(defaultResourceForm());
        await refresh();
        if (payload?.id) setResourceId(payload.id);
        return;
      }
      if (response.status === 409 && payload?.code === 'RESOURCE_CODE_EXISTS') {
        setNotice('Код ресурса уже используется в этой локации.');
        return;
      }
      setNotice('Не удалось создать ресурс.');
    } catch {
      setNotice('Нет связи с VetHelp. Ресурс не создан.');
    } finally {
      setBusy(false);
    }
  }, [bookingCoordinator, busy, clinicId, locationId, newResource, refresh]);

  const saveResource = useCallback(async (resource: ClinicScheduleResource) => {
    if (busy) return;
    const draft = resourceDrafts[resource.id];
    if (!draft) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/clinic/${clinicId}/locations/${locationId}/schedule/resources/${resource.id}`, {
        method: 'POST',
        headers: bookingCoordinator.headersForAttempt({
          'Content-Type': 'application/json',
          'If-Match': String(resource.version),
        }),
        body: JSON.stringify(draft),
      });
      const payload = await response.json().catch(() => null) as { code?: string } | null;
      if (response.ok) {
        setNotice('Ресурс обновлен.');
        await refresh();
        return;
      }
      if (response.status === 409 && payload?.code === 'RESOURCE_HAS_ACTIVE_BOOKINGS') {
        setNotice('Нельзя выключить ресурс с будущими удержаниями или записями.');
        await refresh();
        return;
      }
      if (response.status === 409 && payload?.code === 'RESOURCE_VERSION_STALE') {
        setNotice('Ресурс уже изменился. Данные обновлены.');
        await refresh();
        return;
      }
      if (response.status === 409 && payload?.code === 'RESOURCE_CODE_EXISTS') {
        setNotice('Код ресурса уже используется в этой локации.');
        return;
      }
      setNotice('Не удалось обновить ресурс.');
    } catch {
      setNotice('Нет связи с VetHelp. Ресурс не обновлен.');
    } finally {
      setBusy(false);
    }
  }, [bookingCoordinator, busy, clinicId, locationId, refresh, resourceDrafts]);

  const createManualSlot = useCallback(async () => {
    if (!serviceId || busy || readFailed || loadingPeriod) return;
    let start:number,end:number;try{start=Date.parse(clinicLocalInstant(startsAt,zone));end=Date.parse(clinicLocalInstant(endsAt,zone));}catch{setNotice('Укажите корректное начало и конец в часовом поясе филиала.');return;}
    if (!Number.isFinite(start) || !Number.isFinite(end) || start <= Date.now() || end <= start || !Number.isInteger(capacity) || capacity < 1 || capacity > 50) {
      setNotice('Укажите будущее начало, конец позже начала и вместимость от 1 до 50.');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/clinic/${clinicId}/locations/${locationId}/schedule/manual-slots`, {
        method: 'POST',
        headers: bookingCoordinator.headersForAttempt({
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({
          serviceId,
          staffId: staffId || null,
          resourceId: resourceId || null,
          startsAt: clinicLocalInstant(startsAt,zone),
          endsAt: clinicLocalInstant(endsAt,zone),
          capacity: staffId || resourceId ? 1 : capacity,
        }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { code?: string } | null;
        setNotice(payload?.code === 'SLOT_UNAVAILABLE'
          ? 'Не удалось создать окно. Проверьте рабочие часы, блокирующие периоды и пересечения.'
          : 'Не удалось создать окно. Проверьте время, услугу и доступ.');
        return;
      }
      setNotice('Ручное окно создано.');
      const publishedDate = clinicInputValue(new Date(start), zone).slice(0, 10);
      if (publishedDate === viewDate) await refresh();
      else setViewDate(publishedDate);
    } catch {
      setNotice('Не удалось подтвердить создание окна. Обновите расписание перед повторной отправкой.');
    } finally {
      setBusy(false);
    }
  }, [bookingCoordinator, busy, capacity, clinicId, endsAt, locationId, refresh, resourceId, serviceId, staffId, startsAt, readFailed, loadingPeriod, viewDate, zone]);

  const blackout = useCallback(async (slot: ClinicScheduleSlot) => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const result = await postSlotWithRetry(
        slot,
        'blackout',
        `/api/clinic/${clinicId}/locations/${locationId}/schedule/slots/${slot.id}/blackout`,
        { reason: 'Закрыто сотрудником клиники в расписании' },
      );
      if (result.ok) {
        setSelectedSlotId(slot.id);
        setNotice('Окно закрыто. Расписание обновлено.');
        await refresh();
        return;
      }
      if (result.exhaustedRetry || isHoldExpired(result.status, result.code)) {
        setSlotError(slotErrorSheet(slot.id));
        return;
      }
      if (result.status === 409 && result.code === 'SLOT_HAS_ACTIVE_BOOKINGS') {
        setNotice('Нельзя закрыть окно с активным удержанием или записью.');
        await refresh();
        return;
      }
      if (result.status === 409) {
        setNotice('Окно уже изменилось. Расписание обновлено.');
        await refresh();
        return;
      }
      setNotice('Не удалось закрыть окно.');
    } catch {
      setNotice('Нет связи с VetHelp. Окно не закрыто.');
    } finally {
      setBusy(false);
      setSlotAction(null);
    }
  }, [busy, clinicId, locationId, postSlotWithRetry, refresh]);

  const reopen = useCallback(async (slot: ClinicScheduleSlot) => {
    if (busy || !canAdministerSchedule) return;
    setBusy(true);
    setNotice(null);
    try {
      const result = await postSlotWithRetry(
        slot,
        'reopen',
        `/api/clinic/${clinicId}/locations/${locationId}/schedule/slots/${slot.id}/reopen`,
        {},
      );
      if (result.ok) {
        bookingCoordinator.releaseSlot(slot.id);
        setSelectedSlotId(slot.id);
        setNotice('Окно опубликовано.');
        await refresh().catch(() => setNotice('Окно опубликовано. Обновите расписание.'));
        return;
      }
      if (result.status < 500) bookingCoordinator.releaseSlot(slot.id);
      if (result.exhaustedRetry) {
        setNotice('Расписание изменяется. Повторите публикацию немного позже.');
        return;
      }
      if (result.status === 409 && result.code === 'SLOT_VERSION_STALE') {
        setNotice('Окно уже изменилось. Проверьте расписание и повторите действие.');
        await refresh();
        return;
      }
      setNotice(result.status === 409 || result.status === 422
        ? 'Окно нельзя опубликовать. Проверьте рабочие часы, блокирующие периоды и пересечения.'
        : 'Не удалось опубликовать окно.');
    } catch {
      setNotice('Связь с VetHelp прервалась. Обновите расписание перед повторной попыткой.');
    } finally {
      setBusy(false);
      setSlotAction(null);
    }
  }, [bookingCoordinator, busy, canAdministerSchedule, clinicId, locationId, postSlotWithRetry, refresh]);

  const updateCapacity = useCallback(async (slot: ClinicScheduleSlot, nextCapacity: number) => {
    if (busy) return;
    if ((slot.staff || slot.resource) && nextCapacity !== 1) {
      setNotice('Окно с назначенным сотрудником или ресурсом вмещает одну запись.');
      return;
    }
    if (!Number.isInteger(nextCapacity) || nextCapacity < 1 || nextCapacity > 50) {
      setNotice('Capacity должна быть целым числом от 1 до 50.');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const result = await postSlotWithRetry(
        slot,
        'capacity',
        `/api/clinic/${clinicId}/locations/${locationId}/schedule/slots/${slot.id}/capacity`,
        { capacity: nextCapacity },
      );
      if (result.ok) {
        setSelectedSlotId(slot.id);
        setNotice('Вместимость обновлена. Расписание обновлено.');
        await refresh();
        return;
      }
      if (result.exhaustedRetry || isHoldExpired(result.status, result.code)) {
        setSlotError(slotErrorSheet(slot.id));
        return;
      }
      if (result.status === 409 && result.code === 'SLOT_HAS_ACTIVE_BOOKINGS') {
        setNotice('Нельзя менять capacity у окна с активным удержанием или записью.');
        await refresh();
        return;
      }
      if (result.status === 409) {
        setNotice('Окно уже изменилось. Расписание обновлено.');
        await refresh();
        return;
      }
      setNotice('Не удалось изменить capacity.');
    } catch {
      setNotice('Нет связи с VetHelp. Capacity не изменена.');
    } finally {
      setBusy(false);
      setSlotAction(null);
    }
  }, [busy, clinicId, locationId, postSlotWithRetry, refresh]);

  const completeAppointment = useCallback(async (slot: ClinicScheduleSlot, summary: string) => {
    if (busy || !slot.bookingHold || slot.bookingHold.state !== 'CONFIRMED') return;
    if (summary.trim().length < 3) {
      setNotice('Заключение должно содержать минимум 3 символа.');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/clinic/booking-holds/${slot.bookingHold.id}/complete`, {
        method: 'POST',
        headers: bookingCoordinator.headers({
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({ summary }),
      });
      const payload = await response.json().catch(() => null) as { code?: string } | null;
      if (response.ok) {
        setNotice('Приём закрыт. Заключение отправлено владельцу.');
        await refresh();
        return;
      }
      if (response.status === 422 && payload?.code === 'INVALID_STATE_TRANSITION') {
        setNotice('Эту запись уже нельзя закрыть из расписания.');
        await refresh();
        return;
      }
      setNotice('Не удалось закрыть приём.');
    } catch {
      setNotice('Нет связи с VetHelp. Приём не закрыт.');
    } finally {
      setBusy(false);
    }
  }, [bookingCoordinator, busy, refresh]);

  const updateWorkingHour = useCallback((weekday: number, patch: Partial<ClinicWorkingHoursDay>) => {
    setWorkingHours((current) => current.map((day) => day.weekday === weekday ? { ...day, ...patch } : day));
  }, []);

  const saveWorkingHours = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/clinic/${clinicId}/locations/${locationId}/schedule/working-hours`, {
        method: 'POST',
        headers: bookingCoordinator.headersForAttempt({
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({
          days: workingHours.map((day) => ({
            weekday: day.weekday,
            active: day.active,
            opensAt: day.active ? day.opensAt : null,
            closesAt: day.active ? day.closesAt : null,
          })),
        }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { code?: string } | null;
        setNotice(payload?.code === 'SCHEDULE_PERIOD_HAS_ACTIVE_BOOKINGS'
          ? 'Изменение рабочих часов затрагивает активное удержание или запись.'
          : 'Не удалось сохранить рабочие часы.');
        return;
      }
      setNotice('Рабочие часы обновлены.');
      await refresh();
    } catch {
      setNotice('Нет связи с VetHelp. Рабочие часы не сохранены.');
    } finally {
      setBusy(false);
    }
  }, [bookingCoordinator, busy, clinicId, locationId, refresh, workingHours]);

  if (schedule.clinicId !== clinicId || schedule.locationId !== locationId) return <main><p role="status">Обновляем контекст филиала…</p><button type="button" onClick={()=>void refresh()}>Повторить</button></main>;

  return (
    <main className="vh-product-operations min-h-screen px-4 py-6 sm:px-8 lg:px-12">
      <section className="mx-auto max-w-7xl">
        <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-blue-700">VetHelp · Клиника</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Расписание локации</h1>
            <p className="mt-2 text-sm text-slate-600">Просматривайте приёмы, свободное время и загрузку врачей. Занятые окна защищены от изменения.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canAdministerSchedule ? <Link href={`/clinics/${clinicId}/locations/${locationId}/staff-scheduling`} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-slate-50">Расписание врачей</Link> : null}
            <button type="button" onClick={() => void exportJson()} disabled={loadingPeriod || readFailed} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">JSON</button>
            <button type="button" onClick={() => void exportCsv()} disabled={loadingPeriod || readFailed} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">CSV</button>
            <button type="button" onClick={() => void refresh()} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Обновить</button>
          </div>
        </header>

        <nav aria-label="Управление доступностью" className="vh-product-quick-actions my-4">
          <a href="#schedule-view">Приёмы</a><a href="#schedule-shifts" onClick={()=>document.getElementById('schedule-config')?.setAttribute('open','')}>Смены врачей</a><a href="#schedule-services" onClick={()=>document.getElementById('schedule-config')?.setAttribute('open','')}>Услуги и цены</a><a href="#schedule-staff" onClick={()=>document.getElementById('schedule-config')?.setAttribute('open','')}>Специалисты</a><a href="#schedule-resources" onClick={()=>document.getElementById('schedule-config')?.setAttribute('open','')}>Ресурсы</a><a href="#schedule-hours" onClick={()=>document.getElementById('schedule-config')?.setAttribute('open','')}>Рабочие часы</a><a href="#schedule-publish" onClick={()=>document.getElementById('schedule-config')?.setAttribute('open','')}>Создать окно</a><a href="#schedule-periods" onClick={()=>document.getElementById('schedule-config')?.setAttribute('open','')}>Ограничения</a>
        </nav>
        {notice ? <div className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700" role="status">{notice}</div> : null}

        <section id="schedule-view" aria-label="Просмотр расписания" className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold">Приёмы и свободные окна</h2><p className="mt-1 text-sm text-slate-600">Время филиала: {timezoneLabel(schedule.timezone??'UTC')}.</p>
          <div className="vh-product-schedule-filters mt-4">
            <label className="grid gap-1 text-sm">Начало периода<input aria-label="Дата расписания" type="date" value={viewDate} onChange={event => { if (event.target.value && Number.isFinite(Date.parse(event.target.value))) setViewDate(event.target.value); }} className="min-h-11 rounded-lg border border-slate-300 p-2"/></label>
            <div className="flex gap-2" aria-label="Длительность периода">{[[1,'День'],[7,'Неделя'],[14,'14 дней']].map(([days,label]) => <button key={days} type="button" aria-pressed={viewDays === days} onClick={()=>setViewDays(Number(days))} className={`rounded-lg border px-3 py-2 text-sm ${viewDays === days ? 'bg-blue-700 text-white' : 'border-slate-300'}`}>{label}</button>)}</div>
            <div className="vh-product-period-nav" aria-label="Навигация по периодам"><button type="button" aria-label="Предыдущий период" onClick={()=>moveDate(-1)} className="rounded-lg border border-slate-300 px-3 py-2">←</button>
            <button type="button" onClick={()=>setViewDate(localInputValue(new Date()).slice(0,10))} className="rounded-lg border border-slate-300 px-3 py-2">Сегодня</button>
            <button type="button" aria-label="Следующий период" onClick={()=>moveDate(1)} className="rounded-lg border border-slate-300 px-3 py-2">→</button></div>
            <label className="grid gap-1 text-sm">Врач<select aria-label="Фильтр по врачу" value={viewStaff} onChange={event=>setViewStaff(event.target.value)} className="min-h-11 rounded-lg border border-slate-300 p-2"><option value="">Все врачи</option>{schedule.staff.map(staff=><option key={staff.id} value={staff.id}>{staff.displayName}</option>)}</select></label>
            <label className="grid gap-1 text-sm">Ресурс<select aria-label="Фильтр по ресурсу" value={viewResource} onChange={event=>setViewResource(event.target.value)} className="min-h-11 rounded-lg border border-slate-300 p-2"><option value="">Все ресурсы</option>{schedule.resources.map(resource=><option key={resource.id} value={resource.id}>{resource.displayName}</option>)}</select></label>
          </div>
        </section>
        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {!loadingPeriod&&!readFailed?<div className="vh-schedule-legend" aria-label="Статусы окон"><span>Свободно — можно записаться</span><span>Есть заявки — время удерживается</span><span>Заполнен — подтверждённые записи</span><span>Закрыт — запись недоступна</span><strong>Показано окон: {visibleSlots.length}</strong></div>:null}
          {loadingPeriod || readFailed ? <div className="px-6 py-12 text-center" aria-live="polite">{readFailed ? "Расписание недоступно. Нажмите «Обновить»." : "Обновляем расписание…"}</div> : visibleSlots.length === 0 ? (
            <div className="px-6 py-16 text-center text-sm text-slate-600">В выбранном периоде и с этими фильтрами окон нет.</div>
          ) : (
            <div className="overflow-x-auto">
              <table aria-label="Приёмы и свободные окна" className="vh-parity-schedule-table vh-product-table min-w-full table-fixed border-collapse text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="w-44 px-4 py-3">Время</th>
                    <th className="w-56 px-4 py-3">Услуга</th>
                    <th className="w-56 px-4 py-3">Специалист / ресурс</th>
                    <th className="w-36 px-4 py-3">Статус</th>
                    <th className="w-36 px-4 py-3">Вместимость</th>
                    <th className="w-44 px-4 py-3">Источник</th>
                    <th className="w-44 px-4 py-3">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleSlots.map((slot) => {
                    const activeSlotAction = slotAction?.slotId === slot.id ? slotAction : null;
                    const slotSelected = selectedSlotId === slot.id;
                    const slotBusy = activeSlotAction != null;
                    return (
                    <tr
                      key={slot.id}
                      data-testid={`schedule-slot-${slot.id}`}
                      className={`vh-schedule-slot-row border-t border-slate-200 ${slotSelected ? 'vh-schedule-slot-row--selected' : ''} ${slotBusy ? 'vh-schedule-slot-row--busy' : ''}`}
                    >
                      <td data-label="Время" className="px-4 py-4 align-top"><p className="text-sm font-semibold text-slate-950">{dt(slot.startsAt)}</p><p className="mt-1 text-xs text-slate-600">{tm(slot.startsAt)}-{tm(slot.endsAt)}</p></td>
                      <td data-label="Услуга" className="px-4 py-4 align-top text-sm text-slate-700">{serviceDisplay(slot.service?.displayName ?? 'Услуга не указана').name}</td>
                      <td data-label="Специалист / ресурс" className="px-4 py-4 align-top text-sm text-slate-700"><p>{slot.staff?.displayName ?? 'Специалист не задан'}</p><p className="mt-1 text-xs text-slate-500">{slot.resource?.displayName ?? 'Ресурс не задан'}</p></td>
                      <td data-label="Статус" className="px-4 py-4 align-top">
                        {slotBusy ? (
                          <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800" role="status">
                            <span className="vh-cupertino-spinner" aria-hidden="true" />
                            {activeSlotAction.retryAttempt > 0 ? `Повтор ${activeSlotAction.retryAttempt}/3` : 'Отправляем'}
                          </span>
                        ) : (
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${slot.state === 'CLOSED' ? 'bg-slate-100 text-slate-700' : slot.status === 'LOCKED_BY_HOLD' ? 'bg-violet-50 text-violet-800' : 'bg-emerald-50 text-emerald-700'}`}>{statusLabel(slot)}</span>
                        )}
                        {slot.clinicalAppointments?.map(a=><div key={a.appointmentId} className="mt-2 text-xs text-slate-700"><p>Врач: {a.assignedDoctor??'Не назначен'}</p><p>Приём: {({NOT_STARTED:'Не начался',IN_PROGRESS:'Идёт',COMPLETED:'Завершён',INCOMPLETE:'Не завершён',NO_SHOW:'Неявка'} as Record<string,string>)[a.appointmentState==='NO_SHOW'?'NO_SHOW':a.visitState]??'Статус уточняется'}</p><p>Заключение: {({NOT_CREATED:'Не создано',DRAFT:'Готовится',PUBLISHED:'Опубликовано'} as Record<string,string>)[a.documentState]??'Статус уточняется'}</p></div>)}
                        {slot.bookingHold ? <p className="mt-2 text-xs text-slate-600">{slot.bookingHold.state === 'CONFIRMED' ? 'Запись подтверждена' : slot.bookingHold.state === 'MANUAL_CONFIRM_PENDING' ? 'Заявка ожидает решения' : slot.bookingHold.state === 'COMPLETED' ? 'Приём завершён' : slot.bookingHold.state === 'REJECTED' ? 'Заявка отклонена' : slot.bookingHold.state === 'EXPIRED' ? 'Срок заявки истёк' : slot.bookingHold.state === 'RELEASED' ? 'Заявка отменена' : 'Проверьте статус записи'}</p> : null}
                      </td>
                      <td data-label="Вместимость" className="px-4 py-4 align-top text-sm text-slate-700">{slot.bookedCount} записей · {slot.heldCount} заявок · мест {slot.capacity}</td>
                      <td data-label="Источник" className="px-4 py-4 align-top text-sm text-slate-700"><p>Окно приёма</p>{slot.stale ? <p className="mt-1 text-xs text-violet-700">Требует обновления</p> : <p className="mt-1 text-xs text-slate-500">Данные загружены</p>}</td>
                      <td data-label="Действия" className="px-4 py-4 align-top">
                        <div className={`flex flex-col gap-2 ${slotBusy ? 'vh-schedule-slot-actions--busy' : ''}`}>
                          <button
                            type="button"
                            disabled={busy || slot.state === 'CLOSED' || slot.heldCount > 0 || slot.bookedCount > 0}
                            onClick={() => setCapacityDialog({ slot, value: String(slot.capacity) })}
                            className="vh-schedule-slot-action w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                          >
                            Вместимость
                          </button>
                          <button
                            type="button"
                            disabled={busy || slot.state === 'CLOSED' || slot.heldCount > 0 || slot.bookedCount > 0}
                            onClick={() => setBlackoutDialog(slot)}
                            className="vh-schedule-slot-action w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                          >
                            Закрыть окно
                          </button>
                          {canAdministerSchedule && slot.state === 'CLOSED' ? (
                            <button type="button" disabled={busy || slot.heldCount > 0 || slot.bookedCount > 0} onClick={() => void reopen(slot)} className="vh-schedule-slot-action w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-semibold text-blue-700 disabled:opacity-60">
                              Опубликовать окно
                            </button>
                          ) : null}
                          {canCompleteAppointments ? (
                            <button
                              type="button"
                              disabled={busy || slot.bookingHold?.state !== 'CONFIRMED'}
                              onClick={() => setCompletionDialog({ slot, summary: '' })}
                              className="vh-schedule-slot-action w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-700 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                            >
                              Закрыть приём
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );})}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <details id="schedule-config" className="vh-parity-config"><summary>Настройки расписания филиала</summary>
        <p className="mt-2 text-sm text-slate-600">Порядок подготовки: услуга → специалист и ресурс при необходимости → будущее окно. Рабочие часы сами по себе не создают доступное время. Изменения доступны администратору и регистратору в разрешённом филиале.</p>
        <fieldset disabled={busy || readFailed || loadingPeriod} className="min-w-0 disabled:opacity-60" aria-label="Настройки доступности">
        {readFailed || loadingPeriod ? <p className="mt-3 text-violet-700">Настройки недоступны до успешного обновления расписания.</p> : null}
        <DoctorShiftInventory shifts={schedule.doctorShifts?.filter(shift=>shift.startsAt>=range.from&&shift.startsAt<range.to)} slots={visibleSlots} staffId={viewStaff} timezone={schedule.timezone} loading={loadingPeriod} failed={readFailed}/>

        <section id="schedule-hours" aria-label="Рабочие часы" className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Рабочие часы</h2>
              <p className="mt-1 text-sm text-slate-600">Окна записи должны помещаться в настроенные часы филиала.</p>
            </div>
            <button type="button" disabled={busy} onClick={() => void saveWorkingHours()} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600">
              {busy ? 'Сохраняем...' : 'Сохранить'}
            </button>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {workingHours.map((day) => (
              <div key={day.weekday} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <input type="checkbox" checked={day.active} onChange={(event) => updateWorkingHour(day.weekday, event.target.checked
                    ? { active: true, opensAt: day.opensAt ?? '09:00', closesAt: day.closesAt ?? '18:00' }
                    : { active: false })} />
                  {WEEKDAYS[day.weekday]}
                </label>
                <input type="time" disabled={!day.active} aria-label={`Открытие: ${WEEKDAYS[day.weekday]}`} value={day.opensAt ?? '09:00'} onChange={(event) => updateWorkingHour(day.weekday, { opensAt: event.target.value })} className="mt-3 w-full rounded-lg border border-slate-300 px-2 py-1 text-sm disabled:bg-slate-100" />
                <input type="time" disabled={!day.active} aria-label={`Закрытие: ${WEEKDAYS[day.weekday]}`} value={day.closesAt ?? '18:00'} onChange={(event) => updateWorkingHour(day.weekday, { closesAt: event.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-2 py-1 text-sm disabled:bg-slate-100" />
                <p className="mt-2 text-xs text-slate-500">{day.source === 'DEFAULT' ? 'Не настроено' : 'Сохранено'}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="schedule-services" aria-label="Услуги локации" className="mt-4 rounded-lg border border-slate-200 bg-white p-5">
          <div className="grid gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Услуги локации</h2>
              <p className="mt-1 text-sm text-slate-600">Сохранённые активные услуги видны владельцам. Цена ориентировочная; публикация доступного времени выполняется отдельно.</p>
            </div>
            <div className="vh-parity-inventory-form grid gap-2 sm:grid-cols-7 w-full">
              <label className="min-w-0 grid gap-1 text-sm text-slate-700"><span>Код услуги</span><input type="text" aria-label="Код новой услуги" value={newService.code} onChange={(event) => setNewService((current) => ({ ...current, code: event.target.value }))} placeholder="code" className="min-w-0 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
              <label className="sm:col-span-2 min-w-0 grid gap-1 text-sm text-slate-700"><span>Название услуги</span><input type="text" aria-label="Название новой услуги" value={newService.displayName} onChange={(event) => setNewService((current) => ({ ...current, displayName: event.target.value }))} placeholder="Название" className="min-w-0 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
              <label className="min-w-0 grid gap-1 text-sm text-slate-700"><span>Длительность, мин</span><input type="number" min={5} max={480} value={newService.durationMinutes} onChange={(event) => setNewService((current) => ({ ...current, durationMinutes: Number(event.target.value) }))} aria-label="Длительность услуги" className="min-w-0 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
              <label className="min-w-0 grid gap-1 text-sm text-slate-700"><span>Цена</span><input type="text" aria-label="Цена новой услуги" value={newService.priceAmount} onChange={(event) => setNewService((current) => ({ ...current, priceAmount: event.target.value }))} placeholder="1000.00" className="min-w-0 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
              <label className="min-w-0 grid gap-1 text-sm text-slate-700"><span>Валюта</span><input type="text" aria-label="Валюта новой услуги" value={newService.currency} onChange={(event) => setNewService((current) => ({ ...current, currency: event.target.value.toUpperCase().slice(0, 3) }))} placeholder="RUB" className="min-w-0 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
              <button type="button" disabled={busy || !newService.code || !newService.displayName} onClick={() => void createService()} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600">
                Добавить
              </button>
            </div>
          </div>
          <div tabIndex={0} role="region" aria-label="Прокрутка: Услуги и цены" className="mt-4 overflow-x-auto focus-visible:outline-2 focus-visible:outline-blue-700">
            <table aria-label="Услуги и цены" className="vh-product-table vh-product-edit-table min-w-full table-fixed border-collapse text-left">
              <thead className="border-y border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="w-36 px-3 py-3">Код</th>
                  <th className="w-64 px-3 py-3">Название</th>
                  <th className="w-32 px-3 py-3">Мин</th>
                  <th className="w-36 px-3 py-3">Цена</th>
                  <th className="w-28 px-3 py-3">Валюта</th>
                  <th className="w-32 px-3 py-3">Активна</th>
                  <th className="w-36 px-3 py-3">Версия</th>
                  <th className="w-36 px-3 py-3">Действие</th>
                </tr>
              </thead>
              <tbody>
                {schedule.services.map((service) => {
                  const draft = serviceDrafts[service.id] ?? serviceToForm(service);
                  return (
                    <tr key={service.id} className="border-b border-slate-200">
                      <td data-label="Код" className="px-3 py-3 align-top"><input type="text" aria-label={`Код: ${service.displayName}`} value={draft.code} onChange={(event) => updateServiceDraft(service.id, { code: event.target.value })} className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" /></td>
                      <td data-label="Название" className="px-3 py-3 align-top"><input type="text" aria-label={`Название: ${service.displayName}`} value={draft.displayName} onChange={(event) => updateServiceDraft(service.id, { displayName: event.target.value })} className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" /></td>
                      <td data-label="Минуты" className="px-3 py-3 align-top"><input type="number" min={5} max={480} aria-label={`Длительность: ${service.displayName}`} value={draft.durationMinutes} onChange={(event) => updateServiceDraft(service.id, { durationMinutes: Number(event.target.value) })} className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" /></td>
                      <td data-label="Цена" className="px-3 py-3 align-top"><input type="text" aria-label={`Цена: ${service.displayName}`} value={draft.priceAmount} onChange={(event) => updateServiceDraft(service.id, { priceAmount: event.target.value })} className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" /></td>
                      <td data-label="Валюта" className="px-3 py-3 align-top"><input type="text" aria-label={`Валюта: ${service.displayName}`} value={draft.currency} onChange={(event) => updateServiceDraft(service.id, { currency: event.target.value.toUpperCase().slice(0, 3) })} className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" /></td>
                      <td data-label="Активна" className="px-3 py-3 align-top">
                        <label className="flex min-h-11 items-center gap-2 text-sm text-slate-700">
                          <input type="checkbox" checked={draft.active} onChange={(event) => updateServiceDraft(service.id, { active: event.target.checked })} />
                          {draft.active ? 'Да' : 'Нет'}
                        </label>
                      </td>
                      <td data-label="Версия" className="px-3 py-3 align-top text-sm text-slate-600">v{service.version}</td>
                      <td data-label="Действие" className="px-3 py-3 align-top"><button type="button" disabled={busy} onClick={() => void saveService(service)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400">Сохранить</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section id="schedule-staff" aria-label="Специалисты" className="mt-4 rounded-lg border border-slate-200 bg-white p-5">
          <div className="grid gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Специалисты</h2>
              <p className="mt-1 text-sm text-slate-600">Это справочник расписания, а не учётные записи и права сотрудников. Привязка к окну не назначает врача на клинический приём.</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-5 w-full">
              <label className="min-w-0 grid gap-1 text-sm text-slate-700"><span>Код специалиста</span><input type="text" aria-label="Код специалиста" value={newStaff.code} onChange={(event) => setNewStaff((current) => ({ ...current, code: event.target.value }))} placeholder="code" className="min-w-0 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
              <label className="sm:col-span-2 min-w-0 grid gap-1 text-sm text-slate-700"><span>Имя специалиста</span><input type="text" aria-label="Имя специалиста" value={newStaff.displayName} onChange={(event) => setNewStaff((current) => ({ ...current, displayName: event.target.value }))} placeholder="ФИО" className="min-w-0 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
              <label className="min-w-0 grid gap-1 text-sm text-slate-700"><span>Роль в справочнике</span><input type="text" aria-label="Роль в справочнике" value={newStaff.role} onChange={(event) => setNewStaff((current) => ({ ...current, role: event.target.value.toUpperCase() }))} placeholder="VETERINARIAN" className="min-w-0 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
              <button type="button" disabled={busy || !newStaff.code || !newStaff.displayName} onClick={() => void createStaff()} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600">Добавить</button>
            </div>
          </div>
          <div tabIndex={0} role="region" aria-label="Прокрутка: Справочник специалистов" className="mt-4 overflow-x-auto focus-visible:outline-2 focus-visible:outline-blue-700">
            <table aria-label="Справочник специалистов" className="vh-product-table vh-product-edit-table min-w-full table-fixed border-collapse text-left">
              <thead className="border-y border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="w-36 px-3 py-3">Код</th>
                  <th className="w-64 px-3 py-3">ФИО</th>
                  <th className="w-44 px-3 py-3">Роль</th>
                  <th className="w-32 px-3 py-3">Активен</th>
                  <th className="w-36 px-3 py-3">Источник</th>
                  <th className="w-36 px-3 py-3">Действие</th>
                </tr>
              </thead>
              <tbody>
                {schedule.staff.map((staff) => {
                  const draft = staffDrafts[staff.id] ?? staffToForm(staff);
                  return (
                    <tr key={staff.id} className="border-b border-slate-200">
                      <td data-label="Код" className="px-3 py-3 align-top"><input type="text" aria-label={`Код: ${staff.displayName}`} value={draft.code} onChange={(event) => updateStaffDraft(staff.id, { code: event.target.value })} className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" /></td>
                      <td data-label="Имя" className="px-3 py-3 align-top"><input type="text" aria-label={`Название: ${staff.displayName}`} value={draft.displayName} onChange={(event) => updateStaffDraft(staff.id, { displayName: event.target.value })} className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" /></td>
                      <td data-label="Роль" className="px-3 py-3 align-top"><input type="text" aria-label={`Роль: ${staff.displayName}`} value={draft.role} onChange={(event) => updateStaffDraft(staff.id, { role: event.target.value.toUpperCase() })} className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" /></td>
                      <td data-label="Активен" className="px-3 py-3 align-top"><label className="flex min-h-11 items-center gap-2 text-sm text-slate-700"><input type="checkbox" aria-label={`Активен: ${staff.displayName}`} checked={draft.active} onChange={(event) => updateStaffDraft(staff.id, { active: event.target.checked })} />{draft.active ? 'Да' : 'Нет'}</label></td>
                      <td data-label="Источник" className="px-3 py-3 align-top text-sm text-slate-600">{staff.source} · v{staff.version}</td>
                      <td data-label="Действие" className="px-3 py-3 align-top"><button type="button" disabled={busy} onClick={() => void saveStaff(staff)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400">Сохранить</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section id="schedule-resources" aria-label="Кабинеты и ресурсы" className="mt-4 rounded-lg border border-slate-200 bg-white p-5">
          <div className="grid gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Кабинеты и ресурсы</h2>
              <p className="mt-1 text-sm text-slate-600">Ресурс можно закрепить за ручным окном: кабинет, операционная, оборудование или duty-пул.</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-5 w-full">
              <label className="min-w-0 grid gap-1 text-sm text-slate-700"><span>Код ресурса</span><input type="text" aria-label="Код ресурса" value={newResource.code} onChange={(event) => setNewResource((current) => ({ ...current, code: event.target.value }))} placeholder="code" className="min-w-0 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
              <label className="sm:col-span-2 min-w-0 grid gap-1 text-sm text-slate-700"><span>Название ресурса</span><input type="text" aria-label="Название ресурса" value={newResource.displayName} onChange={(event) => setNewResource((current) => ({ ...current, displayName: event.target.value }))} placeholder="Название" className="min-w-0 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
              <label className="min-w-0 grid gap-1 text-sm text-slate-700"><span>Тип ресурса</span><input type="text" aria-label="Тип ресурса" value={newResource.resourceType} onChange={(event) => setNewResource((current) => ({ ...current, resourceType: event.target.value.toUpperCase() }))} placeholder="CABINET" className="min-w-0 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
              <button type="button" disabled={busy || !newResource.code || !newResource.displayName} onClick={() => void createResource()} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600">Добавить</button>
            </div>
          </div>
          <div tabIndex={0} role="region" aria-label="Прокрутка: Справочник ресурсов" className="mt-4 overflow-x-auto focus-visible:outline-2 focus-visible:outline-blue-700">
            <table aria-label="Справочник ресурсов" className="vh-product-table vh-product-edit-table min-w-full table-fixed border-collapse text-left">
              <thead className="border-y border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="w-36 px-3 py-3">Код</th>
                  <th className="w-64 px-3 py-3">Название</th>
                  <th className="w-44 px-3 py-3">Тип</th>
                  <th className="w-32 px-3 py-3">Активен</th>
                  <th className="w-36 px-3 py-3">Источник</th>
                  <th className="w-36 px-3 py-3">Действие</th>
                </tr>
              </thead>
              <tbody>
                {schedule.resources.map((resource) => {
                  const draft = resourceDrafts[resource.id] ?? resourceToForm(resource);
                  return (
                    <tr key={resource.id} className="border-b border-slate-200">
                      <td data-label="Код" className="px-3 py-3 align-top"><input type="text" aria-label={`Код: ${resource.displayName}`} value={draft.code} onChange={(event) => updateResourceDraft(resource.id, { code: event.target.value })} className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" /></td>
                      <td data-label="Название" className="px-3 py-3 align-top"><input type="text" aria-label={`Название: ${resource.displayName}`} value={draft.displayName} onChange={(event) => updateResourceDraft(resource.id, { displayName: event.target.value })} className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" /></td>
                      <td data-label="Тип" className="px-3 py-3 align-top"><input type="text" aria-label={`Тип: ${resource.displayName}`} value={draft.resourceType} onChange={(event) => updateResourceDraft(resource.id, { resourceType: event.target.value.toUpperCase() })} className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" /></td>
                      <td data-label="Активен" className="px-3 py-3 align-top"><label className="flex min-h-11 items-center gap-2 text-sm text-slate-700"><input type="checkbox" aria-label={`Активен: ${resource.displayName}`} checked={draft.active} onChange={(event) => updateResourceDraft(resource.id, { active: event.target.checked })} />{draft.active ? 'Да' : 'Нет'}</label></td>
                      <td data-label="Источник" className="px-3 py-3 align-top text-sm text-slate-600">{resource.source} · v{resource.version}</td>
                      <td data-label="Действие" className="px-3 py-3 align-top"><button type="button" disabled={busy} onClick={() => void saveResource(resource)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400">Сохранить</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section id="schedule-periods" aria-label="Периоды расписания" className="mt-4 rounded-lg border border-slate-200 bg-white p-5">
          <div className="grid gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Периоды расписания</h2>
              <p className="mt-1 text-sm text-slate-600">Блокировка и отпуск закрывают пустые пересекающиеся окна. Отмена ограничения не означает автоматического открытия окна.</p>
            </div>
            <div className="vh-parity-inventory-form grid gap-2 sm:grid-cols-7 w-full">
              <select aria-label="Тип ограничения" value={newPeriod.periodType} onChange={(event) => setNewPeriod((current) => ({ ...current, periodType: event.target.value as PeriodForm['periodType'] }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="BLACKOUT">Blackout</option>
                <option value="VACATION">Отпуск</option>
                <option value="EMERGENCY_DUTY">Emergency duty</option>
              </select>
              <input aria-label="Начало ограничения" type="datetime-local" value={newPeriod.startsAt} onChange={(event) => setNewPeriod((current) => ({ ...current, startsAt: event.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input aria-label="Конец ограничения" type="datetime-local" value={newPeriod.endsAt} onChange={(event) => setNewPeriod((current) => ({ ...current, endsAt: event.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <select aria-label="Специалист для ограничения" value={newPeriod.staffId} onChange={(event) => setNewPeriod((current) => ({ ...current, staffId: event.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="">Любой специалист</option>
                {activeStaff.map((staff) => <option key={staff.id} value={staff.id}>{staff.displayName}</option>)}
              </select>
              <select aria-label="Ресурс для ограничения" value={newPeriod.periodType === 'VACATION' ? '' : newPeriod.resourceId} disabled={newPeriod.periodType === 'VACATION'} onChange={(event) => setNewPeriod((current) => ({ ...current, resourceId: event.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100">
                <option value="">Любой ресурс</option>
                {activeResources.map((resource) => <option key={resource.id} value={resource.id}>{resource.displayName}</option>)}
              </select>
              <input aria-label="Причина ограничения" type="text" value={newPeriod.reason} onChange={(event) => setNewPeriod((current) => ({ ...current, reason: event.target.value }))} placeholder="Причина" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <button type="button" disabled={busy || !newPeriod.startsAt || !newPeriod.endsAt || (newPeriod.periodType === 'VACATION' && !newPeriod.staffId)} onClick={() => void createPeriod()} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600">Создать</button>
            </div>
          </div>
          <div tabIndex={0} role="region" aria-label="Прокрутка: периоды недоступности" className="mt-4 overflow-x-auto focus-visible:outline-2 focus-visible:outline-blue-700">
            <table aria-label="Ограничения расписания" className="vh-product-table vh-product-edit-table min-w-full table-fixed border-collapse text-left">
              <thead className="border-y border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="w-40 px-3 py-3">Тип</th>
                  <th className="w-56 px-3 py-3">Период</th>
                  <th className="w-56 px-3 py-3">Scope</th>
                  <th className="w-64 px-3 py-3">Причина</th>
                  <th className="w-36 px-3 py-3">Статус</th>
                  <th className="w-36 px-3 py-3">Действие</th>
                </tr>
              </thead>
              <tbody>
                {schedule.periods.length === 0 ? (
                  <tr><td colSpan={6} className="px-3 py-8 text-center text-sm text-slate-600">Периодов в выбранном диапазоне нет.</td></tr>
                ) : schedule.periods.map((period) => (
                  <tr key={period.id} className="border-b border-slate-200">
                    <td data-label="Тип" className="px-3 py-3 align-top text-sm font-semibold text-slate-900">{periodLabel(period)}</td>
                    <td data-label="Период" className="px-3 py-3 align-top text-sm text-slate-700"><p>{dt(period.startsAt)}</p><p className="mt-1 text-xs text-slate-500">{dt(period.endsAt)}</p></td>
                    <td data-label="Область действия" className="px-3 py-3 align-top text-sm text-slate-700"><p>{period.staff?.displayName ?? 'Все специалисты'}</p><p className="mt-1 text-xs text-slate-500">{period.resource?.displayName ?? 'Все ресурсы'}</p></td>
                    <td data-label="Причина" className="px-3 py-3 align-top text-sm text-slate-700">{period.reason ?? 'Не указана'}</td>
                    <td data-label="Статус" className="px-3 py-3 align-top text-sm text-slate-600">{period.active ? 'Активен' : 'Отменен'} · v{period.version}</td>
                    <td data-label="Действие" className="px-3 py-3 align-top"><button type="button" disabled={busy || !period.active} onClick={() => void cancelPeriod(period)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400">Отменить</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="schedule-publish" aria-label="Добавить ручное окно" className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-950">Добавить ручное окно</h2><p className="mt-2 text-sm text-slate-600">После сохранения окно проверяется сервером и становится доступным по правилам филиала. Время вводится {schedule.timezone ? `в часовом поясе филиала (${zone})` : 'в UTC: часовой пояс филиала не передан сервером'}. Не создавайте пересекающиеся окна для одного специалиста или ресурса.</p>
          <div className="vh-parity-manual-form mt-4 grid gap-3">
            <label className="md:col-span-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Услуга</span>
              <select aria-label="Услуга" value={serviceId} onChange={(event) => setServiceId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                {activeServices.map((service) => <option key={service.id} value={service.id}>{serviceDisplay(service.displayName).name}</option>)}
              </select>
            </label>
            <label>
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Специалист</span>
              <select aria-label="Специалист" value={staffId} onChange={(event) => setStaffId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="">Не задан</option>
                {activeStaff.map((staff) => <option key={staff.id} value={staff.id}>{staff.displayName}</option>)}
              </select>
            </label>
            <label>
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Ресурс</span>
              <select aria-label="Ресурс" value={resourceId} onChange={(event) => setResourceId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="">Не задан</option>
                {activeResources.map((resource) => <option key={resource.id} value={resource.id}>{resource.displayName}</option>)}
              </select>
            </label>
            <label>
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Начало</span>
              <input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label>
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Конец</span>
              <input type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label>
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Вместимость</span>
              <input type="number" min={1} max={50} value={staffId || resourceId ? 1 : capacity} disabled={Boolean(staffId || resourceId)} onChange={(event) => setCapacity(Number(event.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100" />
            </label>
          </div>
          {activeServices.length === 0 ? <p className="mt-3 text-sm text-violet-700">Сначала добавьте или включите услугу.</p> : null}
          <button type="button" disabled={!serviceId || activeServices.length === 0 || busy} onClick={() => void createManualSlot()} className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600">
            {busy ? 'Сохраняем...' : 'Создать окно'}
          </button>
        </section>

        <section className="mt-4 rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Импорт расписания</h2>
              <p className="mt-1 text-sm text-slate-600">Manual import создает Level-C окна через backend, audit и outbox.</p>
            </div>
            <button type="button" disabled={busy} onClick={() => void importManualSlots()} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600">Импортировать</button>
          </div>
          <textarea aria-label="JSON окон для импорта" value={importJson} onChange={(event) => setImportJson(event.target.value)} rows={8} spellCheck={false} className="mt-4 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-800" />
        </section>

        </fieldset></details>
      </section>
      {capacityDialog ? (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="capacity-dialog-title">
          <button
            type="button"
            aria-label="Закрыть"
            className="absolute inset-0 bg-slate-950/40"
            onClick={() => setCapacityDialog(null)}
            disabled={busy}
          />
          <section className="absolute left-1/2 top-1/2 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white shadow-2xl">
            <header className="border-b border-slate-200 px-6 py-5">
              <h2 id="capacity-dialog-title" className="text-xl font-semibold text-slate-950">Изменить вместимость</h2>
            </header>
            <div className="px-6 py-5">
              <label className="block">
                <span className="text-sm font-semibold text-slate-700">Новая вместимость</span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={capacityDialog.value}
                  onChange={(event) => setCapacityDialog((current) => current ? { ...current, value: event.target.value } : null)}
                  className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
            </div>
            <footer className="flex gap-3 border-t border-slate-200 px-6 py-4">
              <button type="button" onClick={() => setCapacityDialog(null)} disabled={busy} className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400">Отмена</button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const dialog = capacityDialog;
                  setCapacityDialog(null);
                  void updateCapacity(dialog.slot, Number(dialog.value));
                }}
                className="flex-1 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
              >
                Сохранить
              </button>
            </footer>
          </section>
        </div>
      ) : null}
      {completionDialog ? (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="completion-dialog-title">
          <button
            type="button"
            aria-label="Закрыть"
            className="absolute inset-0 bg-slate-950/40"
            onClick={() => setCompletionDialog(null)}
            disabled={busy}
          />
          <section className="absolute left-1/2 top-1/2 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white shadow-2xl">
            <header className="border-b border-slate-200 px-6 py-5">
              <h2 id="completion-dialog-title" className="text-xl font-semibold text-slate-950">Закрыть приём</h2>
            </header>
            <div className="px-6 py-5">
              <label className="block">
                <span className="text-sm font-semibold text-slate-700">Заключение по приёму</span>
                <textarea
                  rows={5}
                  value={completionDialog.summary}
                  onChange={(event) => setCompletionDialog((current) => current ? { ...current, summary: event.target.value } : null)}
                  className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
            </div>
            <footer className="flex gap-3 border-t border-slate-200 px-6 py-4">
              <button type="button" onClick={() => setCompletionDialog(null)} disabled={busy} className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400">Отмена</button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const dialog = completionDialog;
                  setCompletionDialog(null);
                  void completeAppointment(dialog.slot, dialog.summary);
                }}
                className="flex-1 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
              >
                Закрыть приём
              </button>
            </footer>
          </section>
        </div>
      ) : null}
      {blackoutDialog ? (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="blackout-dialog-title">
          <button
            type="button"
            aria-label="Закрыть"
            className="absolute inset-0 bg-slate-950/40"
            onClick={() => setBlackoutDialog(null)}
            disabled={busy}
          />
          <section className="absolute left-1/2 top-1/2 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white shadow-2xl">
            <header className="border-b border-slate-200 px-6 py-5">
              <h2 id="blackout-dialog-title" className="text-xl font-semibold text-slate-950">Закрыть окно</h2>
              <p className="mt-2 text-sm text-slate-600">{dt(blackoutDialog.startsAt)} · {blackoutDialog.service?.displayName ?? 'Услуга не указана'}</p>
            </header>
            <div className="px-6 py-5 text-sm leading-6 text-slate-700">
              Окно станет недоступно для записи. Действие будет зафиксировано в audit trail.
            </div>
            <footer className="flex gap-3 border-t border-slate-200 px-6 py-4">
              <button type="button" onClick={() => setBlackoutDialog(null)} disabled={busy} className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400">Отмена</button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const slot = blackoutDialog;
                  setBlackoutDialog(null);
                  void blackout(slot);
                }}
                className="flex-1 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
              >
                Закрыть окно
              </button>
            </footer>
          </section>
        </div>
      ) : null}
      {slotError ? (
        <div className="vh-slide-over-backdrop" onClick={() => setSlotError(null)}>
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="slot-error-title"
            className="vh-slide-over"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="vh-system-alert">
              <p className="text-sm font-semibold text-red-700">Ошибка слота</p>
              <h2 id="slot-error-title" className="mt-2 text-xl font-semibold tracking-tight text-slate-950">{slotError.title}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">{slotError.description}</p>
              <button
                type="button"
                className="mt-5 w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
                onClick={() => {
                  setSlotError(null);
                  void refresh();
                }}
              >
                Обновить расписание
              </button>
            </div>
          </aside>
        </div>
      ) : null}
    </main>
  );
}
