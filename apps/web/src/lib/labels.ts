import type { AppointmentStatus, PrescriptionStatus } from '@medistore/shared';
import type { Tone } from '@/components/ui';

export const APPOINTMENT_STATUS: Record<AppointmentStatus, { label: string; tone: Tone }> = {
  requested: { label: 'Awaiting confirmation', tone: 'caution' },
  confirmed: { label: 'Confirmed', tone: 'ceil' },
  completed: { label: 'Completed', tone: 'ok' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
  no_show: { label: 'Missed', tone: 'allergy' },
};

export const RX_STATUS: Record<PrescriptionStatus, { label: string; tone: Tone }> = {
  active: { label: 'Active', tone: 'ok' },
  completed: { label: 'All fills used', tone: 'neutral' },
  cancelled: { label: 'Stopped', tone: 'neutral' },
  expired: { label: 'Expired', tone: 'caution' },
};

/** Human description of an audit action, written from the patient's side. */
export function describeAction(action: string): string {
  const map: Record<string, string> = {
    'chart.view': 'Opened your chart',
    'chart.break_glass': 'Used emergency access to your chart',
    'records.list': 'Read your health record',
    'record.create': 'Added to your health record',
    'record.amend': 'Corrected an entry in your health record',
    'vitals.list': 'Looked at your vitals',
    'vital.create': 'Recorded a vital sign',
    'prescriptions.list': 'Looked at your medications',
    'prescription.create': 'Prescribed a medication',
    'prescription.cancel': 'Stopped a medication',
    'prescription.view': 'Looked up your prescription',
    'prescription.dispense': 'Dispensed your medication',
    'appointment.book': 'Booked an appointment',
    'appointment.confirmed': 'Confirmed your appointment',
    'appointment.cancelled': 'Cancelled your appointment',
    'appointment.completed': 'Completed your appointment',
    'appointment.no_show': 'Marked an appointment as missed',
    'care_link.create': 'Added a doctor to your care team',
    'care_link.revoke': 'Removed a doctor from your care team',
  };
  return map[action] ?? action.replace(/[._]/g, ' ');
}
