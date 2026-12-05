import { useQuery } from '@tanstack/react-query';
import type {
  Appointment,
  AuditEvent,
  Chart,
  ClinicalRecord,
  DoctorDirectoryEntry,
  PatientListItem,
  Prescription,
  Vital,
  VitalType,
} from '@medistore/shared';
import { api, qs } from './api';

export const keys = {
  chart: (id: string) => ['chart', id] as const,
  records: (id: string) => ['records', id] as const,
  vitals: (id: string, type?: VitalType) => ['vitals', id, type ?? 'all'] as const,
  prescriptions: (id: string) => ['prescriptions', id] as const,
  appointments: (when: string) => ['appointments', when] as const,
  accessLog: (id: string) => ['access-log', id] as const,
  doctors: ['doctors'] as const,
  busy: (doctorId: string, from: string) => ['busy', doctorId, from] as const,
  myPatients: (q: string) => ['my-patients', q] as const,
};

export const useChart = (id: string) => useQuery({ queryKey: keys.chart(id), queryFn: () => api.get<Chart>(`/patients/${id}`) });
export const useRecords = (id: string) =>
  useQuery({ queryKey: keys.records(id), queryFn: () => api.get<ClinicalRecord[]>(`/patients/${id}/records`) });
export const useVitals = (id: string, type?: VitalType) =>
  useQuery({ queryKey: keys.vitals(id, type), queryFn: () => api.get<Vital[]>(`/patients/${id}/vitals${qs({ type })}`) });
export const usePrescriptions = (id: string) =>
  useQuery({ queryKey: keys.prescriptions(id), queryFn: () => api.get<Prescription[]>(`/patients/${id}/prescriptions`) });
export const useAppointments = (when: 'upcoming' | 'past' | 'all' = 'upcoming') =>
  useQuery({ queryKey: keys.appointments(when), queryFn: () => api.get<Appointment[]>(`/appointments${qs({ when })}`) });
export const useAccessLog = (id: string) =>
  useQuery({ queryKey: keys.accessLog(id), queryFn: () => api.get<AuditEvent[]>(`/patients/${id}/access-log`) });
export const useDoctors = () => useQuery({ queryKey: keys.doctors, queryFn: () => api.get<DoctorDirectoryEntry[]>('/doctors') });
export const useMyPatients = (q = '') =>
  useQuery({ queryKey: keys.myPatients(q), queryFn: () => api.get<PatientListItem[]>(`/patients${qs({ q })}`) });

export const ACTIVE_RX = (p: Prescription) => p.status === 'active';
