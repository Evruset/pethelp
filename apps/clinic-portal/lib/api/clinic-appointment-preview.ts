import {ClinicAppointmentsResponseError, type ClinicAppointmentDetail} from './clinic-appointments';

type Scope = {clinicId: string; locationId: string; appointmentId: string};
type Client = {ownerName: string | null; phoneLast4: string | null; breed: string | null};

export type AppointmentPreview = Scope & {
  statusCode: string;
  schedule: Pick<ClinicAppointmentDetail['schedule'], 'startsAt' | 'endsAt' | 'timezone'>;
  pet: Pick<ClinicAppointmentDetail['pet'], 'id' | 'displayName' | 'speciesLabel'>;
  service: string | null;
  veterinarian: string | null;
  resource: string | null;
  client: Client | null;
};

// Only project validated fields. No guest contacts, booking operations or full phone numbers.
export function appointmentPreview(detail: ClinicAppointmentDetail, canReadPatient: boolean): AppointmentPreview {
  const {clinicId, locationId, appointment, schedule, pet, owner} = detail;
  return {
    clinicId, locationId, appointmentId: appointment.appointmentId, statusCode: appointment.statusCode,
    schedule: {startsAt: schedule.startsAt, endsAt: schedule.endsAt, timezone: schedule.timezone},
    pet: {id: pet.id, displayName: pet.displayName, speciesLabel: pet.speciesLabel},
    service: detail.service?.displayName ?? null,
    veterinarian: detail.veterinarian?.displayName ?? null,
    resource: detail.resource?.displayName ?? null,
    client: canReadPatient && pet.id && detail.subjectKind !== 'GUEST' ? {
      breed: pet.breed,
      ownerName: owner?.displayName ?? null,
      phoneLast4: owner?.phone?.slice(-4) ?? null,
    } : null,
  };
}

const record = (v: unknown): v is Record<string,unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const optional = (v: unknown) => v === null || text(v);

function validPreview(v: unknown, scope: Scope): v is AppointmentPreview {
  if (!record(v) || v.clinicId !== scope.clinicId || v.locationId !== scope.locationId ||
      v.appointmentId !== scope.appointmentId || !text(v.statusCode) || !record(v.pet) ||
      !(v.pet.id === null || text(v.pet.id)) || !text(v.pet.displayName) || !text(v.pet.speciesLabel) ||
      !optional(v.service) || !optional(v.veterinarian) || !optional(v.resource)) return false;
  const {schedule, client} = v;
  if (!record(schedule) || !text(schedule.startsAt) || !text(schedule.endsAt) ||
      !(Date.parse(schedule.endsAt) > Date.parse(schedule.startsAt)) || !text(schedule.timezone)) return false;
  try { new Intl.DateTimeFormat('ru-RU', {timeZone: schedule.timezone}); } catch { return false; }
  return client === null || (v.pet.id !== null && record(client) && optional(client.breed) &&
    optional(client.ownerName) && (client.phoneLast4 === null || (text(client.phoneLast4) && /^[0-9]{4}$/.test(client.phoneLast4))));
}

export async function getAppointmentPreview(scope: Scope, signal: AbortSignal) {
  const {clinicId, locationId, appointmentId} = scope;
  const response = await fetch(
    `/api/clinic/${encodeURIComponent(clinicId)}/locations/${encodeURIComponent(locationId)}/appointments/${encodeURIComponent(appointmentId)}?view=preview`,
    {cache: 'no-store', signal, headers: {Accept: 'application/json'}},
  );
  if (!response.ok) throw new ClinicAppointmentsResponseError('http', response.status);
  const value: unknown = await response.json().catch(() => null);
  if (!validPreview(value, scope)) throw new ClinicAppointmentsResponseError('malformed');
  return value;
}
