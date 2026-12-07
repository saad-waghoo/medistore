import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { CLINIC_HOURS, SLOT_MINUTES, type Appointment, type DoctorDirectoryEntry, type TriageResult } from '@medistore/shared';
import { ApiError, api, qs } from '@/lib/api';
import { fmtTime } from '@/lib/format';
import { keys } from '@/lib/queries';
import { Avatar, Badge, Button, Dialog, Field, FormError, Textarea } from './ui';
import { TriagePanel } from './ai';
import { useToast } from './toast';

const DAYS_SHOWN = 14;

/** Next N weekdays starting tomorrow, in the viewer's own time zone. */
function upcomingDays() {
  const days: Date[] = [];
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  while (days.length < DAYS_SHOWN) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) days.push(new Date(d));
  }
  return days;
}

function slotsFor(day: Date) {
  const out: Date[] = [];
  for (let m = CLINIC_HOURS.open * 60; m < CLINIC_HOURS.close * 60; m += SLOT_MINUTES) {
    const s = new Date(day);
    s.setHours(Math.floor(m / 60), m % 60, 0, 0);
    out.push(s);
  }
  return out;
}

export function BookingDialog({
  open,
  onClose,
  doctors,
  fixedDoctorId,
  patientId,
}: {
  open: boolean;
  onClose: () => void;
  doctors: DoctorDirectoryEntry[];
  /** Doctors booking for a patient can only book into their own diary. */
  fixedDoctorId?: string;
  patientId?: string;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const days = useMemo(upcomingDays, []);
  const [doctorId, setDoctorId] = useState(fixedDoctorId ?? '');
  const [day, setDay] = useState(days[0]!);
  const [slot, setSlot] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [suggested, setSuggested] = useState<Set<string>>(new Set());

  const applyTriage = (r: TriageResult) => {
    if (r.redFlags.length) {
      // An emergency replaces any earlier suggestion: nothing should look like a recommended booking.
      if (doctorId && suggested.has(doctorId)) {
        setDoctorId('');
        setSlot(null);
      }
      setSuggested(new Set());
      return;
    }
    const ids = r.doctors.filter((d) => d.specialty === r.recommended).map((d) => d.id);
    setSuggested(new Set(ids));
    if (ids[0]) {
      setDoctorId(ids[0]);
      setSlot(null);
    }
  };
  // Suggested doctors first; otherwise keep the directory order.
  const sortedDoctors = [...doctors].sort((a, b) => Number(suggested.has(b.id)) - Number(suggested.has(a.id)));

  const from = days[0]!.toISOString();
  const to = new Date(days[days.length - 1]!.getTime() + 86_400_000).toISOString();
  const busy = useQuery({
    queryKey: keys.busy(doctorId, from),
    queryFn: () => api.get<string[]>(`/doctors/${doctorId}/busy${qs({ from, to })}`),
    enabled: open && Boolean(doctorId),
  });
  const taken = new Set((busy.data ?? []).map((iso) => new Date(iso).getTime()));

  const book = useMutation({
    mutationFn: () =>
      api.post<Appointment>('/appointments', { doctorId, startsAt: slot, reason, ...(patientId ? { patientId } : {}) }),
    onSuccess: (a) => {
      qc.invalidateQueries({ queryKey: ['appointments'] });
      qc.invalidateQueries({ queryKey: ['busy'] });
      toast(`Booked with ${a.doctor.name} at ${fmtTime(a.startsAt)}`);
      setSlot(null);
      setReason('');
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setErrors(err.fields);
        setFormError(Object.keys(err.fields).length ? null : err.message);
        if (err.status === 409) busy.refetch();
      } else setFormError('Could not reach MediStore. Try again.');
    },
  });

  const submit = () => {
    const next: Record<string, string> = {};
    if (!doctorId) next.doctorId = 'Choose a doctor';
    if (!slot) next.startsAt = 'Choose a time';
    if (reason.trim().length < 3) next.reason = 'Tell the doctor what the visit is for';
    setErrors(next);
    setFormError(null);
    if (!Object.keys(next).length) book.mutate();
  };

  return (
    <Dialog open={open} onClose={onClose} title="Book a visit" width="max-w-2xl" description="Visits are 30 minutes. Times are shown in your time zone.">
      <div className="flex flex-col gap-6">
        <FormError message={formError} />
        {!fixedDoctorId && <TriagePanel onSuggest={applyTriage} />}
        {!fixedDoctorId && (
          <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-medium">Doctor</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {sortedDoctors.map((d) => (
                <label
                  key={d.id}
                  className={clsx(
                    'flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ceil-700',
                    doctorId === d.id ? 'border-ceil-600 bg-ceil-50' : 'border-rule-strong hover:border-ink-faint',
                  )}
                >
                  <input
                    type="radio"
                    name="doctor"
                    value={d.id}
                    checked={doctorId === d.id}
                    onChange={() => {
                      setDoctorId(d.id);
                      setSlot(null);
                    }}
                    className="sr-only"
                  />
                  <Avatar name={d.name} />
                  <span className="min-w-0">
                    <span className="block font-semibold">{d.name}</span>
                    <span className="block text-sm text-ink-soft">{d.specialty}</span>
                  </span>
                  {suggested.has(d.id) && (
                    <Badge tone="ceil" className="ml-auto">
                      Suggested
                    </Badge>
                  )}
                </label>
              ))}
            </div>
            {errors.doctorId && <p className="mt-1 text-xs font-medium text-allergy-700">{errors.doctorId}</p>}
          </fieldset>
        )}

        <fieldset disabled={!doctorId} className="min-w-0 disabled:opacity-50">
          <legend className="mb-2 text-sm font-medium">Day</legend>
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {days.map((d) => {
              const selected = d.getTime() === day.getTime();
              return (
                <button
                  key={d.toISOString()}
                  type="button"
                  onClick={() => {
                    setDay(d);
                    setSlot(null);
                  }}
                  aria-pressed={selected}
                  className={clsx(
                    'flex w-14 shrink-0 flex-col items-center rounded-xl border py-2 text-sm',
                    selected ? 'border-ceil-500 bg-ceil-500 text-ink' : 'border-rule-strong hover:bg-ceil-50',
                  )}
                >
                  <span className={clsx('text-xs', selected ? 'text-white/80' : 'text-ink-faint')}>
                    {d.toLocaleDateString(undefined, { weekday: 'short' })}
                  </span>
                  <span className="text-lg font-semibold">{d.getDate()}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset disabled={!doctorId} className="min-w-0 disabled:opacity-50">
          <legend className="mb-2 text-sm font-medium">Time</legend>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
            {slotsFor(day).map((s) => {
              const iso = s.toISOString();
              const unavailable = taken.has(s.getTime()) || s.getTime() < Date.now();
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={unavailable}
                  onClick={() => setSlot(iso)}
                  aria-pressed={slot === iso}
                  className={clsx(
                    'rounded-lg border py-2 text-sm font-medium',
                    unavailable && 'cursor-not-allowed border-transparent bg-paper text-ink-faint line-through',
                    !unavailable && slot === iso && 'border-ceil-500 bg-ceil-500 text-ink',
                    !unavailable && slot !== iso && 'border-rule-strong hover:bg-ceil-50',
                  )}
                >
                  {fmtTime(iso)}
                </button>
              );
            })}
          </div>
          {errors.startsAt && <p className="mt-1 text-xs font-medium text-allergy-700">{errors.startsAt}</p>}
        </fieldset>

        <Field label="What’s the visit for?" error={errors.reason}>
          {(p) => <Textarea {...p} value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-20" maxLength={300} />}
        </Field>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} busy={book.isPending}>
            {patientId ? 'Book appointment' : 'Request appointment'}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
