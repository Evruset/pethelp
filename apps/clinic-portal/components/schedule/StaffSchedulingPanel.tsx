'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { HoursEditor, ScheduleAdjustments, weeklyDraft, weekdays } from './ScheduleAdjustments';
import { AvailabilityPreview } from './AvailabilityPreview';
import styles from './free-dates.module.css';
import type {
  ScheduleDraft, SchedulingPhysician, StaffScheduleCommand, StaffScheduleRequest, StaffSchedulingSnapshot,
} from '@/lib/api/staff-scheduling';

const statusLabel = { PENDING: 'На рассмотрении', APPROVED: 'Одобрен', REJECTED: 'Отклонён' };
const primary = 'min-h-10 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-700';
const secondary = 'min-h-10 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400';

type Send = (command: StaffScheduleCommand, success: string) => Promise<void>;

export function StaffSchedulingPanel({ clinicId, locationId }: { clinicId: string; locationId: string }) {
  const endpoint = `/api/clinic/${clinicId}/locations/${locationId}/staff-scheduling`;
  const [snapshot, setSnapshot] = useState<StaffSchedulingSnapshot | null>(null);
  const [staffId, setStaffId] = useState('');
  const [drafts, setDrafts] = useState<Record<string, ScheduleDraft>>({});
  const [previewId, setPreviewId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState('');
  const [notice, setNotice] = useState('');
  const feedback = useRef<HTMLParagraphElement>(null);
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

  useEffect(() => {
    if (failure || notice) feedback.current?.scrollIntoView({ block: 'nearest' });
  }, [failure, notice]);

  const loseAccess = useCallback(() => {
    setSnapshot(null);
    setDrafts({});
    setNotice('');
    setFailure('У вашей учётной записи нет доступа к расписанию врачей этого филиала.');
  }, []);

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
        if (response.status === 401 || response.status === 403) return loseAccess();
        const message = error?.code === 'SLOT_ALREADY_TAKEN'
          ? 'У врача уже есть пересекающиеся окна в другом филиале.'
          : error?.code?.includes('ACTIVE_BOOKINGS') || error?.code?.includes('OCCUPIED')
          ? 'Изменение затрагивает существующую запись или удержание.'
          : response.status === 409
            ? 'График или запрос уже изменился. Проверьте актуальные данные.'
            : response.status === 400 || response.status === 422
              ? 'Проверьте рабочие часы и данные запроса.'
              : 'Не удалось выполнить действие. Повторите попытку.';
        setFailure(message);
        if (response.status === 409 && error?.code === 'STAFF_VERSION_STALE') {
          setSnapshot(await read().catch(() => null));
        }
        return;
      }
      setNotice(success);
      if (command.action === 'REQUEST') setDrafts({});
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
  const currentKey = physician && draftKey(physician);
  const changed = currentKey && drafts[currentKey];
  const draft = physician && (changed || initialDraft(physician));
  const preview = snapshot?.staff.find((item) => item.staffId === previewId) ?? physician;
  const previewDraft = preview && drafts[draftKey(preview)];
  const today = snapshot?.clinic.today ?? new Date().toLocaleDateString('sv-SE', { timeZone: snapshot?.clinic.timezone });
  const invalid = draft && invalidDraft(draft);

  function setDraft(next: ScheduleDraft | null) {
    if (!physician || !currentKey) return;
    setDrafts((previous) => {
      const values = { ...previous };
      if (!next || JSON.stringify(initialDraft(physician)) === JSON.stringify(next)) delete values[currentKey];
      else values[currentKey] = next;
      return values;
    });
    setNotice('');
    setFailure('');
  }

  function saveHours() {
    if (!physician || !draft || invalid || saving) return;
    const expectedVersion = physician.version;
    if (admin) {
      void send({ action: 'SET_HOURS', staffId: physician.staffId, expectedVersion, ...toProposal(physician, draft) }, 'Рабочие часы сохранены.');
    } else {
      void send({ action: 'REQUEST', kind: 'CHANGE', expectedVersion, days: draft.days }, 'Запрос на изменение расписания отправлен.');
    }
  }

  return (
    <div className={styles.page}>
      {snapshot && <header className={styles.head}>
        <div>
          <Link href={returnPath}>{admin ? 'Расписание филиала' : 'Приёмы'}</Link>
          <h1>{admin ? 'Свободные даты' : 'Моё расписание'}</h1>
          <p>{snapshot.clinic.name} · {snapshot.clinic.address} · {snapshot.clinic.timezone}</p>
          {admin && physician && <p>{changed ? 'Изменения графика ещё не опубликованы' : `Версия графика врача №${physician.version}`}</p>}
        </div>
        {admin && physician && <div className={styles.actions}>
          {changed && <button type="button" disabled={saving} onClick={() => setDraft(null)}>Сбросить</button>}
          <button type="button" className={styles.primary} disabled={saving || !!invalid || !changed} onClick={saveHours}>
            {saving ? 'Сохраняем…' : 'Сохранить данные'}
          </button>
        </div>}
      </header>}
      {failure && <p ref={feedback} role="alert" className={styles.error}>{failure}</p>}
      {notice && !failure && <p ref={feedback} role="status" className={styles.success}>{notice}</p>}
      {snapshot && !physician && (
        <p className={styles.empty}>
          {admin ? 'Добавьте врача в разделе расписания филиала.' : 'Попросите администратора связать вашу учётную запись с карточкой врача.'}
        </p>
      )}
      {snapshot && physician && draft && preview && (
        <>
          <section className={styles.panel} aria-labelledby="physician-hours">
            <div className={styles.head}>
              <div>
                <h2 id="physician-hours">График работы специалиста</h2>
                <p>{admin ? 'Настройте смены и исключения. Перед сохранением проверьте свободные окна.'
                  : 'Изменения недельного графика вступят в силу после одобрения администратором.'}</p>
              </div>
              {admin && <label className={styles.doctor}>Специалист
                <select value={physician.staffId} disabled={saving} onChange={(event) => {
                  setStaffId(event.target.value);
                  setPreviewId('');
                  setNotice('');
                  setFailure('');
                }}>
                  {snapshot.staff.map((item) => <option key={item.staffId} value={item.staffId}>
                    {item.displayName}{drafts[draftKey(item)] ? ' · черновик' : ''}
                  </option>)}
                </select>
              </label>}
            </div>
            <div className={styles.person}>
              <span aria-hidden="true">{physician.displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('')}</span>
              <div><h3>{physician.displayName}</h3><p>{[physician.specialty, 'Приём в клинике'].filter(Boolean).join(' · ')}</p></div>
            </div>
            <div className={styles.head}>
              <div><h3>Еженедельный шаблон</h3><p>Укажите время смены по местному времени клиники и отметьте выходные.</p></div>
              <span className={styles.badge}>Регулярное расписание</span>
            </div>
            {!physician.days.length && <p className={styles.empty}>Недельный график пока не задан. Снимите отметку «Выходной» для рабочих дней. Без шаблона действуют только часы филиала, перерыв и исключения.</p>}
            <HoursEditor key={currentKey} days={draft.days} update={(days) => setDraft({ ...draft, days })} disabled={saving} />
            <ScheduleAdjustments key={physician.staffId} value={draft.adjustments} today={today} name={physician.displayName}
              update={admin ? (adjustments) => setDraft({ ...draft, adjustments }) : undefined} disabled={saving} />
            {admin ? <div className={styles.footer}>
              <p>Сохранение сразу изменит доступность существующих окон. Новые окна можно добавить в расписании филиала.</p>
              <button type="button" disabled={saving || !!invalid || !changed} className={styles.primary} onClick={saveHours}>Сохранить рабочие часы</button>
            </div> : <div className={styles.actions}>
              <button type="button" disabled={saving || !!invalid || !changed} className={styles.primary} onClick={saveHours}>Запросить изменение</button>
              {physician.days.length > 0 && <button type="button" disabled={saving || !!changed}
                onClick={() => void send({ action: 'REQUEST', kind: 'CONFIRM', expectedVersion: physician.version }, 'Запрос на подтверждение расписания отправлен.')}>Запросить подтверждение текущих часов</button>}
            </div>}
          </section>
          {admin && <AvailabilityPreview endpoint={endpoint} staff={snapshot.staff} physician={preview}
            select={setPreviewId} loseAccess={loseAccess} draft={previewDraft && toProposal(preview, previewDraft)} invalid={!!previewDraft && invalidDraft(previewDraft)}
            today={today} timezone={snapshot.clinic.timezone} />}
          <section aria-labelledby="staff-requests" className={styles.panel}>
            <h2 id="staff-requests">Запросы по расписанию</h2>
            {requests.length ? <ul className="mt-3 space-y-3">{requests.map((item) => (
              <RequestRow key={item.requestId} item={item} currentVersion={physician.version} admin={admin} saving={saving || !!changed} send={send} />
            ))}</ul> : <p>Запросов пока нет.</p>}
          </section>
          {admin && <AccountLink key={currentKey} physician={physician} snapshot={snapshot} saving={saving || !!changed} send={send} />}
        </>
      )}
    </div>
  );
}

