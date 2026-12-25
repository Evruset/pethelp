'use client';

import {useEffect, useRef, useState} from 'react';
import {QueueDialog} from '@/components/queue/QueueDialog';
import {ClinicAppointmentsResponseError, type ClinicAppointment} from '@/lib/api/clinic-appointments';
import {getAppointmentPreview, type AppointmentPreview} from '@/lib/api/clinic-appointment-preview';
import {serviceDisplay, timezoneLabel} from '@/lib/product-display';
import {appointmentStatus} from './ClinicAppointmentsRegistry';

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
  const [preview, setPreview] = useState(false);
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
      {item.contact && <div className="desk-contact" aria-label="Контакты клиента">
        <strong>{item.contact.displayName ?? 'Имя не указано'}</strong>
        <span>{item.contact.phone ?? 'Телефон не указан'}</span>
        <span>{item.contact.email ?? 'Почта не указана'}</span>
      </div>}
      <div className="desk-actions">
        <button type="button" aria-haspopup="dialog" onClick={() => setPreview(true)}>Открыть запись</button>
      </div>
    </article>
    {preview && <VisitDialog {...props} canReadPatient={clientAvailable} onClose={() => setPreview(false)}/>}
  </li>;
}

function VisitDialog({item, clinicId, locationId, day, canReadPatient, onClose, onAccessLost}:
  Props & {onClose: () => void}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [detail, setDetail] = useState<AppointmentPreview | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const title = `desk-preview-${item.appointmentId}`;
  const base = `/clinics/${encodeURIComponent(clinicId)}/locations/${encodeURIComponent(locationId)}`;
  useEffect(() => { heading.current?.focus(); }, []);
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
      <h2 id={title} tabIndex={-1} ref={heading}>Карточка записи</h2>
      <button type="button" onClick={onClose} aria-label="Закрыть">×</button>
    </header>
    {error ? <p role="alert">{error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Повторить</button></p>
      : !detail ? <p role="status">Загружаем данные…</p> : <>
        <dl>
          <div><dt>Дата и время</dt><dd>
            {new Intl.DateTimeFormat('ru-RU', {dateStyle:'long', timeZone:detail.schedule.timezone}).format(new Date(detail.schedule.startsAt))}
            {' · '}{interval(detail.schedule.startsAt, detail.schedule.endsAt, detail.schedule.timezone)} · {timezoneLabel(detail.schedule.timezone)}
          </dd></div>
          <div><dt>Статус</dt><dd>{appointmentStatus(detail.statusCode).label}</dd></div>
          <div><dt>Питомец</dt><dd>{detail.pet.displayName} · {detail.pet.speciesLabel}</dd></div>
          {(item.contact || detail.client) && <>
            <div><dt>{item.subjectKind === 'GUEST' ? 'Контактное лицо' : 'Владелец'}</dt><dd>{item.contact?.displayName ?? detail.client?.ownerName ?? 'Не указано'}</dd></div>
            <div><dt>Телефон</dt><dd>{item.contact?.phone ?? (detail.client?.phoneLast4 ? `••• ••• ${detail.client.phoneLast4}` : 'Не указан')}</dd></div>
            <div><dt>Почта</dt><dd>{item.contact?.email ?? 'Не указана'}</dd></div>
          </>}
          <div><dt>Услуга</dt><dd>{serviceDisplay(detail.service ?? 'Не указана').name}</dd></div>
          <div><dt>Специалист</dt><dd>{detail.veterinarian ?? 'Не указан'}</dd></div>
          {detail.resource && <div><dt>Кабинет</dt><dd>{detail.resource}</dd></div>}
        </dl>
        <footer className="desk-actions">
          {canReadPatient && detail.client && detail.pet.id &&
            <a target="_blank" rel="noopener noreferrer" href={`${base}/patients/${encodeURIComponent(detail.pet.id)}`}>
              Открыть полную карточку <span aria-hidden="true">↗</span><span className="sr-only"> в новой вкладке</span>
            </a>}
          <a target="_blank" rel="noopener noreferrer" href={`${base}/appointments/${encodeURIComponent(item.appointmentId)}?day=${day}`}>
            Управление записью <span aria-hidden="true">↗</span><span className="sr-only"> в новой вкладке</span>
          </a>
        </footer>
      </>}
  </QueueDialog>;
}
