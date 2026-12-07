import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { ArrowLeft, CalendarPlus, FilePlus2, Pill, TriangleAlert } from 'lucide-react';
import {
  RECORD_KINDS,
  RECORD_KIND_LABELS,
  amendRecordSchema,
  cancelPrescriptionSchema,
  createPrescriptionSchema,
  createRecordSchema,
  findAllergyMatches,
  type AllergyMatch,
  type Allergy,
  type ClinicalRecord,
  type Prescription,
} from '@medistore/shared';
import { ApiError, api } from '@/lib/api';
import { useMe } from '@/lib/auth';
import { useZodForm } from '@/lib/form';
import { fmtDate, plural } from '@/lib/format';
import { useChart, usePrescriptions, useRecords } from '@/lib/queries';
import { Button, Dialog, ErrorNote, Field, FormError, Input, Loading, Section, Select, Textarea } from '@/components/ui';
import { Wristband } from '@/components/Wristband';
import { PrescriptionTable, RecordTimeline, VitalsPanel } from '@/components/clinical';
import { BookingDialog } from '@/components/BookingDialog';
import { ChartSummaryCard, OcrFields, PhotoScan } from '@/components/ai';
import type { OcrPrescription } from '@medistore/shared';
import { useToast } from '@/components/toast';

type Tab = 'summary' | 'record' | 'medications' | 'vitals';

