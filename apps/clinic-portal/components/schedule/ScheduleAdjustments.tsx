import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { StaffAdjustments, StaffDateException, StaffWorkingDay } from '@/lib/api/staff-scheduling';
import styles from './free-dates.module.css';

export const weekdays = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];

export function weeklyDraft(days: StaffWorkingDay[]): StaffWorkingDay[] {
  return [1, 2, 3, 4, 5, 6, 0].map((weekday) => (
    days.find((day) => day.weekday === weekday) ?? { weekday, opensAt: null, closesAt: null, active: false }
  ));
}

export function shiftDate(date: string, offset: number) {
  const day = new Date(date + 'T12:00:00Z');
  day.setUTCDate(day.getUTCDate() + offset);
  return day.toISOString().slice(0, 10);
}

function longDate(date: string) {
  return new Date(date + 'T12:00:00Z').toLocaleDateString('ru-RU', {
    timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric',
  });
}

export function HoursEditor({ days, update, disabled }: {
  days: StaffWorkingDay[]; update: (days: StaffWorkingDay[]) => void; disabled: boolean;
}) {
  const previous = useRef(new Map<number, StaffWorkingDay>());
  function change(day: StaffWorkingDay, patch: Partial<StaffWorkingDay>) {
    update(days.map((value) => value.weekday === day.weekday ? { ...day, ...patch } : value));
  }
  function toggle(day: StaffWorkingDay) {
    if (day.active) {
      previous.current.set(day.weekday, day);
      change(day, { active: false, opensAt: null, closesAt: null });
    } else {
      change(day, previous.current.get(day.weekday) ?? { active: true, opensAt: '09:00', closesAt: '18:00' });
    }
  }
  return (
    <fieldset disabled={disabled} className={styles.week}>
      <legend className="sr-only">Часы работы по местному времени клиники</legend>
      <div className={styles.row} aria-hidden="true">
        <span>День</span><span>Начало</span><span>Окончание</span><span>Статус</span>
      </div>
      {days.map((day) => {
        const label = weekdays[day.weekday];
        const invalid = day.active && day.opensAt && day.closesAt && day.opensAt >= day.closesAt;
        return (
          <div key={day.weekday} className={styles.row} data-off={!day.active}>
            <strong>{label}</strong>
            <input aria-label={`${label}, начало`} type="time" value={day.opensAt ?? ''} disabled={!day.active}
              required={day.active} onChange={(event) => change(day, { opensAt: event.target.value })} />
            <input aria-label={`${label}, конец`} type="time" value={day.closesAt ?? ''} disabled={!day.active}
              required={day.active} aria-invalid={!!invalid} onChange={(event) => change(day, { closesAt: event.target.value })} />
            <label className={styles.check}>
              <input type="checkbox" aria-label={`${label}, выходной`} checked={!day.active} onChange={() => toggle(day)} />
              Выходной
            </label>
            {invalid && <p className={styles.error}>Окончание смены должно быть позже начала.</p>}
          </div>
        );
      })}
    </fieldset>
  );
}

function ExceptionDialog({ today, initial, name, exceptions, save, close }: {
  today: string; initial: StaffDateException | null; name: string; exceptions: StaffDateException[];
  save: (value: StaffDateException) => void; close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [date, setDate] = useState(initial?.date ?? shiftDate(today, 1));
  const [custom, setCustom] = useState(Boolean(initial?.opensAt));
  const [opensAt, setOpensAt] = useState(initial?.opensAt ?? '10:00');
  const [closesAt, setClosesAt] = useState(initial?.closesAt ?? '18:00');
  const [reason, setReason] = useState(initial?.reason ?? '');
  const duplicate = exceptions.some((item) => item.date === date && date !== initial?.date);
  const invalid = custom && opensAt >= closesAt;

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!duplicate && !invalid) save({
      date, opensAt: custom ? opensAt : null, closesAt: custom ? closesAt : null, reason: reason.trim(),
    });
  }
  return (
    <dialog ref={ref} onCancel={close} aria-labelledby="change-day" className={styles.dialog}>
      <form onSubmit={submit}>
        <h2 id="change-day">Изменение графика · {name}</h2>
        <p>Только на эту дату новые часы заменят недельный график.</p>
        <label>Дата<input type="date" required min={today} value={date} onChange={(event) => setDate(event.target.value)} /></label>
        {duplicate && <p role="alert" className={styles.error}>На эту дату уже есть исключение. Измените его в списке.</p>}
        <label>Тип изменения
          <select value={custom ? 'custom' : 'closed'} onChange={(event) => setCustom(event.target.value === 'custom')}>
            <option value="closed">Нет приёма (отпуск / выходной)</option>
            <option value="custom">Особые часы приёма</option>
          </select>
        </label>
        {custom && <div className={styles.pair}>
          <label>Начало особой смены<input type="time" required value={opensAt} onChange={(event) => setOpensAt(event.target.value)} /></label>
          <label>Окончание<input type="time" required value={closesAt} onChange={(event) => setClosesAt(event.target.value)} /></label>
        </div>}
        {invalid && <p role="alert" className={styles.error}>Окончание смены должно быть позже начала.</p>}
        <label>Причина или комментарий
          <input type="text" value={reason} maxLength={100} placeholder="Например, дополнительная смена" onChange={(event) => setReason(event.target.value)} />
        </label>
        <div className={styles.actions}>
          <button type="button" onClick={close}>Отмена</button>
          <button className={styles.primary} disabled={invalid || duplicate} type="submit">{initial ? 'Изменить' : 'Добавить исключение'}</button>
        </div>
      </form>
    </dialog>
  );
}

