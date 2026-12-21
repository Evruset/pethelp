import {DocumentRestrictionController} from './document-restriction.controller';
import {DocumentRestrictionService} from './document-restriction.service';
import {ClinicalIncidentService} from './clinical-incident.service';
import {ClinicalIncidentController} from './clinical-incident.controller';
import { ClinicalWorkflowController, ClinicalWorkflowTasksController } from './clinical-workflow.controller';
import { ClinicalWorkflowService } from './clinical-workflow.service';
import { GuestBookingController } from '../guest-booking/guest-booking.controller';
import { GuestBookingService } from '../guest-booking/guest-booking.service';
import { Module as NestModule } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RateLimitModule } from '../platform/rate-limit/rate-limit.module';
import { AlternativeSlotExpirationWorker } from './alternative-slot-expiration.worker';
import { AlternativeSlotService } from './alternative-slot.service';
import { BookingController, OwnerBookingCancellationController } from './booking.controller.secure';
import { BookingEventReplayController } from './booking-event-replay.controller';
import { BookingEventReplayService } from './booking-event-replay.service';
import { BookingHoldCreationService } from './booking-hold-creation.service';
import { BookingPolicyResolver } from './booking-policy.resolver';
import { AppointmentLifecycleController } from './appointment-lifecycle.controller';
import { AppointmentLifecycleService } from './appointment-lifecycle.service';
import { BookingHoldReadService } from './booking-hold-read.service';
import { BookingRepository } from './booking.repository';
import { BookingSecurityService } from './booking-security.service';
import { BookingService } from './booking.service';
import { ClinicEmployeeAccessService } from './clinic-employee-access.service';
import { ClinicAppointmentsRegistryController } from './clinic-appointments-registry.controller';
import { ClinicAppointmentsRegistryService } from './clinic-appointments-registry.service';
import { ClinicPatientAssociationLifecycleService } from './clinic-patient-association-lifecycle.service';
import { ClinicPatientDetailController } from './clinic-patient-detail.controller';
import { ClinicPatientDetailService } from './clinic-patient-detail.service';
import { ClinicPatientLocalAliasController } from './clinic-patient-local-alias.controller';
import { ClinicPatientLocalAliasService } from './clinic-patient-local-alias.service';
import { ClinicPatientAdministrativeReferenceController } from './clinic-patient-administrative-reference.controller';
import { ClinicPatientAdministrativeReferenceService } from './clinic-patient-administrative-reference.service';
import { ClinicPatientsRegistryController } from './clinic-patients-registry.controller';
import { ClinicPatientsRegistryService } from './clinic-patients-registry.service';
import { ClinicPortalController } from './clinic-portal.controller';
import { ClinicPortalService } from './clinic-portal.service';
import { ClinicQualityController } from './clinic-quality.controller';
import { ClinicQualityService } from './clinic-quality.service';
import { ClinicQueueController } from './clinic-queue.controller';
import { ClinicQueueService } from './clinic-queue.service';
import { ClinicScheduleController } from './clinic-schedule.controller';
import { ClinicScheduleService } from './clinic-schedule.service';
import { StaffSchedulingController } from './staff-scheduling.controller';
import { StaffSchedulingService } from './staff-scheduling.service';
import { ClinicWorkspaceHomeController } from './clinic-workspace-home.controller';
import { ClinicWorkspaceHomeService } from './clinic-workspace-home.service';
import { ClinicSlaMonitorWorker } from './clinic-sla-monitor.worker';
import { OwnerAlternativeAcceptanceService } from './owner-alternative-acceptance.service';
import { OwnerAlternativeSnapshotController } from './owner-alternative-snapshot.controller';
import { OwnerAlternativeSnapshotService } from './owner-alternative-snapshot.service';
import { VeterinarianVisitReadController } from './veterinarian-visit-read.controller';
import { VeterinarianVisitReadService } from './veterinarian-visit-read.service';
import { ClinicalResultController } from './clinical-result.controller';
import { ClinicalResultService } from './clinical-result.service';
import { AppointmentMedicalSharingService } from './appointment-medical-sharing.service';
import { OwnerAppointmentMedicalSharingController, ClinicAppointmentMedicalSharingController } from './appointment-medical-sharing.controller';

@NestModule({
  imports: [AuthModule, RateLimitModule],
  controllers: [DocumentRestrictionController,ClinicalIncidentController,ClinicalWorkflowController,ClinicalWorkflowTasksController,GuestBookingController,OwnerAppointmentMedicalSharingController, ClinicAppointmentMedicalSharingController, ClinicalResultController, BookingController, OwnerBookingCancellationController, AppointmentLifecycleController, ClinicPortalController, ClinicAppointmentsRegistryController, ClinicPatientsRegistryController, ClinicPatientDetailController, ClinicPatientLocalAliasController, ClinicPatientAdministrativeReferenceController, ClinicQualityController, ClinicQueueController, ClinicScheduleController, StaffSchedulingController, ClinicWorkspaceHomeController, OwnerAlternativeSnapshotController, BookingEventReplayController, VeterinarianVisitReadController],
  providers: [DocumentRestrictionService,ClinicalIncidentService,ClinicalWorkflowService,GuestBookingService,AppointmentMedicalSharingService, ClinicalResultService, BookingRepository, BookingPolicyResolver, AppointmentLifecycleService, BookingService, BookingHoldCreationService, BookingHoldReadService, BookingSecurityService, ClinicEmployeeAccessService, ClinicAppointmentsRegistryService, ClinicPatientsRegistryService, ClinicPatientDetailService, ClinicPatientLocalAliasService, ClinicPatientAdministrativeReferenceService, ClinicPatientAssociationLifecycleService, ClinicPortalService, ClinicQualityService, ClinicQueueService, ClinicScheduleService, StaffSchedulingService, ClinicWorkspaceHomeService, ClinicSlaMonitorWorker, AlternativeSlotService, AlternativeSlotExpirationWorker, OwnerAlternativeSnapshotService, OwnerAlternativeAcceptanceService, BookingEventReplayService, VeterinarianVisitReadService],
  exports: [BookingService, ClinicPortalService, AlternativeSlotService, ClinicQueueService, ClinicQualityService, ClinicScheduleService, OwnerAlternativeSnapshotService, BookingEventReplayService, ClinicPatientAssociationLifecycleService],
})
export class BookingCoreModule {}
