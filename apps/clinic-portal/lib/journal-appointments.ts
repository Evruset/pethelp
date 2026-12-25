import {fetchClinicAppointments, type AppointmentBucket, type ClinicAppointment} from './api/clinic-appointments';
import {isJournalDay, journalDayAt} from './journal-day';

type Scan = {cursor?: string; done: boolean; lastStart?: number; seen: string[]; cursors: string[]};
export type JournalAppointments = {clinicId:string; locationId:string; day: string; timezone: string; items: ClinicAppointment[]; serverNow: string; scans: Record<AppointmentBucket, Scan>};

/** Read projection over BOTH existing registries, never a second appointment state machine.
 * Two pages per bucket per interaction; unfinished scans remain explicitly incomplete. */
export async function loadJournalAppointments(
  input: {clinicId: string; locationId: string; day: string; timezone: string; includeContacts?: boolean; signal: AbortSignal},
  previous?: JournalAppointments,
  fetchPage = fetchClinicAppointments,
): Promise<JournalAppointments> {
  if (!isJournalDay(input.day) || previous && (previous.clinicId!==input.clinicId || previous.locationId!==input.locationId || previous.day !== input.day || previous.timezone !== input.timezone)) throw new Error('JOURNAL_CONTEXT_MISMATCH');
  const result: JournalAppointments = previous ? structuredClone(previous) : {
    clinicId:input.clinicId,locationId:input.locationId,day: input.day, timezone: input.timezone, items: [], serverNow: '',
    scans: {upcoming: {done: false, seen: [], cursors: []}, history: {done: false, seen: [], cursors: []}},
  };
  const items = new Map(result.items.map(item => [item.appointmentId, item]));
  for (const bucket of ['upcoming', 'history'] as const) {
    const scan = result.scans[bucket];
    const seen = new Set(scan.seen);
    for (let page = 0; page < 2 && !scan.done; page++) {
      const snapshot = await fetchPage({...input, bucket, limit: 100, cursor: scan.cursor});
      if (snapshot.clinicId !== input.clinicId || snapshot.locationId !== input.locationId) throw new Error('JOURNAL_SCOPE_MISMATCH');
      result.serverNow = snapshot.serverNow;
      let passedDay = false;
      for (const item of snapshot.items) {
        const start = Date.parse(item.slot.startsAt);
        if (seen.has(item.appointmentId) || scan.lastStart !== undefined && (bucket === 'upcoming' ? start < scan.lastStart : start > scan.lastStart)) throw new Error('JOURNAL_UNSTABLE_PAGE');
        seen.add(item.appointmentId);
        scan.lastStart = start;
        const day = journalDayAt(item.slot.startsAt, input.timezone);
        if (bucket === 'upcoming' ? day > input.day : day < input.day) passedDay = true;
        if (day !== input.day) continue;
        const old = items.get(item.appointmentId);
        if (old && JSON.stringify(old) !== JSON.stringify(item)) throw new Error('JOURNAL_SNAPSHOT_CONFLICT');
        items.set(item.appointmentId, item);
      }
      if (snapshot.nextCursor && scan.cursors.includes(snapshot.nextCursor)) throw new Error('JOURNAL_CURSOR_CYCLE');
      if (snapshot.nextCursor) scan.cursors.push(snapshot.nextCursor);
      scan.cursor = snapshot.nextCursor ?? undefined;
      scan.done = passedDay || snapshot.nextCursor === null;
    }
    scan.seen = [...seen];
  }
  result.items = [...items.values()].sort((a, b) => Date.parse(a.slot.startsAt) - Date.parse(b.slot.startsAt) || a.appointmentId.localeCompare(b.appointmentId));
  return result;
}

export function journalAppointmentsComplete(value: JournalAppointments): boolean {
  return value.scans.upcoming.done && value.scans.history.done;
}