export default function Chart() {
  const { patientId = '' } = useParams();
  const me = useMe();
  const chart = useChart(patientId);
  const records = useRecords(patientId);
  const rx = usePrescriptions(patientId);
  const [tab, setTab] = useState<Tab>('summary');
  const [dialog, setDialog] = useState<'note' | 'rx' | 'book' | null>(null);
  const [amending, setAmending] = useState<ClinicalRecord | null>(null);
  const [cancelling, setCancelling] = useState<Prescription | null>(null);

  if (chart.isLoading) return <Loading label="Opening chart" />;
  if (chart.error) {
    return (
      <div className="max-w-prose">
        <h1 className="text-2xl">This chart isn’t available to you</h1>
        <p className="mt-2 text-ink-soft">
          You can only open charts for patients on your care team. If this is an emergency, use emergency access from your patient list.
        </p>
        <Link to="/doctor/patients" className="mt-4 inline-block font-medium text-ceil-700 underline">
          Back to my patients
        </Link>
      </div>
    );
  }

  const { patient: p, access, counts } = chart.data!;
  const emergency = access.source === 'break_glass' ? access.expiresAt : null;
  const active = rx.data?.filter((r) => r.status === 'active') ?? [];

  const tabs: { id: Tab; label: string }[] = [
    { id: 'summary', label: 'Summary' },
    { id: 'record', label: `Health record (${counts.records})` },
    { id: 'medications', label: `Medications (${counts.activePrescriptions})` },
    { id: 'vitals', label: 'Vitals' },
  ];

  return (
    <>
      <Link to="/doctor/patients" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> My patients
      </Link>
      <Wristband
        id={p.id}
        name={p.name}
        dateOfBirth={p.dateOfBirth}
        sex={p.sex}
        bloodType={p.bloodType}
        allergies={p.allergies}
        emergencyUntil={emergency}
        className="mb-6"
      />

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-rule">
        <nav role="tablist" aria-label="Chart sections" className="-mb-px flex gap-1 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={clsx(
                'whitespace-nowrap border-b-[3px] px-3 py-3 text-sm font-medium',
                tab === t.id ? 'border-ceil-600 text-ink' : 'border-transparent text-ink-soft hover:text-ink',
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="flex flex-wrap gap-2 pb-3">
          <Button size="sm" variant="secondary" onClick={() => setDialog('note')}>
            <FilePlus2 className="h-4 w-4" aria-hidden /> Add to record
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setDialog('rx')}>
            <Pill className="h-4 w-4" aria-hidden /> Prescribe
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setDialog('book')}>
            <CalendarPlus className="h-4 w-4" aria-hidden /> Book follow-up
          </Button>
        </div>
      </div>

      {tab === 'summary' && <ChartSummaryCard patientId={patientId} />}
      {tab === 'summary' && (
        <div className="grid gap-x-12 lg:grid-cols-2 [&>*]:min-w-0">
          <div>
            <Section title="Problems">
              {p.conditions.length ? (
                <ul className="divide-y divide-rule">
                  {p.conditions.map((c) => (
                    <li key={c} className="py-2.5 font-medium">
                      {c}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-2 text-ink-soft">None recorded.</p>
              )}
            </Section>
            <Section title="Allergies">
              {p.allergies.length ? (
                <ul className="divide-y divide-rule">
                  {p.allergies.map((a) => (
                    <li key={a.substance} className="flex items-baseline justify-between gap-4 py-2.5">
                      <span className="font-medium">{a.substance}</span>
                      <span className={clsx('text-sm', a.severity === 'severe' ? 'font-semibold text-allergy-700' : 'text-ink-soft')}>
                        {a.reaction || 'Reaction not recorded'}, {a.severity}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-2 text-ink-soft">No known allergies.</p>
              )}
            </Section>
            <Section title="Contact">
              <dl className="grid grid-cols-[8rem_1fr] gap-y-2 py-2 text-sm">
                <dt className="text-ink-faint">Phone</dt>
                <dd>{p.phone || '—'}</dd>
                <dt className="text-ink-faint">Address</dt>
                <dd>{p.address || '—'}</dd>
                <dt className="text-ink-faint">Emergency</dt>
                <dd>
                  {p.emergencyContact.name
                    ? `${p.emergencyContact.name} (${p.emergencyContact.relationship}), ${p.emergencyContact.phone}`
                    : '—'}
                </dd>
              </dl>
            </Section>
          </div>
          <div>
            <Section title="Active medications">
              {active.length ? (
                <ul className="divide-y divide-rule">
                  {active.map((r) => (
                    <li key={r.id} className="py-2.5">
                      <p className="font-medium">
                        {r.medication.name} {r.medication.strength}
                      </p>
                      <p className="text-sm text-ink-soft">{r.sig}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-2 text-ink-soft">None.</p>
              )}
            </Section>
            <Section title="Latest in the record">
              <ul className="divide-y divide-rule">
                {(records.data ?? []).slice(0, 5).map((r) => (
                  <li key={r.id} className="py-2.5">
                    <p className="font-medium">{r.title}</p>
                    <p className="text-sm text-ink-faint">
                      {fmtDate(r.occurredAt)}, {r.author.name}
                    </p>
                  </li>
                ))}
              </ul>
            </Section>
          </div>
        </div>
      )}

      {tab === 'record' &&
        (records.isLoading ? (
          <Loading />
        ) : (
          <RecordTimeline records={records.data ?? []} canAmend={(r) => r.author.id === me.id} onAmend={setAmending} />
        ))}

      {tab === 'medications' && (
        <PrescriptionTable
          items={rx.data ?? []}
          action={(r) =>
            r.status === 'active' && r.prescriber.id === me.id ? (
              <Button size="sm" variant="ghost" onClick={() => setCancelling(r)}>
                Stop
              </Button>
            ) : null
          }
        />
      )}

      {tab === 'vitals' && <VitalsPanel patientId={patientId} canLog />}

      <RecordDialog open={dialog === 'note'} onClose={() => setDialog(null)} patientId={patientId} />
      <PrescribeDialog open={dialog === 'rx'} onClose={() => setDialog(null)} patientId={patientId} patientName={p.name} allergies={p.allergies} />
      <BookingDialog
        open={dialog === 'book'}
        onClose={() => setDialog(null)}
        doctors={[{ id: me.id, name: me.name, specialty: me.staff?.specialty ?? '' }]}
        fixedDoctorId={me.id}
        patientId={patientId}
      />
      {amending && <AmendDialog record={amending} patientId={patientId} onClose={() => setAmending(null)} />}
      {cancelling && <StopDialog rx={cancelling} patientId={patientId} onClose={() => setCancelling(null)} />}
    </>
  );
}

function useInvalidateChart(patientId: string) {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['chart', patientId] });
    qc.invalidateQueries({ queryKey: ['records', patientId] });
    qc.invalidateQueries({ queryKey: ['prescriptions', patientId] });
  };
}

function RecordDialog({ open, onClose, patientId }: { open: boolean; onClose: () => void; patientId: string }) {
  const invalidate = useInvalidateChart(patientId);
  const toast = useToast();
  const [v, setV] = useState({ kind: 'visit_note', title: '', body: '', code: '', occurredAt: '' });
  const { errors, formError, submitting, submitWith } = useZodForm(createRecordSchema, async (data) => {
    await api.post(`/patients/${patientId}/records`, data);
    invalidate();
    toast('Added to the health record');
    setV({ kind: 'visit_note', title: '', body: '', code: '', occurredAt: '' });
    onClose();
  });

  return (
    <Dialog open={open} onClose={onClose} title="Add to the health record" width="max-w-2xl" description="Entries can’t be edited later, only amended with a reason. The patient can read what you write.">
      <form
        noValidate
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={submitWith(() => ({ ...v, occurredAt: v.occurredAt || undefined }))}
      >
        <div className="sm:col-span-2">
          <FormError message={formError} />
        </div>
        <Field label="Type" error={errors.kind}>
          {(p) => (
            <Select {...p} value={v.kind} onChange={(e) => setV({ ...v, kind: e.target.value })}>
              {RECORD_KINDS.map((k) => (
                <option key={k} value={k}>
                  {RECORD_KIND_LABELS[k]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="ICD-10 code" error={errors.code} hint="Optional, e.g. J45.20">
          {(p) => <Input {...p} value={v.code} onChange={(e) => setV({ ...v, code: e.target.value })} autoComplete="off" spellCheck={false} className="font-mono uppercase" />}
        </Field>
        <Field label="Title" error={errors.title} className="sm:col-span-2">
          {(p) => <Input {...p} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />}
        </Field>
        <Field label="Detail" error={errors.body} className="sm:col-span-2">
          {(p) => <Textarea {...p} value={v.body} onChange={(e) => setV({ ...v, body: e.target.value })} className="min-h-40" />}
        </Field>
        <Field label="Date" error={errors.occurredAt} hint="Leave empty for today.">
          {(p) => <Input {...p} type="date" value={v.occurredAt} onChange={(e) => setV({ ...v, occurredAt: e.target.value })} />}
        </Field>
        <div className="flex items-end justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" busy={submitting}>
            Add to record
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function AmendDialog({ record, patientId, onClose }: { record: ClinicalRecord; patientId: string; onClose: () => void }) {
  const invalidate = useInvalidateChart(patientId);
  const toast = useToast();
  const [body, setBody] = useState(record.body);
  const [reason, setReason] = useState('');
  const { errors, formError, submitting, submitWith } = useZodForm(amendRecordSchema, async (data) => {
    await api.post(`/patients/${patientId}/records/${record.id}/amendments`, data);
    invalidate();
    toast('Amendment added');
    onClose();
  });
  return (
    <Dialog open onClose={onClose} title={`Amend “${record.title}”`} width="max-w-2xl" description="The original text stays in the record. Your amendment and reason are added on top.">
      <form noValidate onSubmit={submitWith(() => ({ body, reason }))} className="flex flex-col gap-4">
        <FormError message={formError} />
        <Field label="Corrected text" error={errors.body}>
          {(p) => <Textarea {...p} value={body} onChange={(e) => setBody(e.target.value)} className="min-h-40" />}
        </Field>
        <Field label="Reason for the change" error={errors.reason}>
          {(p) => <Input {...p} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Corrected dose" />}
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" busy={submitting}>
            Save amendment
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

const describeMatch = (m: AllergyMatch) =>
  m.via === 'name' || m.via === m.substance.toLowerCase() ? m.substance : `${m.substance} (${m.via} class)`;

const FORMS = ['tablet', 'capsule', 'liquid', 'inhaler', 'injection', 'cream', 'drops', 'other'] as const;

function PrescribeDialog({
  open,
  onClose,
  patientId,
  patientName,
  allergies,
}: {
  open: boolean;
  onClose: () => void;
  patientId: string;
  patientName: string;
  allergies: Allergy[];
}) {
  const invalidate = useInvalidateChart(patientId);
  const toast = useToast();
  const blank = { name: '', strength: '', form: 'tablet', sig: '', quantity: '30', refills: '0', daysValid: '180' };
  const [v, setV] = useState(blank);
  const [conflict, setConflict] = useState<AllergyMatch[] | null>(null);
  const [scan, setScan] = useState<OcrPrescription | null>(null);
  const fillFromPhoto = (r: OcrPrescription) => {
    setScan(r);
    const f = r.fields;
    setV((cur) => ({
      ...cur,
      name: f.drug ?? cur.name,
      strength: f.strength ?? cur.strength,
      form: f.form && FORMS.includes(f.form as (typeof FORMS)[number]) ? f.form : cur.form,
      sig: f.sig ?? cur.sig,
      quantity: f.quantity != null ? String(f.quantity) : cur.quantity,
      refills: f.refills != null ? String(f.refills) : cur.refills,
    }));
  };
  const nameMismatch = scan?.fields.patient && scan.fields.patient.toLowerCase().trim() !== patientName.toLowerCase().trim();
  const liveMatches = v.name.trim().length >= 3 ? findAllergyMatches(v.name, allergies) : [];
  const [acknowledged, setAcknowledged] = useState(false);

  const payload = (ack: boolean) => ({
    medication: { name: v.name, strength: v.strength, form: v.form },
    sig: v.sig,
    quantity: v.quantity,
    refills: v.refills,
    daysValid: v.daysValid,
    ...(ack ? { acknowledgeAllergy: true } : {}),
  });

  const submitRx = useMutation({
    mutationFn: (body: unknown) => api.post<Prescription>(`/patients/${patientId}/prescriptions`, body),
    onSuccess: (rx) => {
      invalidate();
      toast(`${rx.medication.name} prescribed. Rx ${rx.rxNumber}`);
      setV(blank);
      setConflict(null);
      setAcknowledged(false);
      onClose();
    },
  });

  const { errors, formError, submitting, submitWith, setFormError } = useZodForm(createPrescriptionSchema, async (data) => {
    try {
      await submitRx.mutateAsync(data);
    } catch (err) {
      // The server checks the medication against recorded allergies and asks for explicit acknowledgement.
      if (err instanceof ApiError && err.status === 409 && (err.details as { allergies?: AllergyMatch[] })?.allergies) {
        setConflict((err.details as { allergies: AllergyMatch[] }).allergies);
        return;
      }
      throw err;
    }
  });

  const fieldErr = (k: string) => errors[k] ?? errors[`medication.${k}`];

  return (
    <>
      <Dialog
        open={open && !conflict}
        onClose={onClose}
        title={`Prescribe for ${patientName}`}
        width="max-w-2xl"
        description={
          allergies.length ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-allergy-700">
              <TriangleAlert className="h-4 w-4" aria-hidden /> Allergic to {allergies.map((a) => a.substance).join(', ')}
            </span>
          ) : (
            'No known allergies.'
          )
        }
      >
        <form noValidate className="grid gap-4 sm:grid-cols-6" onSubmit={submitWith(() => payload(false))}>
          <div className="sm:col-span-6">
            <FormError message={formError} />
          </div>
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl bg-paper p-3 ring-1 ring-inset ring-rule sm:col-span-6">
            <p className="max-w-sm text-sm text-ink-soft">Copying a paper prescription? Photograph it and the fields fill in for you to check.</p>
            <PhotoScan label="Fill from a photo" onRead={fillFromPhoto} />
            {scan && (
              <div className="w-full border-t border-rule pt-3">
                {nameMismatch && (
                  <p className="mb-2 rounded-lg bg-allergy-50 px-3 py-2 text-sm font-medium text-allergy-700">
                    The paper says “{scan.fields.patient}”, not {patientName}. Make sure this is the right patient.
                  </p>
                )}
                <OcrFields r={scan} />
              </div>
            )}
          </div>
          <Field
            label="Medication"
            error={fieldErr('name')}
            className="sm:col-span-6"
            hint={
              liveMatches.length ? (
                <span className="font-medium text-allergy-700">
                  Matches recorded allergy: {liveMatches.map(describeMatch).join(', ')}
                </span>
              ) : undefined
            }
          >
            {(p) => <Input {...p} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="e.g. Amoxicillin" />}
          </Field>
          <Field label="Strength" error={fieldErr('strength')} className="sm:col-span-3">
            {(p) => <Input {...p} value={v.strength} onChange={(e) => setV({ ...v, strength: e.target.value })} placeholder="500 mg" />}
          </Field>
          <Field label="Form" className="sm:col-span-3">
            {(p) => (
              <Select {...p} value={v.form} onChange={(e) => setV({ ...v, form: e.target.value })}>
                {FORMS.map((f) => (
                  <option key={f} value={f}>
                    {f[0]!.toUpperCase() + f.slice(1)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Directions" error={errors.sig} className="sm:col-span-6">
            {(p) => <Input {...p} value={v.sig} onChange={(e) => setV({ ...v, sig: e.target.value })} placeholder="Take 1 capsule by mouth three times daily for 7 days" />}
          </Field>
          <Field label="Quantity per fill" error={errors.quantity} className="sm:col-span-2">
            {(p) => <Input {...p} inputMode="numeric" value={v.quantity} onChange={(e) => setV({ ...v, quantity: e.target.value })} />}
          </Field>
          <Field label="Refills" error={errors.refills} className="sm:col-span-2">
            {(p) => <Input {...p} inputMode="numeric" value={v.refills} onChange={(e) => setV({ ...v, refills: e.target.value })} />}
          </Field>
          <Field label="Valid for (days)" error={errors.daysValid} className="sm:col-span-2">
            {(p) => <Input {...p} inputMode="numeric" value={v.daysValid} onChange={(e) => setV({ ...v, daysValid: e.target.value })} />}
          </Field>
          <div className="flex justify-end gap-2 sm:col-span-6">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" busy={submitting}>
              Prescribe
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(conflict)}
        onClose={() => setConflict(null)}
        tone="allergy"
        title="Allergy warning"
        description={`${v.name} matches an allergy on ${patientName}’s record.`}
      >
        <ul className="mb-5 flex flex-col gap-2">
          {conflict?.map((a) => (
            <li key={a.substance} className="rounded-lg bg-allergy-50 px-3 py-2.5 text-allergy-700">
              <span className="font-semibold">{a.substance}</span>
              {a.via !== 'name' && (
                <span>
                  {' '}
                  ({v.name} is {a.via === a.substance.toLowerCase() ? 'a' : 'in the same'} {a.via}
                  {a.via === a.substance.toLowerCase() ? '' : ' class'})
                </span>
              )}
              , {a.severity}
              {a.reaction && `: ${a.reaction}`}
            </li>
          ))}
        </ul>
        <label className="mb-5 flex items-start gap-3 text-sm">
          <input type="checkbox" checked={acknowledged} onChange={(e) => setAcknowledged(e.target.checked)} className="mt-0.5 h-5 w-5 accent-allergy-600" />
          <span>I’ve reviewed this allergy and the benefit outweighs the risk. The override will be visible on the prescription and in the audit log.</span>
        </label>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConflict(null)}>
            Change the prescription
          </Button>
          <Button
            variant="danger"
            disabled={!acknowledged}
            busy={submitRx.isPending}
            onClick={() =>
              submitRx.mutate(payload(true), {
                onError: (err) => {
                  setConflict(null);
                  setFormError(err instanceof ApiError ? err.message : 'Could not prescribe');
                },
              })
            }
          >
            Prescribe anyway
          </Button>
        </div>
      </Dialog>
    </>
  );
}

function StopDialog({ rx, patientId, onClose }: { rx: Prescription; patientId: string; onClose: () => void }) {
  const invalidate = useInvalidateChart(patientId);
  const toast = useToast();
  const [reason, setReason] = useState('');
  const { errors, formError, submitting, submitWith } = useZodForm(cancelPrescriptionSchema, async (data) => {
    await api.post(`/patients/${patientId}/prescriptions/${rx.id}/cancel`, data);
    invalidate();
    toast(`${rx.medication.name} stopped`);
    onClose();
  });
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Stop ${rx.medication.name} ${rx.medication.strength}?`}
      description={`Pharmacies won’t dispense the remaining ${plural(rx.fillsRemaining, 'fill')}.`}
    >
      <form noValidate onSubmit={submitWith(() => ({ reason }))} className="flex flex-col gap-4">
        <FormError message={formError} />
        <Field label="Reason" error={errors.reason} hint="Shown to the patient on their medication list.">
          {(p) => <Input {...p} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Switched to a different medication" />}
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Keep taking
          </Button>
          <Button type="submit" variant="danger" busy={submitting}>
            Stop medication
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
