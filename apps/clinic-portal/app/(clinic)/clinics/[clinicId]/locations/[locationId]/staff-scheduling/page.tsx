import { StaffSchedulingPanel } from '@/components/schedule/StaffSchedulingPanel';
import { canAccessClinicLocation, getClinicSession } from '@/lib/auth/clinic-session';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ clinicId: string; locationId: string }> };

export default async function StaffSchedulingPage({ params }: Props) {
  const { clinicId, locationId } = await params;
  const session = await getClinicSession();
  const admin = session?.roles.includes('CLINIC_ADMIN') ?? false;
  const physician = session?.roles.includes('CLINIC_VETERINARIAN') ?? false;
  const allowed = session && canAccessClinicLocation(session, clinicId, locationId) && (admin || physician);
  return (
    <main className="mx-auto min-h-screen max-w-5xl space-y-5 px-4 py-6 sm:px-8">
      {allowed ? <StaffSchedulingPanel clinicId={clinicId} locationId={locationId} /> : <p role="alert">Нет доступа к расписанию врачей.</p>}
    </main>
  );
}
