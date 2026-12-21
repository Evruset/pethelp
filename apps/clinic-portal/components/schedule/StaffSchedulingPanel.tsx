'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  SchedulingPhysician, StaffScheduleCommand, StaffScheduleRequest, StaffSchedulingSnapshot, StaffWorkingDay,
} from '@/lib/api/staff-scheduling';

const weekdays = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
const week = [1, 2, 3, 4, 5, 6, 0];
const statusLabel = { PENDING: 'На рассмотрении', APPROVED: 'Одобрен', REJECTED: 'Отклонён' };
const primary = 'min-h-10 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-700';
const secondary = 'min-h-10 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400';
const field = 'min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';

function weeklyDraft(days: StaffWorkingDay[]): StaffWorkingDay[] {
  return week.map((weekday) => (
    days.find((day) => day.weekday === weekday) ?? { weekday, opensAt: null, closesAt: null, active: false }
  ));
}

function HoursEditor({ days, update, disabled }: { days: StaffWorkingDay[]; update: (days: StaffWorkingDay[]) => void; disabled: boolean }) {
  function change(weekday: number, patch: Partial<StaffWorkingDay>) {
    update(days.map((day) => day.weekday === weekday ? { ...day, ...patch } : day));
  }

  return (
    <fieldset disabled={disabled} className="mt-4 space-y-2">
      <legend className="mb-2 text-sm font-semibold text-slate-900">Часы работы по местному времени клиники</legend>
      {days.map((day) => (
        <div key={day.weekday} className="grid grid-cols-2 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 sm:grid-cols-[minmax(10rem,1fr)_minmax(7rem,auto)_minmax(7rem,auto)]">
          <label className="col-span-2 flex items-center gap-2 text-sm font-medium text-slate-800 sm:col-span-1">
            <input type="checkbox" checked={day.active} onChange={(event) => change(day.weekday, event.target.checked
              ? { active: true, opensAt: day.opensAt ?? '09:00', closesAt: day.closesAt ?? '18:00' }
              : { active: false, opensAt: null, closesAt: null })} />
            {weekdays[day.weekday]}
          </label>
          <input aria-label={`${weekdays[day.weekday]}, начало`} type="time" className={field} value={day.opensAt ?? ''} disabled={!day.active} required={day.active} onChange={(event) => change(day.weekday, { opensAt: event.target.value })} />
          <input aria-label={`${weekdays[day.weekday]}, конец`} type="time" className={field} value={day.closesAt ?? ''} disabled={!day.active} required={day.active} onChange={(event) => change(day.weekday, { closesAt: event.target.value })} />
        </div>
      ))}
    </fieldset>
  );
}

type Send = (command: StaffScheduleCommand, success: string) => Promise<void>;

