import { VeterinarianVisitWorkspace } from '@/components/veterinarian/VeterinarianVisitWorkspace';
import { canAccessClinicLocation, getClinicSession } from '@/lib/auth/clinic-session';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ clinicId: string; locationId: string }> };

export default async function VeterinarianVisitsPage({ params }: Props) {
  const { clinicId, locationId } = await params;
  const session = await getClinicSession();
  if (!session) return <Unavailable />;
  const scheduleHref = session.roles.includes('CLINIC_VETERINARIAN') && canAccessClinicLocation(session, clinicId, locationId)
    ? `/clinics/${clinicId}/locations/${locationId}/staff-scheduling`
    : undefined;
  return <VeterinarianVisitWorkspace clinicId={clinicId} locationId={locationId} scheduleHref={scheduleHref} />;
}

function Unavailable() { return <main className="min-h-screen px-4 py-6 sm:px-8"><section className="mx-auto max-w-3xl rounded-lg border border-slate-200 bg-white p-6"><h1 className="text-2xl font-semibold text-slate-950">Раздел недоступен</h1></section></main>; }
