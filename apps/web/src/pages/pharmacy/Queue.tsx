import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { Search } from 'lucide-react';
import { dispenseSchema, type OcrPrescription, type PharmacyPrescription } from '@medistore/shared';
import { OcrFields, PhotoScan } from '@/components/ai';
import { api, qs } from '@/lib/api';
import { fmtDate, fmtDateTime, fmtRelative } from '@/lib/format';
import { useZodForm } from '@/lib/form';
import { Badge, Button, Code, Empty, ErrorNote, Field, FormError, Input, Loading, PageHeader, Textarea } from '@/components/ui';
import { Wristband } from '@/components/Wristband';
import { FillsMeter } from '@/components/clinical';
import { RxLabel } from '@/components/RxLabel';
import { useToast } from '@/components/toast';

function useDebounced<T>(value: T, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function Queue() {
  const [q, setQ] = useState('');
  const query = useDebounced(q.trim());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [scan, setScan] = useState<OcrPrescription | null>(null);
  const queue = useQuery({
    queryKey: ['pharmacy-queue', query],
    queryFn: () => api.get<PharmacyPrescription[]>(`/pharmacy/queue${qs({ q: query })}`),
  });
  const selected = queue.data?.find((r) => r.id === selectedId) ?? null;
  const panel = useRef<HTMLDivElement>(null);
  const pick = (id: string) => {
    setSelectedId(id);
    // On one-column layouts the panel sits below the list; bring it into view.
    if (window.matchMedia('(max-width: 1023px)').matches) {
      requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  };

  useEffect(() => {
    if (queue.data?.length === 1) setSelectedId(queue.data[0]!.id);
  }, [queue.data]);

  return (
    <>
      <PageHeader
        title="Dispensing queue"
        description="Active prescriptions with fills left, oldest first. You’ll see each patient’s date of birth and allergies, and nothing else from their record."
        actions={<PhotoScan onRead={setScan} variant="primary" />}
      />
      {scan && (
        <section className="mb-8 rounded-xl bg-surface p-5 shadow-card ring-1 ring-rule">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg">Paper prescription</h2>
              <p className="text-sm text-ink-soft">
                Read in {scan.seconds}s{scan.pageFound === false ? ', page edges not found' : ''}. Check every field against the paper.
              </p>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setScan(null)}>
              Close
            </Button>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <OcrFields r={scan} />
            <div>
              <h3 className="mb-2 text-sm font-semibold text-ink-soft">Matching prescriptions in MediStore</h3>
              {scan.matches?.length ? (
                <ul className="space-y-2">
                  {scan.matches.map((m) => (
                    <li key={m.id}>
                      <button
                        onClick={() => {
                          setQ(m.rxNumber);
                          pick(m.id);
                          setScan(null);
                        }}
                        className="w-full rounded-xl border border-ceil-200 bg-ceil-50 px-4 py-3 text-left hover:border-ceil-600"
                      >
                        <Code>{m.rxNumber}</Code>
                        <span className="block font-semibold">
                          {m.medication.name} {m.medication.strength}
                        </span>
                        <span className="block text-sm text-ink-soft">
                          {m.patient.name}, prescribed by {m.prescriber.name}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl bg-caution-50 px-4 py-3 text-sm text-caution-800 ring-1 ring-inset ring-caution-500/40">
                  No active MediStore prescription matches this patient and medication. Treat it as an outside prescription and verify with the
                  prescriber before dispensing.
                </p>
              )}
            </div>
          </div>
        </section>
      )}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <div>
          <div className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              type="search"
              placeholder="Rx number or patient name…"
              autoComplete="off"
              spellCheck={false}
              className="pl-9 font-mono placeholder:font-sans"
              aria-label="Search prescriptions"
            />
          </div>
          {queue.isLoading ? (
            <Loading />
          ) : queue.error ? (
            <ErrorNote error={queue.error} />
          ) : queue.data!.length === 0 ? (
            <Empty title={query ? 'No match' : 'Queue is clear'}>
              {query ? 'Check the Rx number. Only active prescriptions with fills left are listed.' : 'New prescriptions appear as doctors write them.'}
            </Empty>
          ) : (
            <ul className="flex flex-col gap-1.5" aria-label="Prescriptions">
              {queue.data!.map((rx) => (
                <li key={rx.id}>
                  <button
                    onClick={() => pick(rx.id)}
                    aria-current={rx.id === selectedId}
                    className={clsx(
                      'w-full rounded-xl border px-4 py-3 text-left',
                      rx.id === selectedId ? 'border-ceil-600 bg-ceil-50' : 'border-rule bg-surface hover:border-rule-strong',
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <Code>{rx.rxNumber}</Code>
                      {rx.patientSafety.allergies.length > 0 && <Badge tone="allergy">Allergies</Badge>}
                    </span>
                    <span className="mt-1 block font-semibold">
                      {rx.medication.name} {rx.medication.strength}
                    </span>
                    <span className="block text-sm text-ink-soft">
                      {rx.patient.name}, written {fmtRelative(rx.createdAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div ref={panel} className="min-w-0 scroll-mt-20">
          {selected ? (
            <DispensePanel key={selected.id} rx={selected} onDone={() => setSelectedId(null)} />
          ) : (
            <Empty title="Choose a prescription">Search by Rx number when a patient is at the counter, or pick one from the queue.</Empty>
          )}
        </div>
      </div>
    </>
  );
}

function DispensePanel({ rx, onDone }: { rx: PharmacyPrescription; onDone: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [quantity, setQuantity] = useState(String(rx.quantity));
  const [notes, setNotes] = useState('');
  const [identity, setIdentity] = useState(false);
  const dispense = useMutation({
    mutationFn: (body: unknown) => api.post<PharmacyPrescription>(`/pharmacy/prescriptions/${rx.rxNumber}/dispense`, body),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ['pharmacy-queue'] });
      toast(`Dispensed ${rx.medication.name}. ${updated.fillsRemaining} fill${updated.fillsRemaining === 1 ? '' : 's'} left.`);
      if (updated.fillsRemaining === 0) onDone();
      setIdentity(false);
    },
  });
  const { errors, formError, submitting, submitWith } = useZodForm(dispenseSchema, (d) => dispense.mutateAsync(d));

  return (
    <div>
      <Wristband
        id={rx.patient.id}
        name={rx.patient.name}
        dateOfBirth={rx.patientSafety.dateOfBirth}
        allergies={rx.patientSafety.allergies}
        className="mb-6"
      />
      <div className="mb-6 grid items-start gap-6 @container xl:grid-cols-[18.5rem_1fr]">
        <RxLabel
          rxNumber={rx.rxNumber}
          patientName={rx.patient.name}
          medication={rx.medication}
          sig={rx.sig}
          quantity={rx.quantity}
          fillsRemaining={rx.fillsRemaining}
          prescriber={rx.prescriber.name}
          date={fmtDate(new Date().toISOString())}
          allergyOverride={rx.allergyOverride ? rx.patientSafety.allergies.map((a) => a.substance.toLowerCase()).join(', ') : null}
          className="max-w-[20rem] rotate-[-0.6deg]"
        />
        <div>
          <h2 className="text-2xl font-medium tracking-[-0.015em]">
            {rx.medication.name} {rx.medication.strength}
          </h2>
          <p className="mt-1 text-ink-soft">
            Prescribed by {rx.prescriber.name} on {fmtDate(rx.createdAt)}. Valid to {fmtDate(rx.expiresAt)}.
          </p>
          <div className="mt-4">
            <FillsMeter rx={rx} />
          </div>
          {rx.allergyOverride && (
            <p className="mt-4 rounded-xl bg-allergy-50 px-4 py-3 text-sm text-allergy-700 ring-1 ring-inset ring-allergy-600/30">
              <span className="font-semibold">The prescriber overrode an allergy warning.</span> Counsel the patient and confirm they’re aware
              before dispensing.
            </p>
          )}
        </div>
      </div>

      <form
        noValidate
        onSubmit={submitWith(() => ({ quantity, notes: notes || undefined }))}
        className="flex flex-col gap-4 rounded-xl border border-rule bg-surface p-5"
      >
        <FormError message={formError} />
        <Field label="Quantity" error={errors.quantity} hint={`Up to ${rx.quantity}`} className="max-w-40">
          {(p) => <Input {...p} inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value)} />}
        </Field>
        <Field label="Counselling notes" error={errors.notes} hint="Optional">
          {(p) => <Textarea {...p} value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-20" />}
        </Field>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={identity} onChange={(e) => setIdentity(e.target.checked)} className="mt-0.5 h-5 w-5 accent-ceil-600" />
          <span>I’ve confirmed the patient’s name and date of birth, and checked the allergies above.</span>
        </label>
        <div>
          <Button type="submit" disabled={!identity} busy={submitting}>
            Dispense fill
          </Button>
        </div>
      </form>

      {rx.dispenses.length > 0 && (
        <div className="mt-8">
          <h3 className="mb-2 text-sm font-semibold text-ink-soft">Previous fills</h3>
          <ul className="divide-y divide-rule border-t border-rule text-sm">
            {[...rx.dispenses].reverse().map((d, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-2 py-2.5">
                <span>
                  {d.quantity} units by {d.pharmacist.name}
                  {d.notes && <span className="text-ink-faint">: {d.notes}</span>}
                </span>
                <span className="text-ink-faint">{fmtDateTime(d.dispensedAt)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
