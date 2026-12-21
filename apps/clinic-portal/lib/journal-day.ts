/** Calendar context only. Booking/appointment authority stays on the server. */
export function isJournalDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value) || value.startsWith('0000')) return false;
  const parsed = new Date(`${value}T12:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function journalDayAt(instant: string, timeZone: string): string {
  const date = new Date(instant);
  if (!Number.isFinite(date.getTime())) throw new Error('INVALID_JOURNAL_INSTANT');
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const part = (name: string) => parts.find(item => item.type === name)!.value;
  return `${part('year').padStart(4, '0')}-${part('month')}-${part('day')}`;
}

export function shiftJournalDay(day: string, direction: -1 | 1): string {
  if (!isJournalDay(day)) throw new Error('INVALID_JOURNAL_DAY');
  const date = new Date(`${day}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + direction);
  const next = date.toISOString().slice(0, 10);
  if (!isJournalDay(next)) throw new Error('JOURNAL_DAY_OUT_OF_RANGE');
  return next;
}

export function journalReturnHref(clinicId: string, locationId: string, day: string): string {
  if (!isJournalDay(day)) throw new Error('INVALID_JOURNAL_DAY');
  return `/clinics/${encodeURIComponent(clinicId)}/locations/${encodeURIComponent(locationId)}/appointments?day=${day}`;
}
