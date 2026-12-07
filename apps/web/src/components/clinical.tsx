import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { History, Plus } from 'lucide-react';
import {
  RECORD_KIND_LABELS,
  VITAL_META,
  VITAL_TYPES,
  createVitalSchema,
  type ClinicalRecord,
  type Prescription,
  type Vital,
  type VitalType,
} from '@medistore/shared';
import { api } from '@/lib/api';
import { fmtDate, fmtDateTime, plural } from '@/lib/format';
import { formValues, useZodForm } from '@/lib/form';
import { keys, useVitals } from '@/lib/queries';
import { RX_STATUS } from '@/lib/labels';
import { Badge, Button, Code, Dialog, Empty, ErrorNote, Field, FormError, Input, Loading } from './ui';
import { useToast } from './toast';
import { VitalsChart, formatVital } from './VitalsChart';

/* ---------- Health record timeline ---------- */

export function RecordTimeline({
  records,
  onAmend,
  canAmend,
}: {
  records: ClinicalRecord[];
  onAmend?: (r: ClinicalRecord) => void;
  canAmend?: (r: ClinicalRecord) => boolean;
}) {
  if (!records.length) return <Empty title="Nothing in the health record yet">Notes, results and diagnoses appear here as clinicians add them.</Empty>;
  return (
    <ol className="relative">
      {records.map((r) => (
        <RecordEntry key={r.id} record={r} onAmend={onAmend && canAmend?.(r) ? () => onAmend(r) : undefined} />
      ))}
    </ol>
  );
}

function RecordEntry({ record: r, onAmend }: { record: ClinicalRecord; onAmend?: () => void }) {
  const [history, setHistory] = useState(false);
  return (
    <li className="grid gap-x-6 border-b border-rule py-5 last:border-0 sm:grid-cols-[8rem_1fr]">
      <time dateTime={r.occurredAt} className="text-sm font-medium text-ink-soft">
        {fmtDate(r.occurredAt)}
      </time>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={r.kind === 'diagnosis' ? 'ceil' : 'neutral'}>{RECORD_KIND_LABELS[r.kind]}</Badge>
          {r.code && <Code>{r.code}</Code>}
          {r.amendments.length > 0 && <Badge tone="caution">Amended</Badge>}
        </div>
        <h3 className="mt-2 text-base font-semibold">{r.title}</h3>
        <p className="mt-1 max-w-prose whitespace-pre-line text-ink-soft">{r.body}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-faint">
          <span>Written by {r.author.name}</span>
          {r.amendments.length > 0 && (
            <button onClick={() => setHistory((h) => !h)} className="inline-flex items-center gap-1 font-medium text-ceil-700" aria-expanded={history}>
              <History className="h-3.5 w-3.5" aria-hidden />
              {history ? 'Hide history' : `Show history (${plural(r.amendments.length, 'change')})`}
            </button>
          )}
          {onAmend && (
            <button onClick={onAmend} className="font-medium text-ceil-700">
              Amend
            </button>
          )}
        </div>
        {history && (
          <ol className="mt-3 space-y-3 border-l-2 border-caution-500 pl-4 text-sm">
            {[...r.amendments].reverse().map((a, i) => (
              <li key={i}>
                <p className="text-xs text-ink-faint">
                  Amended {fmtDateTime(a.amendedAt)} by {a.amendedBy.name}. Reason: {a.reason}
                </p>
              </li>
            ))}
            <li>
              <p className="text-xs text-ink-faint">As first written</p>
              <p className="mt-1 whitespace-pre-line text-ink-soft line-through decoration-ink-faint/60">{r.originalBody}</p>
            </li>
          </ol>
        )}
      </div>
    </li>
  );
}

/* ---------- Medications ---------- */

export function FillsMeter({ rx }: { rx: Prescription }) {
  const total = rx.refills + 1;
  const used = total - rx.fillsRemaining;
  return (
    <div className="flex items-center gap-2" aria-label={`${rx.fillsRemaining} of ${total} fills left`}>
      <span className="flex gap-0.5" aria-hidden>
        {Array.from({ length: Math.min(total, 12) }, (_, i) => (
          <span key={i} className={clsx('h-3 w-1.5 rounded-sm', i < used ? 'bg-rule-strong' : 'bg-ok-600')} />
        ))}
      </span>
      <span className="whitespace-nowrap text-sm text-ink-soft">
        {rx.fillsRemaining} of {total} left
      </span>
    </div>
  );
}

