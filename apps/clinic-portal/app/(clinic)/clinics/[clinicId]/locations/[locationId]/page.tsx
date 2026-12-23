import {isProductSurfaceEnabled, resolveMvpProductScope} from '@/lib/config/mvp-product-scope';
import { notFound } from 'next/navigation';
import { isClinicWorkspaceHomeEnabled,isClinicPatientsRegistryEnabled,isClinicAppointmentsRegistryEnabled } from '@/app/design-system/feature-flags';
import { ClinicWorkspaceHome } from '@/components/workspace-home/ClinicWorkspaceHome';

export default async function ClinicWorkspaceHomePage({ params }: { params: Promise<{ clinicId: string; locationId: string }> }) {
  const { clinicId, locationId } = await params;
  if (!isClinicWorkspaceHomeEnabled()) notFound();
  return <ClinicWorkspaceHome clinicId={clinicId} locationId={locationId} patientsEnabled={isClinicPatientsRegistryEnabled()}
    journal={isClinicAppointmentsRegistryEnabled() ? {
      pilot: resolveMvpProductScope() === 'PILOT_V1',
      alternativeEnabled: isProductSurfaceEnabled('alternative-time'),
      auditEnabled: resolveMvpProductScope() === 'LEGACY_COMPAT',
    } : undefined} />;
}
