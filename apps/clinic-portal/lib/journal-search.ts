import type {ClinicAppointment} from './api/clinic-appointments';
import {isJournalDay} from './journal-day';
import {serviceDisplay} from './product-display';

const datePattern = /(?:^|\s)(\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})(?=\s|$)/;

export function searchDay(query: string) {
  const token = query.match(datePattern)?.[1];
  if (!token) return null;
  const day = token.includes('.') ? token.split('.').reverse().join('-') : token;
  return isJournalDay(day) ? day : null;
}

export function withoutSearchDay(query: string) {
  return query.replace(datePattern, '').trim();
}

function normalize(value: string) {
  return value.toLocaleLowerCase('ru-RU').replaceAll('ё', 'е');
}

export function searchDayAppointments(items: ClinicAppointment[], query: string, day: string, timezone: string) {
  if (!query.trim()) return items;
  const words = normalize(query.trim()).split(/\s+/);
  const localTime = new Intl.DateTimeFormat('ru-RU', {timeZone: timezone, hour: '2-digit', minute: '2-digit'});
  const date = new Intl.DateTimeFormat('ru-RU', {timeZone: 'UTC', day: 'numeric', month: 'long'})
    .format(new Date(day + 'T12:00:00Z'));
  const numericDate = day.split('-').reverse().join('.');
  return items.filter(item => {
    const time = localTime.format(new Date(item.slot.startsAt));
    const text = normalize([item.pet.name, item.veterinarian?.displayName,
      serviceDisplay(item.service?.displayName ?? '').name, date, numericDate, day].join(' '));
    return words.every(word => /^\d{1,2}:\d{2}$/.test(word)
      ? time === word.padStart(5, '0')
      : text.includes(word) || time.startsWith(word));
  });
}
