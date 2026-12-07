import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { clsx } from 'clsx';
import type { Appointment, AppointmentStatus } from '@medistore/shared';
import { APPOINTMENT_TRANSITIONS } from '@medistore/shared';
import { ApiError, api } from '@/lib/api';
import { fmtDay, fmtTime } from '@/lib/format';
import { APPOINTMENT_STATUS } from '@/lib/labels';
import { Badge, Button, Dialog, Empty, Field, FormError, Textarea } from './ui';
import { useToast } from './toast';

type Perspective = 'patient' | 'doctor' | 'admin';

const ACTION_LABEL: Partial<Record<AppointmentStatus, string>> = {
  confirmed: 'Confirm',
  completed: 'Mark seen',
  no_show: 'Mark missed',
};

export function AppointmentList({
  items,
  perspective,
  emptyTitle = 'No appointments',
  emptyText,
  onOpenPatient,
  timeline = false,
}: {
  /** Draw the day as a rail with a marker on the next appointment. */
  timeline?: boolean;
  items: Appointment[];
  perspective: Perspective;
  emptyTitle?: string;
  emptyText?: string;
  onOpenPatient?: (id: string) => void;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const [cancelling, setCancelling] = useState<Appointment | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const update = useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: AppointmentStatus; reason?: string }) =>
      api.patch<Appointment>(`/appointments/${id}/status`, { status, reason }),
    onSuccess: (a) => {
      qc.invalidateQueries({ queryKey: ['appointments'] });
      toast(`Appointment ${APPOINTMENT_STATUS[a.status].label.toLowerCase()}`);
      setCancelling(null);
      setReason('');
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Could not update the appointment'),
  });

  if (!items.length) return <Empty title={emptyTitle}>{emptyText}</Empty>;
  const nextId = items.find((a) => new Date(a.endsAt).getTime() > Date.now() && a.status !== 'cancelled')?.id;

  // Group by day: appointments are read as a diary.
  const groups = new Map<string, Appointment[]>();
  for (const a of items) {
    const k = new Date(a.startsAt).toDateString();
    groups.set(k, [...(groups.get(k) ?? []), a]);
  }

  return (
    <>
      <FormError message={cancelling ? null : error} />
      <div className="flex flex-col gap-8">
        {[...groups.values()].map((day) => (
          <section key={day[0]!.startsAt}>
            <h3 className="mb-1 text-sm font-semibold text-ink-soft">{fmtDay(day[0]!.startsAt)}</h3>
            <ul className={clsx('relative', timeline ? 'pl-8' : 'divide-y divide-rule border-t border-rule')}>
              {timeline && <span aria-hidden className="absolute bottom-3 left-[7px] top-3 w-0.5 bg-ceil-100" />}
              {day.map((a) => {
                const isNext = timeline && a.id === nextId;
                const status = APPOINTMENT_STATUS[a.status];
                const started = new Date(a.startsAt).getTime() <= Date.now();
                const next = APPOINTMENT_TRANSITIONS[a.status].filter((s) => {
                  if (s === 'cancelled') return !started;
                  if (perspective !== 'doctor') return false;
                  if (s === 'completed' || s === 'no_show') return started;
                  return true;
                });
                return (
                  <li
                    key={a.id}
                    className={clsx(
                      'relative grid gap-3 sm:grid-cols-[5.5rem_1fr_auto] sm:items-center',
                      timeline ? 'mb-2 rounded-xl px-4 py-4' : 'py-4',
                      timeline && (isNext ? 'bg-surface shadow-card ring-1 ring-ceil-200' : 'bg-surface/60 ring-1 ring-rule'),
                    )}
                  >
                    {timeline && (
                      <span
                        aria-hidden
                        className={clsx(
                          'absolute -left-[31px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full ring-4 ring-paper',
                          isNext ? 'bg-ceil-600' : started ? 'bg-rule-strong' : 'bg-ceil-200',
                        )}
                      />
                    )}
                    <p className="text-lg font-semibold tabular-nums">
                      {fmtTime(a.startsAt)}
                      {isNext && <span className="block text-xs font-medium text-ceil-700">Next up</span>}
                    </p>
                    <div className="min-w-0">
                      <p className="font-semibold">
                        {perspective === 'patient' ? (
                          <>
                            {a.doctor.name}
                            {a.doctor.specialty && <span className="font-normal text-ink-soft">, {a.doctor.specialty}</span>}
                          </>
                        ) : onOpenPatient ? (
                          <button className="text-left underline-offset-4 hover:underline" onClick={() => onOpenPatient(a.patient.id)}>
                            {a.patient.name}
                          </button>
                        ) : (
                          a.patient.name
                        )}
                        {perspective === 'admin' && <span className="font-normal text-ink-soft"> with {a.doctor.name}</span>}
                      </p>
                      <p className="text-sm text-ink-soft">{a.reason}</p>
                      {a.cancelReason && <p className="text-xs text-ink-faint">Cancelled: {a.cancelReason}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <Badge tone={status.tone}>{status.label}</Badge>
                      {next
                        .filter((s) => s !== 'cancelled')
                        .map((s) => (
                          <Button
                            key={s}
                            size="sm"
                            variant={s === 'confirmed' || s === 'completed' ? 'primary' : 'secondary'}
                            busy={update.isPending && update.variables?.id === a.id && update.variables.status === s}
                            onClick={() => update.mutate({ id: a.id, status: s })}
                          >
                            {ACTION_LABEL[s]}
                          </Button>
                        ))}
                      {next.includes('cancelled') && (
                        <Button size="sm" variant="ghost" onClick={() => { setError(null); setCancelling(a); }}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <Dialog
        open={Boolean(cancelling)}
        onClose={() => setCancelling(null)}
        title="Cancel this appointment?"
        description={cancelling ? `${fmtDay(cancelling.startsAt)} at ${fmtTime(cancelling.startsAt)}. The slot opens up for someone else.` : ''}
      >
        <div className="flex flex-col gap-4">
          <FormError message={error} />
          <Field label="Reason" hint="Shared with the other side of the appointment.">
            {(p) => <Textarea {...p} value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-20" />}
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCancelling(null)}>
              Keep appointment
            </Button>
            <Button
              variant="danger"
              disabled={reason.trim().length < 3}
              busy={update.isPending}
              onClick={() => cancelling && update.mutate({ id: cancelling.id, status: 'cancelled', reason })}
            >
              Cancel appointment
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