export function StaffSchedulingPanel({ clinicId, locationId }: { clinicId: string; locationId: string }) {
  const endpoint = `/api/clinic/${clinicId}/locations/${locationId}/staff-scheduling`;
  const [snapshot, setSnapshot] = useState<StaffSchedulingSnapshot | null>(null);
  const [staffId, setStaffId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState('');
  const [notice, setNotice] = useState('');
  const busy = useRef(false);
  const attempt = useRef<{ body: string; key: string } | null>(null);

  const read = useCallback(async (signal?: AbortSignal) => {
    const response = await fetch(endpoint, { cache: 'no-store', signal });
    if (!response.ok) throw new Error(String(response.status));
    return await response.json() as StaffSchedulingSnapshot;
  }, [endpoint]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFailure('');
    read(controller.signal).then((data) => {
      if (!controller.signal.aborted) setSnapshot(data);
    }).catch((error: Error) => {
      if (!controller.signal.aborted) setFailure(error.message === '403'
        ? 'У вашей учётной записи нет доступа к расписанию врачей этого филиала.'
        : 'Не удалось загрузить расписание врачей. Обновите страницу.');
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [read]);

  const send: Send = async (command, success) => {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setFailure('');
    setNotice('');
    const body = JSON.stringify(command);
    if (attempt.current?.body !== body) attempt.current = { body, key: crypto.randomUUID() };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': attempt.current.key },
        body,
      });
      if (response.status < 500) attempt.current = null;
      if (!response.ok) {
        const error = await response.json().catch(() => null) as { code?: string } | null;
        const message = error?.code === 'SLOT_ALREADY_TAKEN'
          ? 'У врача уже есть пересекающиеся окна в другом филиале.'
          : error?.code?.includes('ACTIVE_BOOKINGS') || error?.code?.includes('OCCUPIED')
          ? 'Изменение затрагивает существующую запись или удержание.'
          : response.status === 409
            ? 'График или запрос уже изменился. Проверьте актуальные данные.'
            : response.status === 403
              ? 'Действие недоступно для вашей учётной записи в этом филиале.'
              : response.status === 400 || response.status === 422
                ? 'Проверьте рабочие часы и данные запроса.'
                : 'Не удалось выполнить действие. Повторите попытку.';
        setFailure(message);
        if (response.status === 409) setSnapshot(await read().catch(() => snapshot));
        return;
      }
      setNotice(success);
      setSnapshot(await read().catch(() => {
        setFailure('Данные не обновились. Обновите страницу перед следующим действием.');
        return null;
      }));
    } catch {
      setFailure('Связь с сервером прервалась. Повторите то же действие.');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  if (loading) return <p role="status">Загружаем расписание…</p>;
  const admin = snapshot?.role === 'CLINIC_ADMIN';
  const returnPath = `/clinics/${clinicId}/locations/${locationId}/${admin ? 'schedule' : 'vet/visits'}`;
  const physician = snapshot?.staff.find((item) => item.staffId === staffId) ?? snapshot?.staff[0];
  const requests = snapshot?.requests.filter((item) => item.staffId === physician?.staffId) ?? [];
  return (
    <div className="space-y-5">
      {snapshot ? (
        <header className="rounded-xl border border-slate-200 bg-white p-5">
          <Link href={returnPath} className="text-sm font-semibold text-blue-700 hover:underline">{admin ? 'Расписание филиала' : 'Приёмы'}</Link>
          <h1 className="mt-2 text-2xl font-semibold text-slate-950">{admin ? 'Расписание врачей' : 'Моё расписание'}</h1>
          <p className="mt-3 font-semibold text-slate-900">{snapshot.clinic.name}</p>
          <p className="text-sm text-slate-600">{snapshot.clinic.address} · {snapshot.clinic.timezone}</p>
        </header>
      ) : null}
      {failure ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{failure}</p> : null}
      {notice ? <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p> : null}
      {snapshot && !physician ? (
        <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700">
          {admin ? 'Добавьте врача в разделе расписания филиала.' : 'Попросите администратора связать вашу учётную запись с карточкой врача.'}
        </p>
      ) : null}
      {snapshot && physician ? (
        <>
          {admin ? <label className="grid gap-1 text-sm font-semibold text-slate-900 sm:max-w-sm">
            Врач
            <select className={field} value={physician.staffId} onChange={(event) => setStaffId(event.target.value)} disabled={saving}>
              {snapshot.staff.map(({ staffId: id, displayName }) => <option key={id} value={id}>{displayName}</option>)}
            </select>
          </label> : null}
          <PhysicianEditor key={`${physician.staffId}:${physician.version}:${requests.length}`} physician={physician} snapshot={snapshot} admin={admin} saving={saving} send={send} />
          <section aria-labelledby="staff-requests" className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 id="staff-requests" className="text-lg font-semibold text-slate-950">Запросы по расписанию</h2>
            {requests.length ? <ul className="mt-3 space-y-3">{requests.map((item) => (
              <RequestRow key={item.requestId} item={item} currentVersion={physician.version} admin={admin} saving={saving} send={send} />
            ))}</ul> : <p className="mt-2 text-sm text-slate-600">Запросов пока нет.</p>}
          </section>
        </>
      ) : null}
    </div>
  );
}

function PhysicianEditor({ physician, snapshot, admin, saving, send }: {
  physician: SchedulingPhysician; snapshot: StaffSchedulingSnapshot; admin: boolean; saving: boolean; send: Send;
}) {
  const [employeeId, setEmployeeId] = useState('');
  const [days, setDays] = useState(() => weeklyDraft(physician.days));
  const candidates = snapshot.candidates.filter((candidate) => !snapshot.staff.some((record) => record.employeeId === candidate.employeeId));
  const hoursChanged = JSON.stringify(days) !== JSON.stringify(weeklyDraft(physician.days));

  function saveHours(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const expectedVersion = physician.version;
    if (admin) void send({ action: 'SET_HOURS', staffId: physician.staffId, expectedVersion, days }, 'Рабочие часы сохранены.');
    else void send({ action: 'REQUEST', kind: 'CHANGE', expectedVersion, days }, 'Запрос на изменение расписания отправлен.');
  }

  return (
    <section aria-labelledby="physician-hours" className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 id="physician-hours" className="text-lg font-semibold text-slate-950">{physician.displayName}</h2>
      {physician.days.length === 0 ? <p className="mt-2 text-sm text-slate-600">Рабочие часы ещё не настроены.</p> : null}
      {admin ? (
        <div className="mt-3 border-b border-slate-200 pb-4">
          <p className="text-sm text-slate-700">{physician.employeeId ? `Привязанный аккаунт ${physician.employeeId}` : 'Учётная запись врача не привязана.'}</p>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <label className="grid gap-1 text-sm font-semibold text-slate-800">Учётная запись врача
              <select className={`${field} max-w-full`} value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} disabled={saving || !candidates.length}>
                <option value="">{candidates.length ? 'Выберите аккаунт' : 'Нет свободных аккаунтов'}</option>
                {candidates.map((candidate) => <option key={candidate.employeeId}>{candidate.employeeId}</option>)}
              </select>
            </label>
            <button type="button" className={secondary} disabled={saving || !employeeId} onClick={() => void send({ action: 'LINK', staffId: physician.staffId, expectedVersion: physician.version, employeeId }, 'Учётная запись привязана.')}>Связать с карточкой</button>
          </div>
        </div>
      ) : null}
      <form onSubmit={saveHours}>
        <HoursEditor days={days} update={setDays} disabled={saving} />
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="submit" disabled={saving || (!hoursChanged && physician.days.length > 0)} className={primary}>{admin ? 'Сохранить рабочие часы' : 'Запросить изменение'}</button>
          {!admin && physician.days.length ? (
            <button type="button" disabled={saving} className={secondary} onClick={() => void send({ action: 'REQUEST', kind: 'CONFIRM', expectedVersion: physician.version }, 'Запрос на подтверждение расписания отправлен.')}>Запросить подтверждение текущих часов</button>
          ) : null}
        </div>
      </form>
    </section>
  );
}

function RequestRow({ item, currentVersion, admin, saving, send }: {
  item: StaffScheduleRequest; currentVersion: number; admin: boolean; saving: boolean; send: Send;
}) {
  const pending = item.status === 'PENDING';
  const outdated = item.expectedVersion !== currentVersion;
  const resolve = (decision: 'APPROVE' | 'REJECT') => send({ action: 'RESOLVE', requestId: item.requestId, decision }, decision === 'APPROVE' ? 'Запрос одобрен.' : 'Запрос отклонён.');

  return (
    <li className="rounded-lg border border-slate-200 p-4 text-sm">
      <div className="flex flex-wrap justify-between gap-2">
        <p className="font-semibold text-slate-950">{item.kind === 'CONFIRM' ? 'Подтверждение расписания' : 'Изменение рабочих часов'}</p>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-800">{statusLabel[item.status]}</span>
      </div>
      <p className="mt-1 text-slate-600"><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString('ru-RU')}</time></p>
      {item.days ? <ul aria-label="Предложенные рабочие часы" className="mt-2 grid gap-1 text-slate-700 sm:grid-cols-2">
        {weeklyDraft(item.days).map((day) => <li key={day.weekday}>{weekdays[day.weekday]} {day.active ? `${day.opensAt}–${day.closesAt}` : 'выходной'}</li>)}
      </ul> : null}
      {pending && admin ? <>
        {outdated ? <p className="mt-2 text-amber-900">График изменился после отправки запроса.</p> : null}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={saving || outdated} className={primary} onClick={() => void resolve('APPROVE')}>Одобрить</button>
          <button type="button" disabled={saving} className={secondary} onClick={() => void resolve('REJECT')}>Отклонить</button>
        </div>
      </> : null}
    </li>
  );
}