export function PrescriptionTable({
  items,
  action,
  showPatient,
}: {
  items: Prescription[];
  action?: (rx: Prescription) => React.ReactNode;
  showPatient?: boolean;
}) {
  if (!items.length) return <Empty title="No medications">Prescriptions appear here once a doctor writes them.</Empty>;
  return (
    <div className="relative overflow-x-auto">
      <table className="table-ruled min-w-[44rem]">
        <thead>
          <tr>
            <th>Medication</th>
            {showPatient && <th>Patient</th>}
            <th>Directions</th>
            <th>Fills</th>
            <th>Status</th>
            {action && <th><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody>
          {items.map((rx) => (
            <tr key={rx.id}>
              <td className="min-w-48">
                <p className="font-semibold">
                  {rx.medication.name} <span className="font-normal">{rx.medication.strength}</span>
                </p>
                <p className="text-xs text-ink-faint">
                  <Code>{rx.rxNumber}</Code> <span className="capitalize">{rx.medication.form}</span>, {rx.prescriber.name}
                </p>
                {rx.allergyOverride && (
                  <Badge tone="allergy" className="mt-1">
                    Allergy warning overridden
                  </Badge>
                )}
              </td>
              {showPatient && <td>{rx.patient.name}</td>}
              <td className="max-w-xs text-sm text-ink-soft">
                {rx.sig}
                <span className="block text-xs text-ink-faint">Qty {rx.quantity} per fill</span>
              </td>
              <td>{rx.status === 'active' ? <FillsMeter rx={rx} /> : <span className="text-sm text-ink-faint">—</span>}</td>
              <td>
                <Badge tone={RX_STATUS[rx.status].tone}>{RX_STATUS[rx.status].label}</Badge>
                {rx.cancelReason && <p className="mt-1 max-w-[14rem] text-xs text-ink-faint">{rx.cancelReason}</p>}
                {rx.status === 'active' && <p className="mt-1 text-xs text-ink-faint">Valid to {fmtDate(rx.expiresAt)}</p>}
              </td>
              {action && <td className="text-right">{action(rx)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Vitals ---------- */

export function VitalsPanel({
  patientId,
  types = VITAL_TYPES,
  canLog,
}: {
  patientId: string;
  types?: readonly VitalType[];
  canLog?: boolean;
}) {
  const { data, isLoading, error } = useVitals(patientId);
  const available = types.filter((t) => data?.some((v) => v.type === t));
  const [selected, setSelected] = useState<VitalType | null>(null);
  const [logging, setLogging] = useState(false);
  const active = selected ?? available[0] ?? types[0]!;

  if (isLoading) return <Loading label="Loading vitals" />;
  if (error) return <ErrorNote error={error} />;

  const series = (data ?? []).filter((v) => v.type === active);
  const latest = series[series.length - 1];
  const tabs = Array.from(new Set([...available, ...(canLog ? types : [])]));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Vital sign" className="flex flex-wrap gap-1 rounded-lg bg-paper p-1 ring-1 ring-inset ring-rule">
          {tabs.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={t === active}
              onClick={() => setSelected(t)}
              className={clsx(
                'rounded-md px-3 py-1.5 text-sm font-medium',
                t === active ? 'bg-surface text-ink shadow-lift' : 'text-ink-soft hover:text-ink',
              )}
            >
              {VITAL_META[t].label}
            </button>
          ))}
        </div>
        {canLog && (
          <Button variant="secondary" size="sm" onClick={() => setLogging(true)}>
            <Plus className="h-4 w-4" aria-hidden /> Log a reading
          </Button>
        )}
      </div>

      {latest && (
        <p className="mb-3">
          <span className="text-3xl font-medium tracking-[-0.02em]">{formatVital(latest)}</span>{' '}
          <span className="text-ink-soft">{VITAL_META[active].unit}</span>
          <span className="ml-3 text-sm text-ink-faint">latest, {fmtDate(latest.measuredAt)}</span>
        </p>
      )}
      <VitalsChart type={active} data={series} />
      {canLog && <LogVitalDialog open={logging} onClose={() => setLogging(false)} patientId={patientId} initialType={active} />}
    </div>
  );
}

export function LogVitalDialog({
  open,
  onClose,
  patientId,
  initialType,
}: {
  open: boolean;
  onClose: () => void;
  patientId: string;
  initialType: VitalType;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const form = useRef<HTMLFormElement>(null);
  const [type, setType] = useState<VitalType>(initialType);
  const mutation = useMutation({
    mutationFn: (body: unknown) => api.post<Vital>(`/patients/${patientId}/vitals`, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vitals', patientId] });
      toast('Reading saved');
      onClose();
    },
  });
  const { errors, formError, submitting, submitWith } = useZodForm(createVitalSchema, (d) => mutation.mutateAsync(d));
  const meta = VITAL_META[type];

  return (
    <Dialog open={open} onClose={onClose} title="Log a reading" description="Readings outside a plausible range are rejected as likely typos.">
      <form
        ref={form}
        noValidate
        className="flex flex-col gap-4"
        onSubmit={submitWith(() => {
          const v = formValues(form.current!);
          return { ...v, value2: v.value2 === '' ? undefined : v.value2, measuredAt: v.measuredAt || undefined };
        })}
      >
        <FormError message={formError} />
        <Field label="Measurement" error={errors.type}>
          {(p) => (
            <select
              {...p}
              name="type"
              value={type}
              onChange={(e) => setType(e.target.value as VitalType)}
              className="h-11 w-full rounded-lg border border-rule-strong bg-surface px-3"
            >
              {VITAL_TYPES.map((t) => (
                <option key={t} value={t}>
                  {VITAL_META[t].label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label={type === 'blood_pressure' ? 'Systolic (top)' : `Value (${meta.unit})`} error={errors.value}>
            {(p) => <Input {...p} name="value" inputMode="decimal" />}
          </Field>
          {type === 'blood_pressure' && (
            <Field label="Diastolic (bottom)" error={errors.value2}>
              {(p) => <Input {...p} name="value2" inputMode="decimal" />}
            </Field>
          )}
        </div>
        <Field label="When" error={errors.measuredAt} hint="Leave empty for now.">
          {(p) => <Input {...p} name="measuredAt" type="datetime-local" />}
        </Field>
        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" busy={submitting}>
            Save reading
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export { keys };