export function ScheduleAdjustments({ value, update, name, today, disabled }: {
  value: StaffAdjustments; update?: (next: StaffAdjustments) => void; name: string; today: string; disabled: boolean;
}) {
  const [editing, setEditing] = useState<StaffDateException | null>();
  const { breakTime, exceptions } = value;
  const without = (date?: string) => exceptions.filter((item) => item.date !== date);

  return (
    <>
      <fieldset disabled={disabled} className={styles.pause}>
        <div>
          <h3>Перерыв врача</h3>
          <p>{breakTime ? 'В это время приём недоступен для всех услуг.' : 'Перерыв не задан.'}</p>
        </div>
        {update ? <>
          {breakTime && <div className={styles.pair}>
            <label>С<input type="time" aria-label="Начало перерыва" required value={breakTime.start}
              onChange={(event) => update({ ...value, breakTime: { ...breakTime, start: event.target.value } })} /></label>
            <label>До<input type="time" aria-label="Конец перерыва" required value={breakTime.end}
              onChange={(event) => update({ ...value, breakTime: { ...breakTime, end: event.target.value } })} /></label>
          </div>}
          <button type="button" onClick={() => update({ ...value, breakTime: breakTime ? null : { start: '13:00', end: '13:30' } })}>
            {breakTime ? 'Убрать перерыв' : 'Добавить перерыв'}
          </button>
          {breakTime && breakTime.start >= breakTime.end && <p className={styles.error}>Окончание перерыва должно быть позже начала.</p>}
        </> : breakTime && <strong>{breakTime.start}–{breakTime.end}</strong>}
      </fieldset>
      <div className={styles.exceptions}>
        <div className={styles.head}>
          <div><h3>Исключения по датам</h3><p>Выходной, дополнительная смена или сокращённый день.</p></div>
          {update && <button type="button" disabled={disabled} onClick={() => setEditing(null)}><span aria-hidden="true">＋ </span>Добавить дату</button>}
        </div>
        {!exceptions.length && <p className={styles.empty}>Исключений пока нет.</p>}
        {exceptions.map((entry) => (
          <div key={entry.date} className={styles.exception}>
            <div><strong>{longDate(entry.date)}</strong>{entry.reason && <p>{entry.reason}</p>}</div>
            <span className={entry.opensAt ? styles.badge : styles.pending}>{entry.opensAt ? `${entry.opensAt}–${entry.closesAt}` : 'Нет приёма'}</span>
            {update && <>
              <button type="button" disabled={disabled} onClick={() => setEditing(entry)} aria-label={`Изменить исключение · ${longDate(entry.date)}`}>Изменить</button>
              <button type="button" disabled={disabled} onClick={() => update({ ...value, exceptions: without(entry.date) })} aria-label={`Удалить исключение · ${longDate(entry.date)}`}>Удалить</button>
            </>}
          </div>
        ))}
      </div>
      {update && editing !== undefined && <ExceptionDialog name={name} today={today} initial={editing} exceptions={exceptions}
        close={() => setEditing(undefined)} save={(entry) => {
          update({ ...value, exceptions: [...without(editing?.date), entry].sort((a, b) => a.date.localeCompare(b.date)) });
          setEditing(undefined);
        }} />}
    </>
  );
}
