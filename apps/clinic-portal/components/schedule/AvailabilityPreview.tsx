import { useEffect, useState } from 'react';
import type { SchedulingPhysician, ScheduleDraft, StaffAvailability } from '@/lib/api/staff-scheduling';
import { shiftDate } from './ScheduleAdjustments';
import styles from './free-dates.module.css';

type Props = {
  endpoint: string;
  staff: SchedulingPhysician[];
  physician: SchedulingPhysician;
  select: (id: string) => void;
  loseAccess: () => void;
  draft?: ScheduleDraft | Pick<ScheduleDraft, 'adjustments'>;
  invalid: boolean;
  today: string;
  timezone: string;
};

export function AvailabilityPreview({ endpoint, staff, physician, select, loseAccess, draft, invalid, today, timezone }: Props) {
  const [date, setDate] = useState(() => shiftDate(today, 1));
  const [mode, setMode] = useState<'published' | 'draft'>('draft');
  const [service, setService] = useState<{ staffId: string; id: string }>();
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: StaffAvailability; error?: string }>();
  const body = JSON.stringify({
    action: 'PREVIEW', staffId: physician.staffId, expectedVersion: physician.version,
    date, draft: invalid ? undefined : draft,
  });
  const key = endpoint + body + attempt;
  const dates = Array.from({ length: 6 }, (_, index) => shiftDate(today, index + 1));
  const time = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: timezone });

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(endpoint, {
          method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body, signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (response.status === 401 || response.status === 403) return loseAccess();
        if (response.status === 409) {
          setResult({ key, error: 'График изменился. Обновите страницу перед продолжением.' });
          return;
        }
        if (!response.ok) throw new Error();
        const data = await response.json() as StaffAvailability;
        if (!controller.signal.aborted) setResult({ key, data });
      } catch {
        if (!controller.signal.aborted) setResult({ key, error: 'Не удалось получить свободные окна.' });
      }
    }, 220);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [body, endpoint, key, loseAccess]);

  const data = result?.key === key ? result.data : undefined;
  const selected = data?.services.find((item) => service?.staffId === physician.staffId && item.id === service.id)
    ?? data?.services.find((item) => data.slots.some((slot) => slot.serviceId === item.id))
    ?? data?.services[0];
  const slots = data?.slots.filter((slot) => slot.serviceId === selected?.id && slot[mode]) ?? [];

  return (
    <section className={styles.panel} aria-labelledby="preview-title">
      <div className={styles.head}>
        <div>
          <h2 id="preview-title">Предпросмотр свободных дат</h2>
          <p>Показаны созданные окна с учётом графика, перерывов, занятых кабинетов и записей.</p>
        </div>
        <div className={styles.actions} role="group" aria-label="Версия графика">
          <button type="button" aria-pressed={mode === 'draft'} onClick={() => setMode('draft')}>Черновик</button>
          <button type="button" aria-pressed={mode === 'published'} onClick={() => setMode('published')}>Опубликовано</button>
        </div>
      </div>
      <div className={styles.preview}>
        <div className={styles.filters}>
          <label>Специалист
            <select value={physician.staffId} onChange={(event) => select(event.target.value)}>
              {staff.map((option) => <option key={option.staffId} value={option.staffId}>{option.displayName}</option>)}
            </select>
          </label>
          <label>Услуга
            <select value={selected?.id ?? ''} disabled={!data?.services.length}
              onChange={(event) => setService({ staffId: physician.staffId, id: event.target.value })}>
              {data?.services.length ? data.services.map((item) => <option key={item.id} value={item.id}>
                {item.displayName} · {item.durationMinutes} мин · {Number(item.priceAmount).toLocaleString('ru-RU')} {item.currency === 'RUB' ? '₽' : item.currency}
              </option>) : <option value="">{data ? 'Нет активных услуг' : '—'}</option>}
            </select>
          </label>
        </div>
        <div>
          <label className={styles.date}>Дата приёма
            <input type="date" min={today} value={date} onChange={(event) => {
              if (event.target.value && event.target.validity.valid) setDate(event.target.value);
            }} />
          </label>
          <div className={styles.dates}>
            {dates.map((day) => {
              const local = new Date(day + 'T12:00:00Z');
              return <button type="button" key={day} aria-pressed={date === day}
                aria-label={local.toLocaleDateString('ru-RU', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })}
                onClick={() => setDate(day)}>
                {local.toLocaleDateString('ru-RU', { timeZone: 'UTC', weekday: 'short' })} {local.getUTCDate()}
              </button>;
            })}
          </div>
          <div aria-live="polite">
            {invalid && mode === 'draft' ? <p className={styles.error}>Проверьте время смен и перерыва.</p>
              : result?.key !== key ? <p>Проверяем доступность…</p>
              : result.error ? <p className={styles.error}>{result.error}</p>
              : slots.length ? <ul aria-label="Свободные окна" className={styles.times}>
                {slots.map((slot) => (
                  <li key={slot.startsAt}><time dateTime={slot.startsAt}>{time.format(new Date(slot.startsAt))}–{time.format(new Date(slot.endsAt))}</time></li>
                ))}
              </ul> : <p className={styles.empty}>На выбранную дату нет доступных слотов.</p>}
          </div>
          <p>{mode === 'draft'
            ? 'Изменения в черновике видны только вам до сохранения.'
            : `Действующий график врача · версия №${physician.version}.`}</p>
          {data && !data.publicProfile && <p>Время доступно для проверки в клинике. Карточка врача не опубликована для выбора по имени.</p>}
          <button className={styles.refresh} type="button" onClick={() => retry((value) => value + 1)}>Обновить окна</button>
        </div>
      </div>
    </section>
  );
}
