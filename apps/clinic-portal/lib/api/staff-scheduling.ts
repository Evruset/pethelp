export type StaffWorkingDay = {
  weekday: number;
  opensAt: string | null;
  closesAt: string | null;
  active: boolean;
};

export type SchedulingPhysician = {
  staffId: string;
  displayName: string;
  employeeId: string | null;
  version: number;
  days: StaffWorkingDay[];
};

export type StaffScheduleRequest = {
  requestId: string;
  staffId: string;
  kind: 'CONFIRM' | 'CHANGE';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  expectedVersion: number;
  days: StaffWorkingDay[] | null;
  createdAt: string;
};

export type StaffSchedulingSnapshot = {
  clinic: { name: string; address: string; timezone: string };
  role: 'CLINIC_ADMIN' | 'CLINIC_VETERINARIAN';
  staff: SchedulingPhysician[];
  candidates: { employeeId: string }[];
  requests: StaffScheduleRequest[];
};

export type StaffScheduleCommand =
  | { action: 'LINK'; staffId: string; expectedVersion: number; employeeId: string }
  | { action: 'SET_HOURS'; staffId: string; expectedVersion: number; days: StaffWorkingDay[] }
  | { action: 'REQUEST'; kind: 'CONFIRM'; expectedVersion: number }
  | { action: 'REQUEST'; kind: 'CHANGE'; expectedVersion: number; days: StaffWorkingDay[] }
  | { action: 'RESOLVE'; requestId: string; decision: 'APPROVE' | 'REJECT' };
