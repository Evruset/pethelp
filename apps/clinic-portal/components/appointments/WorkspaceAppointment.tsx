'use client';

import {useEffect, useRef, useState} from 'react';
import {QueueDialog} from '@/components/queue/QueueDialog';
import {ClinicAppointmentsResponseError, type ClinicAppointment} from '@/lib/api/clinic-appointments';
import {getAppointmentPreview, type AppointmentPreview} from '@/lib/api/clinic-appointment-preview';
import {serviceDisplay, timezoneLabel} from '@/lib/product-display';
import {appointmentStatus} from './ClinicAppointmentsRegistry';

type Preview = 'appointment' | 'client';
type Props = {
  item: ClinicAppointment;
  clinicId: string;
  locationId: string;
  day: string;
  timezone: string;
  canReadPatient: boolean;
  onAccessLost: () => void;
};

function interval(start: string, end: string, zone: string) {
  const time = new Intl.DateTimeFormat('ru-RU', {hour: '2-digit', minute: '2-digit', timeZone: zone});
  return `${time.format(new Date(start))}–${time.format(new Date(end))}`;
}

export function WorkspaceAppointment(props: Props) {
  const {item, timezone, canReadPatient} = props;
  const [preview, setPreview] = useState<Preview | null>(null);
  const status = appointmentStatus(item.statusCode);
  const clientAvailable = canReadPatient && Boolean(item.pet.id) && item.subjectKind !== 'GUEST';
  return <li>
    <article className="desk-visit" aria-label={`${item.pet.name}, ${status.label}`}>
      <div>
        <time dateTime={item.slot.startsAt}>{interval(item.slot.startsAt, item.slot.endsAt, timezone)}</time>
        <span className={`desk-status ${status.className}`}>{status.label}</span>
      </div>
      <div><strong>{item.pet.name}</strong><span>{item.pet.speciesLabel}</span></div>
      <div>
        <strong>{serviceDisplay(item.service?.displayName ?? 'Услуга не указана').name}</strong>
        <span>{item.veterinarian?.displayName ?? 'Специалист не указан'}</span>
      </div>
      <div className="desk-actions">
        <button type="button" aria-haspopup="dialog" onClick={() => setPreview('appointment')}>Открыть запись</button>
        {clientAvailable && <button type="button" aria-haspopup="dialog" onClick={() => setPreview('client')}>Профиль клиента</button>}
      </div>
    </article>
    {preview && <VisitDialog {...props} preview={preview} canReadPatient={clientAvailable}
      onSwitch={setPreview} onClose={() => setPreview(null)}/>}
  </li>;
}

function VisitDialog({item, clinicId, locationId, day, preview, canReadPatient, onSwitch, onClose, onAccessLost}:
  Props & {preview: Preview; onSwitch: (next: Preview) => void; onClose: () => void}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [detail, setDetail] = useState<AppointmentPreview | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const client = preview === 'client';
  const title = `desk-preview-${item.appointmentId}`;
  const base = `/clinics/${encodeURIComponent(clinicId)}/locations/${encodeURIComponent(locationId)}`;
  useEffect(() => { heading.current?.focus(); }, [preview]);
  useEffect(() => {
    const controller = new AbortController();
    const {signal} = controller;
    setError('');
    setDetail(null);
    void getAppointmentPreview({clinicId, locationId, appointmentId: item.appointmentId}, signal).then(value => {
      if (signal.aborted) return;
      if (value.pet.id !== item.pet.id) {
        setError('Данные записи изменились. Обновите список записей.');
        return;
      }
      setDetail(value);
    }).catch(reason => {
      if (signal.aborted) return;
      if (reason instanceof ClinicAppointmentsResponseError && (reason.status === 401 || reason.status === 403)) {
        onAccessLost();
        return;
      }
      setError(reason instanceof ClinicAppointmentsResponseError && reason.status === 404
        ? 'Запись больше недоступна.' : 'Не удалось загрузить данные.');
    });
    return () => controller.abort();
  }, [clinicId, locationId, item.appointmentId, item.pet.id, item.subjectKind, attempt, onAccessLost]);

  return <QueueDialog labelledBy={title} onClose={onClose} className="desk-modal">
    <header>
      <h2 id={title} tabIndex={-1} ref={heading}>{client ? 'Профиль клиента' : 'Карточка записи'}</h2>
      <button type="button" onClick={onClose} aria-label="Закрыть">×</button>
    </header>
    {error ? <p role="alert">{error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Повторить</button></p>
      : !detail ? <p role="status">Загружаем данные…</p> : <>
        {client && (!canReadPatient || !detail.client) ? <p role="alert">Профиль клиента недоступен.</p> : client ? <dl>
          <div><dt>Питомец</dt><dd>{detail.pet.displayName}</dd></div>
          <div><dt>Вид и порода</dt><dd>{[detail.pet.speciesLabel,detail.client?.breed].filter(Boolean).join(' · ')}</dd></div>
          <div><dt>Владелец</dt><dd>{detail.client?.ownerName ?? 'Имя не указано'}</dd></div>
          {detail.client?.phoneLast4 && <div><dt>Телефон</dt><dd>••• ••• {detail.client.phoneLast4}</dd></div>}
        </dl> : <dl>
          <div><dt>Дата и время</dt><dd>
            {new Intl.DateTimeFormat('ru-RU', {dateStyle:'long', timeZone:detail.schedule.timezone}).format(new Date(detail.schedule.startsAt))}
            {' · '}{interval(detail.schedule.startsAt, detail.schedule.endsAt, detail.schedule.timezone)} · {timezoneLabel(detail.schedule.timezone)}
          </dd></div>
          <div><dt>Статус</dt><dd>{appointmentStatus(detail.statusCode).label}</dd></div>
          <div><dt>Питомец</dt><dd>{detail.pet.displayName} · {detail.pet.speciesLabel}</dd></div>
          <div><dt>Услуга</dt><dd>{serviceDisplay(detail.service ?? 'Не указана').name}</dd></div>
          <div><dt>Специалист</dt><dd>{detail.veterinarian ?? 'Не указан'}</dd></div>
          {detail.resource && <div><dt>Кабинет</dt><dd>{detail.resource}</dd></div>}
        </dl>}
        <footer className="desk-actions">
          {client && canReadPatient && detail.client && detail.pet.id &&
            <a target="_blank" rel="noopener noreferrer" href={`${base}/patients/${encodeURIComponent(detail.pet.id)}`}>
              Открыть полную карточку <span aria-hidden="true">↗</span><span className="sr-only"> в новой вкладке</span>
            </a>}
          {!client && <a target="_blank" rel="noopener noreferrer" href={`${base}/appointments/${encodeURIComponent(item.appointmentId)}?day=${day}`}>
            Управление записью <span aria-hidden="true">↗</span><span className="sr-only"> в новой вкладке</span>
          </a>}
          {canReadPatient && (client || detail.client) && <button type="button" onClick={() => onSwitch(client ? 'appointment' : 'client')}>
            {client ? 'К записи' : 'Профиль клиента'}
          </button>}
        </footer>
      </>}
  </QueueDialog>;
}