function draftKey(physician: SchedulingPhysician) {
  return `${physician.staffId}:${physician.version}`;
}

function initialDraft(physician: SchedulingPhysician): ScheduleDraft {
  return {
    days: weeklyDraft(physician.days),
    adjustments: physician.adjustments ?? { breakTime: null, exceptions: [] },
  };
}

// An unconfigured week is unrestricted. Seven explicit days off would close every existing window.
function toProposal(physician: SchedulingPhysician, draft: ScheduleDraft) {
  return !physician.days.length && !draft.days.some((day) => day.active)
    ? { adjustments: draft.adjustments } : draft;
}

function invalidDraft({ days, adjustments: { breakTime } }: ScheduleDraft) {
  return days.some((day) => day.active && (!day.opensAt || !day.closesAt || day.opensAt >= day.closesAt))
    || !!breakTime && (!breakTime.start || !breakTime.end || breakTime.start >= breakTime.end);
}

function AccountLink({ physician, snapshot, saving, send }: {
  physician: SchedulingPhysician; snapshot: StaffSchedulingSnapshot; saving: boolean; send: Send;
}) {
  const [employeeId, setEmployeeId] = useState('');
  const candidates = snapshot.candidates.filter((candidate) => !snapshot.staff.some((record) => record.employeeId === candidate.employeeId));
  return (
    <section className={styles.panel} aria-labelledby="account-title">
      <h2 id="account-title">Учётная запись</h2>
      <p>{physician.employeeId ? `Привязанный аккаунт ${physician.employeeId}` : 'Учётная запись врача не привязана.'}</p>
      <div className={styles.footer}>
        <label>Учётная запись врача
          <select value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} disabled={saving || !candidates.length}>
            <option value="">{candidates.length ? 'Выберите аккаунт' : 'Нет свободных аккаунтов'}</option>
            {candidates.map((candidate) => <option key={candidate.employeeId}>{candidate.employeeId}</option>)}
          </select>
        </label>
        <button type="button" disabled={saving || !employeeId} onClick={() => void send({ action: 'LINK', staffId: physician.staffId, expectedVersion: physician.version, employeeId }, 'Учётная запись привязана.')}>Связать с карточкой</button>
      </div>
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
