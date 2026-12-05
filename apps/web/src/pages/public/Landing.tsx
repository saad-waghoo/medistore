import { useState, type ComponentType, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { clsx } from 'clsx';
import { ClipboardList, Eye, ScrollText, ShieldAlert, Stethoscope, TriangleAlert, UserRound } from 'lucide-react';
import { Wristband } from '@/components/Wristband';
import { EcgTrace } from '@/components/EcgTrace';
import { RxLabel } from '@/components/RxLabel';
import { DEMO_ENABLED } from '@/lib/demo';
import { PublicFrame } from './PublicFrame';
import { DemoAccounts } from './DemoAccounts';

const MAYA_ALLERGIES = [
  { substance: 'Penicillin', reaction: 'Hives', severity: 'severe' as const },
  { substance: 'Sulfamethoxazole', reaction: 'Rash', severity: 'moderate' as const },
];

/* ---------- Hero ---------- */

const MAYA_BAND = {
  id: '6650f1a2c4d93e0b7a12f8e4',
  name: 'Maya Patel',
  dateOfBirth: '1979-08-14',
  sex: 'female',
  bloodType: 'B+',
  allergies: MAYA_ALLERGIES,
};

function MonitorPanel({ className }: { className?: string }) {
  return (
    <div className={clsx('monitor-grid overflow-hidden rounded-3xl p-5 text-white shadow-float ring-1 ring-night-line sm:p-6', className)}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-white/60">Heart rate</p>
          <p className="font-mono text-4xl font-semibold leading-none text-trace sm:text-5xl">
            72<span className="ml-1.5 font-sans text-base font-medium text-trace/70">bpm</span>
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-right sm:gap-x-6">
          <p className="text-xs text-white/55">SpO₂</p>
          <p className="text-xs text-white/55">BP</p>
          <p className="font-mono text-xl font-semibold leading-none text-ceil-200 sm:text-2xl">98</p>
          <p className="font-mono text-xl font-semibold leading-none text-white sm:text-2xl">128/82</p>
        </div>
      </div>
      <EcgTrace beats={4} stroke="#6EE0AE" className="mt-4 h-24 sm:h-28" />
      <div className="mt-3 flex items-center justify-between text-xs text-white/50">
        <span>Lead II, 25 mm/s</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-trace" /> Logging to chart
        </span>
      </div>
    </div>
  );
}

function AccessToast({ className }: { className?: string }) {
  return (
    <div className={clsx('flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-float ring-1 ring-rule', className)}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ceil-50 text-ceil-700">
        <Eye className="h-[18px] w-[18px]" aria-hidden />
      </span>
      <div className="text-sm leading-tight">
        <p className="font-bold">Dr. Elena Chen opened your chart</p>
        <p className="text-ink-faint">Just now, added to your access log</p>
      </div>
    </div>
  );
}

function HeroCollage() {
  return (
    <div className="relative mx-auto w-full max-w-[36rem] lg:mx-0 lg:h-[36rem]">
      {/* Adaptive band on small screens, the full pill-shaped wristband once there's room. */}
      <Wristband {...MAYA_BAND} className="relative z-20 lg:hidden" />
      <Wristband
        {...MAYA_BAND}
        layout="band"
        className="relative z-20 hidden lg:absolute lg:-left-4 lg:top-0 lg:block lg:w-[calc(100%+2rem)] lg:-rotate-[1.5deg]"
      />
      <MonitorPanel className="relative z-10 mt-4 lg:absolute lg:left-0 lg:right-10 lg:top-[6.5rem] lg:mt-0" />
      <RxLabel
        className="relative z-30 mt-4 w-full sm:ml-auto sm:w-[17.5rem] lg:absolute lg:-bottom-4 lg:right-0 lg:mt-0 lg:rotate-[3deg]"
        rxNumber="RX-F459-3RSS"
        patientName="Maya Patel"
        medication={{ name: 'Metformin', strength: '500 mg', form: 'tablet' }}
        sig="Take 1 tablet by mouth twice daily with meals"
        quantity={60}
        fillsRemaining={4}
        prescriber="Dr. Elena Chen"
        date="5 Dec 2026"
      />
      <AccessToast className="relative z-30 mt-4 hidden sm:flex lg:hidden xl:absolute xl:-left-10 xl:bottom-[5.5rem] xl:mt-0 xl:flex xl:max-w-[17rem] xl:-rotate-1" />
    </div>
  );
}

/* ---------- Role showcase ---------- */

type RoleKey = 'patient' | 'doctor' | 'pharmacist' | 'admin';

const ROLES: {
  key: RoleKey;
  label: string;
  icon: ComponentType<{ className?: string }>;
  title: string;
  does: string[];
  cannot: string;
}[] = [
  {
    key: 'patient',
    label: 'Patient',
    icon: UserRound,
    title: 'Your record, and everyone who read it',
    does: [
      'Book a visit and see which slots are free, in your own time zone.',
      'Log blood pressure, glucose and weight between visits.',
      'See every clinician who opened your chart, and why if it was an emergency.',
    ],
    cannot: 'Can’t edit what clinicians wrote. Corrections come from them, with a reason.',
  },
  {
    key: 'doctor',
    label: 'Doctor',
    icon: Stethoscope,
    title: 'Charts for your patients, and nobody else’s',
    does: [
      'Work through today’s list and confirm new requests.',
      'Write notes, order and amend, with the original text always kept.',
      'Prescribe with allergy screening that understands drug classes.',
    ],
    cannot: 'Can’t open a stranger’s chart without declaring an emergency.',
  },
  {
    key: 'pharmacist',
    label: 'Pharmacist',
    icon: ClipboardList,
    title: 'The label, the allergies, nothing more',
    does: [
      'Look up an Rx number at the counter.',
      'Confirm identity against date of birth and check allergies.',
      'Dispense fills against refills, with no way to over-fill.',
    ],
    cannot: 'Can’t see diagnoses, notes or anything else in the chart.',
  },
  {
    key: 'admin',
    label: 'Administrator',
    icon: ScrollText,
    title: 'People and access, never the notes',
    does: [
      'Issue staff accounts with a one-time temporary password.',
      'Assign doctors to patients, or remove them.',
      'Review emergency access and every refused request.',
    ],
    cannot: 'Can’t read clinical content. Running the system isn’t a reason to read charts.',
  },
];

function PreviewFrame({ children, title }: { children: ReactNode; title: string }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-surface shadow-card ring-1 ring-rule">
      <div className="flex items-center gap-2 border-b border-rule bg-paper px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-rule-strong" />
          <span className="h-2.5 w-2.5 rounded-full bg-rule-strong" />
          <span className="h-2.5 w-2.5 rounded-full bg-rule-strong" />
        </span>
        <span className="ml-2 text-xs font-medium text-ink-faint">{title}</span>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function PatientPreview() {
  const rows = [
    { who: 'Dr. Marco Silva', what: 'Used emergency access to your chart', when: '26 Nov, 16:17', glass: 'Presented to ED with chest pain' },
    { who: 'Sam Rivera', what: 'Dispensed your medication', when: '20 Nov, 12:02' },
    { who: 'Dr. Tobi Okafor', what: 'Corrected an entry in your record', when: '22 Oct, 09:14' },
    { who: 'Dr. Elena Chen', what: 'Read your health record', when: '6 Sep, 16:30' },
  ];
  return (
    <PreviewFrame title="Who viewed my chart">
      <ol className="divide-y divide-rule">
        {rows.map((r) => (
          <li key={r.when} className={clsx('py-2.5 text-sm', r.glass && '-mx-5 bg-restricted-50 px-5')}>
            <p className="flex items-center justify-between gap-3">
              <span>
                <span className="font-bold">{r.who}</span> <span className="text-ink-soft">{r.what.toLowerCase()}</span>
              </span>
              <span className="shrink-0 text-xs text-ink-faint">{r.when}</span>
            </p>
            {r.glass && (
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-restricted-700">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden /> “{r.glass}”
              </p>
            )}
          </li>
        ))}
      </ol>
    </PreviewFrame>
  );
}

function DoctorPreview() {
  return (
    <PreviewFrame title="Prescribe for Maya Patel">
      <div className="rounded-xl border-t-[6px] border-allergy-600 bg-surface p-4 shadow-card ring-1 ring-rule">
        <p className="flex items-center gap-2 text-lg font-bold">
          <TriangleAlert className="h-5 w-5 text-allergy-600" aria-hidden /> Allergy warning
        </p>
        <p className="mt-1 text-sm text-ink-soft">Amoxicillin matches an allergy on Maya Patel’s record.</p>
        <p className="mt-3 rounded-lg bg-allergy-50 px-3 py-2.5 text-sm text-allergy-700">
          <span className="font-bold">Penicillin</span> (amoxicillin is a penicillin), severe: hives
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <span className="rounded-lg border border-rule-strong px-3 py-2 text-sm font-medium">Change the prescription</span>
          <span className="rounded-lg bg-allergy-600/60 px-3 py-2 text-sm font-medium text-white">Prescribe anyway</span>
        </div>
      </div>
      <p className="mt-3 text-xs text-ink-faint">A name match alone would miss this: the allergy is to the drug class.</p>
    </PreviewFrame>
  );
}

function PharmacistPreview() {
  return (
    <div className="grid items-center gap-5 sm:grid-cols-[1fr_15rem]">
      <RxLabel
        rxNumber="RX-9LZW-JCHM"
        patientName="Maya Patel"
        medication={{ name: 'Amoxicillin', strength: '500 mg', form: 'capsule' }}
        sig="Take 1 capsule three times daily for 7 days"
        quantity={21}
        fillsRemaining={1}
        prescriber="Dr. Elena Chen"
        date="5 Dec 2026"
        allergyOverride="penicillin"
      />
      <ul className="space-y-3 text-sm">
        <li className="flex gap-2">
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-ok-600" /> Date of birth confirmed at the counter
        </li>
        <li className="flex gap-2">
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-allergy-600" /> Prescriber’s allergy override is printed on the label
        </li>
        <li className="flex gap-2">
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-ceil-600" /> Fill count is checked and decremented in one step
        </li>
      </ul>
    </div>
  );
}

function AdminPreview() {
  const rows = [
    { at: '01:52', who: 'Dr. Tobi Okafor', action: 'records.list', ok: false, note: 'no active care link' },
    { at: '01:49', who: 'Not signed in', action: 'auth.login', ok: false, note: 'unknown email' },
    { at: '01:47', who: 'Sam Rivera', action: 'prescription.dispense', ok: true, note: 'qty 60' },
    { at: '01:45', who: 'Dr. Elena Chen', action: 'prescription.create', ok: true, note: 'allergy override: penicillin' },
  ];
  return (
    <PreviewFrame title="Audit log">
      <table className="w-full text-left text-sm">
        <tbody>
          {rows.map((r) => (
            <tr key={r.at} className="border-b border-rule last:border-0">
              <td className="py-2.5 pr-3 align-top font-mono text-xs text-ink-faint">{r.at}</td>
              <td className="py-2.5 pr-3 align-top">
                <span className="font-medium">{r.who}</span>
                <span className="block font-mono text-xs text-ink-soft">{r.action}</span>
              </td>
              <td className="py-2.5 text-right align-top">
                <span
                  className={clsx(
                    'rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
                    r.ok ? 'bg-ok-50 text-ok-700 ring-ok-600/30' : 'bg-allergy-50 text-allergy-700 ring-allergy-600/30',
                  )}
                >
                  {r.ok ? 'Allowed' : 'Denied'}
                </span>
                <span className="mt-1 block text-xs text-ink-faint">{r.note}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </PreviewFrame>
  );
}

const PREVIEWS: Record<RoleKey, ComponentType> = {
  patient: PatientPreview,
  doctor: DoctorPreview,
  pharmacist: PharmacistPreview,
  admin: AdminPreview,
};

function RoleShowcase() {
  const [active, setActive] = useState<RoleKey>('doctor');
  const role = ROLES.find((r) => r.key === active)!;
  const Preview = PREVIEWS[active];
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-8 lg:py-28">
      <h2 className="max-w-[22ch] text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">One record, four sides of the counter</h2>
      <p className="mt-3 max-w-prose text-lg text-ink-soft">
        Each role gets the slice of the chart its job needs. Pick one to see what it looks like from there.
      </p>

      <div role="tablist" aria-label="Roles" className="mt-10 flex gap-1 overflow-x-auto rounded-2xl bg-surface p-1.5 shadow-card ring-1 ring-rule sm:inline-flex">
        {ROLES.map((r) => {
          const Icon = r.icon;
          const selected = r.key === active;
          return (
            <button
              key={r.key}
              role="tab"
              aria-selected={selected}
              aria-controls="role-panel"
              onClick={() => setActive(r.key)}
              className={clsx(
                'flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors',
                selected ? 'bg-ceil-600 text-white' : 'text-ink-soft hover:bg-ceil-50 hover:text-ink',
              )}
            >
              <Icon className="h-4 w-4" />
              {r.label}
            </button>
          );
        })}
      </div>

      <div id="role-panel" role="tabpanel" className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_1.25fr]">
        <div key={role.key} className="animate-rise">
          <h3 className="text-2xl font-extrabold tracking-[-0.015em]">{role.title}</h3>
          <ul className="mt-5 space-y-3">
            {role.does.map((d) => (
              <li key={d} className="flex gap-3">
                <span className="mt-2.5 h-0.5 w-4 shrink-0 bg-ceil-600" aria-hidden />
                <span>{d}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 flex gap-3 rounded-xl bg-paper px-4 py-3 text-sm text-ink-soft ring-1 ring-inset ring-rule">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-allergy-600" aria-hidden />
            {role.cannot}
          </p>
        </div>
        <div key={`p-${role.key}`} className="min-w-0 animate-rise [animation-delay:80ms]">
          <Preview />
        </div>
      </div>
    </section>
  );
}

/* ---------- Flow ---------- */

const FLOW = [
  { title: 'Maya books with Dr. Chen', body: 'The booking creates a care link between them.' },
  { title: 'The chart opens to Dr. Chen', body: 'To her, and to nobody else she hasn’t been linked with.' },
  { title: 'She writes and prescribes', body: 'Every prescription is screened against Maya’s allergies.' },
  { title: 'Sam dispenses at the counter', body: 'He sees the label, her date of birth and allergies.' },
  { title: 'Maya sees each step', body: 'Every visit to her chart lands in a log she can read.' },
];

function Flow() {
  return (
    <section className="border-y border-rule bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
        <h2 className="max-w-[24ch] text-3xl font-extrabold tracking-[-0.02em]">How a chart opens, step by step</h2>
        <ol className="relative mt-12 grid gap-8 md:grid-cols-5 md:gap-6">
          <span className="absolute left-[15px] top-4 h-[calc(100%-2rem)] w-0.5 bg-ceil-100 md:left-4 md:right-4 md:top-[15px] md:h-0.5 md:w-auto" aria-hidden />
          {FLOW.map((s, i) => (
            <li key={s.title} className="relative flex gap-4 md:block">
              <span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ceil-600 text-sm font-bold text-white ring-4 ring-surface">
                {i + 1}
              </span>
              <div className="md:mt-4">
                <h3 className="text-base font-bold">{s.title}</h3>
                <p className="mt-1 text-sm text-ink-soft">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------- Security as a lab report ---------- */

const PANEL: { test: string; result: string; reference: string }[] = [
  { test: 'Sign up with role "admin"', result: 'Created as patient', reference: 'Patient only' },
  { test: 'Forged or "alg: none" token', result: '401', reference: '401' },
  { test: 'Replay a rotated refresh token', result: 'All sessions revoked', reference: 'Revoked' },
  { test: 'Patient reads another chart', result: '404', reference: '404' },
  { test: 'Doctor with no care link', result: '404, logged', reference: '404 and logged' },
  { test: 'Five pharmacists dispense at once', result: '1 fill', reference: '1 fill' },
  { test: 'Three patients book one slot', result: '1 booked, 2 refused', reference: '1 booking' },
  { test: 'Edit the audit log', result: 'Rejected', reference: 'Immutable' },
];

function SecurityReport() {
  return (
    <section className="bg-night text-white">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-8 lg:grid-cols-[1fr_1.35fr] lg:py-28 [&>*]:min-w-0">
        <div>
          <h2 className="max-w-[18ch] text-3xl font-extrabold tracking-[-0.02em] text-white sm:text-4xl">
            Security, tested like bloodwork
          </h2>
          <p className="mt-4 max-w-prose text-lg text-white/70">
            70 automated tests attack the API the way a real intruder would, against a real database. Every result has to land
            inside its reference range before a change ships.
          </p>
          <EcgTrace beats={3} stroke="#6EE0AE" animate={false} strokeWidth={2} className="mt-10 h-16 max-w-sm opacity-80" />
        </div>

        <figure className="rounded-2xl bg-white p-5 text-ink shadow-float sm:p-7">
          <header className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-ink pb-3">
            <div>
              <p className="text-xl font-extrabold">Security panel</p>
              <p className="text-sm text-ink-soft">Specimen: MediStore API v2</p>
            </div>
            <p className="font-mono text-xs text-ink-faint">Collected on every commit</p>
          </header>
          <div className="relative overflow-x-auto">
            <table className="mt-2 w-full min-w-[30rem] text-left text-sm">
              <thead>
                <tr className="text-xs text-ink-faint">
                  <th className="py-2 pr-3 font-medium">Test</th>
                  <th className="py-2 pr-3 font-medium">Result</th>
                  <th className="py-2 pr-3 font-medium">Reference</th>
                  <th className="py-2 font-medium">Flag</th>
                </tr>
              </thead>
              <tbody>
                {PANEL.map((r) => (
                  <tr key={r.test} className="border-t border-dashed border-rule-strong">
                    <td className="py-2.5 pr-3 font-medium">{r.test}</td>
                    <td className="py-2.5 pr-3 font-mono text-[0.82rem]">{r.result}</td>
                    <td className="py-2.5 pr-3 text-ink-soft">{r.reference}</td>
                    <td className="py-2.5">
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-ok-700">
                        <span className="h-2 w-2 rounded-full bg-ok-600" /> In range
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink pt-3 text-sm">
            <span className="font-bold">70 of 70 results within reference range</span>
            <span className="font-mono text-xs text-ink-faint">npm test</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

/* ---------- AI, evaluated ---------- */

// From ml/reports (printed prescriptions, phone-photo capture).
const OCR_PHONE_RAW = 0.856;
const OCR_PHONE_PRE = 0.999;

const AI_RESULTS: {
  name: string;
  does: string;
  metric: string;
  format: 'pct' | 'score';
  baseline: { label: string; value: number };
  ours: { label: string; value: number };
  caveat: string;
}[] = [
  {
    name: 'Symptom triage',
    does: 'Suggests which kind of doctor to book from symptoms a patient types, and stops for emergencies.',
    metric: 'Accuracy, held-out test',
    format: 'pct',
    baseline: { label: 'Majority class', value: 0.184 },
    ours: { label: 'MediStore', value: 0.981 },
    caveat: 'On fresh, everyday phrasing it scores 68%, so it suggests a department and never a diagnosis.',
  },
  {
    name: 'Plain-English patient search',
    does: '“Patients on metformin with high BP” returns matching patients, with the evidence for each.',
    metric: 'F1, held-out queries',
    format: 'score',
    baseline: { label: 'Dense retrieval', value: 0.26 },
    ours: { label: 'MediStore', value: 1.0 },
    caveat: 'Drops to 0.75 on deliberately awkward queries; the screen always shows how a query was read.',
  },
  {
    name: 'History summary',
    does: 'A short narrative of recent visits, with problems and medications copied from the record.',
    metric: 'Medication recall, 40 patients',
    format: 'pct',
    baseline: { label: 'Language model alone', value: 0.76 },
    ours: { label: 'MediStore', value: 1.0 },
    caveat: 'Sentences naming a drug or condition not in the record are removed: none got through in testing.',
  },
  {
    name: 'Prescription OCR',
    does: 'Reads a phone photo of a paper prescription into fields a doctor or pharmacist confirms.',
    metric: 'Field accuracy, phone photos',
    format: 'pct',
    baseline: { label: 'Raw image', value: OCR_PHONE_RAW },
    ours: { label: 'With image processing', value: OCR_PHONE_PRE },
    caveat: 'Harsh photos with hard shadows are harder still; every field is checked by a person.',
  },
];

function ResultBar({ label, value, format, strong }: { label: string; value: number; format: 'pct' | 'score'; strong?: boolean }) {
  const shown = format === 'pct' ? `${(value * 100).toFixed(1)}%` : value.toFixed(2);
  return (
    <div className="grid grid-cols-[8.5rem_1fr_3.5rem] items-center gap-3 text-sm sm:grid-cols-[10rem_1fr_3.5rem]">
      <span className={strong ? 'font-bold text-ink' : 'text-ink-soft'}>{label}</span>
      <span className="h-2.5 rounded-full bg-paper ring-1 ring-inset ring-rule">
        <span className={clsx('block h-2.5 rounded-full', strong ? 'bg-ceil-600' : 'bg-rule-strong')} style={{ width: `${Math.max(2, value * 100)}%` }} />
      </span>
      <span className={clsx('text-right tabular-nums', strong ? 'font-bold' : 'text-ink-soft')}>{shown}</span>
    </div>
  );
}

function AiEvaluated() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-8 lg:py-28">
      <div className="grid gap-10 lg:grid-cols-[1fr_2fr] [&>*]:min-w-0">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <h2 className="max-w-[16ch] text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">AI that shows its work</h2>
          <p className="mt-4 max-w-prose text-ink-soft">
            Four features use machine learning. Each was measured against a simple baseline on public or synthetic data, never real
            patients, and each comes with the number that keeps it honest.
          </p>
          <p className="mt-4 text-sm text-ink-faint">
            Data: Synthea synthetic patients, a public symptom dataset, and prescriptions rendered and photographed in software.
          </p>
        </div>
        <ul className="divide-y divide-rule rounded-2xl bg-surface px-5 shadow-card ring-1 ring-rule sm:px-7">
          {AI_RESULTS.map((r) => (
            <li key={r.name} className="py-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-lg font-bold">{r.name}</h3>
                <span className="text-xs text-ink-faint">{r.metric}</span>
              </div>
              <p className="mt-1 text-sm text-ink-soft">{r.does}</p>
              <div className="mt-4 space-y-2">
                <ResultBar label={r.baseline.label} value={r.baseline.value} format={r.format} />
                <ResultBar label={r.ours.label} value={r.ours.value} format={r.format} strong />
              </div>
              <p className="mt-3 text-sm text-ink-soft">{r.caveat}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Page ---------- */

export function Landing() {
  return (
    <PublicFrame>
      <section className="paper-grid relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-10 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:pb-28 lg:pt-16 [&>*]:min-w-0">
          <div>
            <h1 className="max-w-[14ch] text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-5xl lg:text-[4rem]">
              Health records that know who’s allowed to read them.
            </h1>
            <p className="mt-6 max-w-[46ch] text-lg text-ink-soft">
              One chart per patient, shared with the doctors treating them, the pharmacist filling their prescription, and nobody
              else. Every look is logged, and the patient can read the log.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                to="/register"
                className="inline-flex h-12 items-center rounded-xl bg-ceil-600 px-6 font-medium text-white shadow-card hover:bg-ceil-700"
              >
                Create a patient account
              </Link>
              {DEMO_ENABLED && (
                <a
                  href="#demo"
                  className="inline-flex h-12 items-center rounded-xl bg-surface px-6 font-medium shadow-card ring-1 ring-rule hover:bg-ceil-50"
                >
                  Try a demo account
                </a>
              )}
            </div>
            <dl className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-rule pt-6">
              <div>
                <dt className="text-xs text-ink-faint">Roles</dt>
                <dd className="text-2xl font-extrabold">4</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-faint">Security tests</dt>
                <dd className="text-2xl font-extrabold">70</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-faint">Unlogged chart views</dt>
                <dd className="text-2xl font-extrabold">0</dd>
              </div>
            </dl>
          </div>
          <HeroCollage />
        </div>
      </section>

      <RoleShowcase />
      <Flow />
      <SecurityReport />
      <AiEvaluated />

      {DEMO_ENABLED && (
        <section id="demo" className="mx-auto max-w-6xl scroll-mt-8 px-4 py-20 sm:px-8 lg:py-28">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] [&>*]:min-w-0">
            <div>
              <h2 className="max-w-[16ch] text-3xl font-extrabold tracking-[-0.02em]">Sign in as anyone</h2>
              <p className="mt-3 max-w-prose text-ink-soft">
                The demo accounts share one set of records, so a note Dr. Chen writes shows up in Maya’s health record, and a
                prescription she writes appears in Sam’s pharmacy queue.
              </p>
            </div>
            <div className="rounded-2xl bg-surface px-5 py-2 shadow-card ring-1 ring-rule sm:px-6">
              <DemoAccounts />
            </div>
          </div>
        </section>
      )}
    </PublicFrame>
  );
}
