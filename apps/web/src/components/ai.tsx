/**
 * UI for the four ML features. Every one shows what the model understood or how
 * sure it is, and never acts on its own: a person confirms every suggestion.
 */
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { Camera, FileText, Search, ShieldAlert, Stethoscope, TriangleAlert, X } from 'lucide-react';
import type { ChartSummary, OcrPrescription, PatientSearchResult, TriageResult } from '@medistore/shared';
import { ApiError, api } from '@/lib/api';
import { age, fmtDate, fmtDateTime } from '@/lib/format';
import { Avatar, Badge, Button, FormError, Textarea } from './ui';

export function AiTag({ className }: { className?: string }) {
  return (
    <span className={clsx('inline-flex items-center rounded-md bg-ceil-50 px-1.5 py-0.5 text-[0.7rem] font-semibold text-ceil-700 ring-1 ring-inset ring-ceil-200', className)}>
      AI-assisted
    </span>
  );
}

const errText = (e: unknown) => (e instanceof ApiError ? e.message : 'Could not reach MediStore. Try again.');

/* ---------------------------------------------------------------- triage */

export function TriagePanel({ onSuggest }: { onSuggest: (r: TriageResult) => void }) {
  const [text, setText] = useState('');
  const run = useMutation({
    mutationFn: () => api.post<TriageResult>('/triage', { symptoms: text }),
    onSuccess: onSuggest,
  });
  const r = run.data;

  return (
    <div className="rounded-xl bg-paper p-4 ring-1 ring-inset ring-rule">
      <div className="mb-2 flex items-center justify-between gap-2">
        <label htmlFor="triage" className="font-semibold">
          Not sure who to see?
        </label>
        <AiTag />
      </div>
      <Textarea
        id="triage"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Describe what’s been bothering you, e.g. “burning when I pee and I need to go all the time”"
        className="min-h-20 bg-surface"
        maxLength={1000}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-faint">Suggests a department, not a diagnosis. Your words aren’t stored.</p>
        <Button size="sm" variant="secondary" onClick={() => run.mutate()} busy={run.isPending} disabled={text.trim().length < 10}>
          <Stethoscope className="h-4 w-4" aria-hidden /> Suggest a specialist
        </Button>
      </div>
      {run.error && (
        <div className="mt-3">
          <FormError message={errText(run.error)} />
        </div>
      )}
      {r && r.redFlags.length > 0 && (
        <div role="alert" className="mt-3 rounded-xl bg-allergy-600 p-4 text-white">
          <p className="flex items-center gap-2 font-semibold">
            <ShieldAlert className="h-5 w-5" aria-hidden /> Don’t wait for an appointment
          </p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
            {r.redFlags.map((f) => (
              <li key={f.id}>{f.message}</li>
            ))}
          </ul>
          <p className="mt-2 text-sm font-semibold">Call your local emergency number now.</p>
        </div>
      )}
      {r && r.redFlags.length === 0 && (
        <div className="mt-3 rounded-xl bg-surface p-4 ring-1 ring-rule">
          <p className="text-sm text-ink-soft">{r.abstained ? 'Not a clear match. Start with' : 'Suggested'}</p>
          <p className="text-lg font-semibold">{r.recommended}</p>
          <ul className="mt-3 space-y-1.5" aria-label="Other possibilities">
            {r.suggestions.map((s) => (
              <li key={s.specialty} className="grid grid-cols-[9.5rem_1fr_2.5rem] items-center gap-2 text-sm">
                <span className="truncate">{s.specialty}</span>
                <span className="h-1.5 rounded-full bg-rule">
                  <span className="block h-1.5 rounded-full bg-ceil-600" style={{ width: `${Math.round(s.probability * 100)}%` }} />
                </span>
                <span className="text-right tabular-nums text-ink-faint">{Math.round(s.probability * 100)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- plain-English patient search */

export function PatientAsk({ onResult }: { onResult: (r: PatientSearchResult | null) => void }) {
  const [q, setQ] = useState('');
  const run = useMutation({
    mutationFn: (query: string) => api.post<PatientSearchResult>('/patients/search', { query }),
    onSuccess: onResult,
  });
  const examples = ['patients on metformin with high BP', 'diabetics not on statins', 'women over 60 with CKD'];

  return (
    <div className="mb-8 rounded-xl bg-surface p-4 shadow-card ring-1 ring-rule sm:p-5">
      <form
        className="flex flex-col gap-3 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim().length >= 3) run.mutate(q.trim());
        }}
      >
        <label htmlFor="ask" className="sr-only">
          Ask about your patients
        </label>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input
            id="ask"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ask about your patients in plain English"
            className="h-12 w-full rounded-xl border border-rule-strong bg-paper pl-11 pr-3 text-base"
          />
        </div>
        <Button type="submit" className="h-12" busy={run.isPending} disabled={q.trim().length < 3}>
          Search my patients
        </Button>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <AiTag />
        <span className="text-ink-faint">Try:</span>
        {examples.map((ex) => (
          <button
            key={ex}
            onClick={() => {
              setQ(ex);
              run.mutate(ex);
            }}
            className="rounded-full px-2.5 py-0.5 text-ceil-700 ring-1 ring-inset ring-ceil-200 hover:bg-ceil-50"
          >
            {ex}
          </button>
        ))}
      </div>
      {run.error && (
        <div className="mt-3">
          <FormError message={errText(run.error)} />
        </div>
      )}
    </div>
  );
}

export function PatientAskResults({ result, onClear }: { result: PatientSearchResult; onClear: () => void }) {
  return (
    <section className="mb-10">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink pb-2">
        <h2 className="text-lg">
          {result.matches.length} of {result.searched} patients
        </h2>
        <Button size="sm" variant="ghost" onClick={onClear}>
          <X className="h-4 w-4" aria-hidden /> Clear search
        </Button>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-ink-soft">Understood as</span>
        {result.interpretation.length ? (
          result.interpretation.map((c) => (
            <span key={c} className="rounded-lg bg-ceil-500 px-2.5 py-1 font-medium text-ink">
              {c}
            </span>
          ))
        ) : (
          <span className="text-ink-faint">nothing it could match</span>
        )}
      </div>
      {result.unmatched.length > 0 && (
        <p className="mb-4 flex items-start gap-2 rounded-xl bg-caution-50 px-4 py-3 text-sm text-caution-800 ring-1 ring-inset ring-caution-500/40">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>
            Ignored because it wasn’t understood: <span className="font-semibold">{result.unmatched.join(', ')}</span>. Check the results, or
            rephrase (for example “aged over 60” instead of “over sixty”).
          </span>
        </p>
      )}
      {result.matches.length === 0 ? (
        <p className="py-6 text-ink-soft">No patients on your care team match.</p>
      ) : (
        <ul className="divide-y divide-rule">
          {result.matches.map(({ patient: p, evidence }) => (
            <li key={p.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
              <Link to={`/doctor/patients/${p.id}`} className="flex min-w-[14rem] items-center gap-3 font-semibold hover:underline">
                <Avatar name={p.name} />
                <span>
                  {p.name}
                  <span className="block text-xs font-normal text-ink-faint">
                    {age(p.dateOfBirth) ?? '—'} y, {p.sex}
                  </span>
                </span>
              </Link>
              <div className="flex flex-wrap gap-1.5">
                {evidence.map((e) => (
                  <span key={e} className="rounded-md bg-paper px-2 py-0.5 text-xs text-ink-soft ring-1 ring-inset ring-rule">
                    {e}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- chart summary */

export function ChartSummaryCard({ patientId }: { patientId: string }) {
  const run = useMutation({ mutationFn: () => api.post<ChartSummary>(`/patients/${patientId}/summary`) });
  const s = run.data;
  return (
    <section className="mb-10 overflow-hidden rounded-xl bg-surface shadow-card ring-1 ring-rule">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule bg-paper px-5 py-3">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-ceil-700" aria-hidden />
          <h2 className="text-base font-semibold">History summary</h2>
          <AiTag />
        </div>
        <Button size="sm" variant={s ? 'ghost' : 'primary'} onClick={() => run.mutate()} busy={run.isPending}>
          {s ? 'Regenerate' : 'Summarise history'}
        </Button>
      </div>
      <div className="px-5 py-4">
        {run.isPending && <p className="text-sm text-ink-soft">Reading the notes. This can take up to half a minute…</p>}
        {run.error && <FormError message={errText(run.error)} />}
        {!s && !run.isPending && !run.error && (
          <p className="text-sm text-ink-soft">
            A short narrative of recent visits, written by a language model from this chart’s notes. Any sentence naming a drug or
            condition that isn’t in the record is removed before you see it.
          </p>
        )}
        {s && (
          <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <p className="max-w-prose leading-relaxed">{s.narrative || 'No notes to summarise yet.'}</p>
              <p className="mt-3 text-xs text-ink-faint">
                {s.model.split('/').pop()}, {s.seconds}s, {fmtDateTime(s.generatedAt)}.{' '}
                {s.droppedSentences > 0 ? `${s.droppedSentences} unsupported sentence${s.droppedSentences > 1 ? 's' : ''} removed. ` : ''}
                Check against the record before acting on it.
              </p>
            </div>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-ink-faint">From the record, not generated</dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {s.facts.problems.map((p) => (
                    <Badge key={p} tone="ceil">
                      {p}
                    </Badge>
                  ))}
                </dd>
              </div>
              {Object.entries(s.facts.vitals).map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-3 border-t border-rule pt-2">
                  <dt className="text-ink-soft">{k}</dt>
                  <dd className="text-right">
                    <span className={clsx('font-semibold', v.flag && 'text-allergy-700')}>{v.value}</span>
                    {v.flag && <span className="ml-1 text-xs text-allergy-700">{v.flag}</span>}
                    <span className="block text-xs text-ink-faint">{fmtDate(v.date)}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- prescription photo */

export function PhotoScan({
  label = 'Scan a paper prescription',
  onRead,
  variant = 'secondary',
}: {
  label?: string;
  onRead: (r: OcrPrescription) => void;
  variant?: 'primary' | 'secondary';
}) {
  const input = useRef<HTMLInputElement>(null);
  const run = useMutation({
    mutationFn: (file: File) => api.upload<OcrPrescription>('/ocr/prescription', file),
    onSuccess: onRead,
  });
  return (
    <div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) run.mutate(f);
          e.target.value = '';
        }}
      />
      <Button type="button" variant={variant} size="sm" onClick={() => input.current?.click()} busy={run.isPending}>
        <Camera className="h-4 w-4" aria-hidden /> {run.isPending ? 'Reading…' : label}
      </Button>
      {run.error && (
        <div className="mt-2">
          <FormError message={errText(run.error)} />
        </div>
      )}
    </div>
  );
}

export function OcrFields({ r }: { r: OcrPrescription }) {
  const f = r.fields;
  const rows: [string, string | number | null][] = [
    ['Patient', f.patient],
    ['Date of birth', f.dob],
    ['Medication', [f.drug, f.strength, f.form].filter(Boolean).join(' ') || null],
    ['Directions', f.sig],
    ['Quantity', f.quantity],
    ['Refills', f.refills],
    ['Prescriber', f.prescriber],
    ['Written', f.date],
  ];
  return (
    <dl className="grid grid-cols-[7.5rem_1fr] gap-x-4 gap-y-1.5 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-ink-faint">{k}</dt>
          <dd className={clsx(v == null || v === '' ? 'text-allergy-700' : 'font-medium')}>{v == null || v === '' ? 'Not read' : String(v)}</dd>
        </div>
      ))}
    </dl>
  );
}
