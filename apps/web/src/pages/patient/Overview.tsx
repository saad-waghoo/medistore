import { Link } from 'react-router-dom';
import { Activity, CalendarDays } from 'lucide-react';
import { Sparkline } from '@/components/Sparkline';
import { useMe } from '@/lib/auth';
import { useAppointments, useChart, usePrescriptions, useRecords, useVitals } from '@/lib/queries';
import { fmtDate, fmtDay, fmtRelative, fmtTime } from '@/lib/format';
import { APPOINTMENT_STATUS } from '@/lib/labels';
import { Badge, ErrorNote, Loading, Section } from '@/components/ui';
import { Wristband } from '@/components/Wristband';
import { FillsMeter } from '@/components/clinical';
import { formatVital } from '@/components/VitalsChart';
import { VITAL_META, type VitalType } from '@medistore/shared';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Overview() {
  const me = useMe();
  const chart = useChart(me.id);
  const appts = useAppointments('upcoming');
  const rx = usePrescriptions(me.id);
  const vitals = useVitals(me.id);
  const records = useRecords(me.id);

  if (chart.isLoading) return <Loading />;
  if (chart.error) return <ErrorNote error={chart.error} />;
  const p = chart.data!.patient;
  const next = appts.data?.find((a) => a.status === 'confirmed' || a.status === 'requested');
  const active = rx.data?.filter((r) => r.status === 'active') ?? [];
  const latestByType = new Map<VitalType, (typeof vitals.data & object)[number]>();
  for (const v of vitals.data ?? []) latestByType.set(v.type, v);

  const tiles = [...latestByType.entries()].slice(0, 4);

  return (
    <>
      <header className="paper-grid -mx-4 -mt-8 mb-10 border-b border-rule bg-surface px-4 pb-8 pt-8 sm:-mx-8 sm:px-8 lg:-mx-12 lg:-mt-10 lg:px-12 lg:pt-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-ink-faint">{fmtDay(new Date().toISOString())}</p>
              <h1 className="mt-1 text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
                {greeting()}, {me.name.split(' ')[0]}
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/me/appointments" className="inline-flex h-10 items-center gap-2 rounded-lg bg-ceil-600 px-4 text-sm font-medium text-white hover:bg-ceil-700">
                <CalendarDays className="h-4 w-4" aria-hidden /> Book a visit
              </Link>
              <Link to="/me/vitals" className="inline-flex h-10 items-center gap-2 rounded-lg bg-surface px-4 text-sm font-medium ring-1 ring-rule-strong hover:bg-ceil-50">
                <Activity className="h-4 w-4" aria-hidden /> Log a reading
              </Link>
            </div>
          </div>
          <Wristband id={p.id} name={p.name} dateOfBirth={p.dateOfBirth} sex={p.sex} bloodType={p.bloodType} allergies={p.allergies} />
        </div>
      </header>

      {tiles.length > 0 && (
        <section aria-label="Latest readings" className="mb-12 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {tiles.map(([type, v]) => {
            const series = (vitals.data ?? []).filter((x) => x.type === type).slice(-12);
            return (
              <Link
                key={type}
                to="/me/vitals"
                className="group rounded-2xl bg-surface p-4 shadow-card ring-1 ring-rule transition-shadow hover:ring-ceil-200"
              >
                <p className="text-sm text-ink-soft">{VITAL_META[type].label}</p>
                <p className="mt-1">
                  <span className="text-2xl font-extrabold tracking-[-0.02em]">{formatVital(v)}</span>{' '}
                  <span className="text-sm text-ink-faint">{VITAL_META[type].unit}</span>
                </p>
                <Sparkline
                  values={series.map((x) => x.value)}
                  className="mt-3 h-8 w-full"
                  label={`${VITAL_META[type].label} over the last ${series.length} readings`}
                />
                <p className="mt-2 text-xs text-ink-faint">{fmtRelative(v.measuredAt)}</p>
              </Link>
            );
          })}
        </section>
      )}

      <div className="grid gap-x-12 lg:grid-cols-[1.4fr_1fr] [&>*]:min-w-0">
        <div>
          <Section title="Next appointment" action={<Link to="/me/appointments" className="text-sm font-medium text-ceil-700">All appointments</Link>}>
            {next ? (
              <div className="flex items-start gap-4 py-2">
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-night text-center leading-none text-white">
                  <div>
                    <p className="text-xs text-white/70">{new Date(next.startsAt).toLocaleDateString(undefined, { month: 'short' })}</p>
                    <p className="text-2xl font-extrabold">{new Date(next.startsAt).getDate()}</p>
                  </div>
                </div>
                <div>
                  <p className="font-bold">
                    {fmtDay(next.startsAt)} at {fmtTime(next.startsAt)}
                  </p>
                  <p className="text-ink-soft">
                    {next.doctor.name}
                    {next.doctor.specialty && `, ${next.doctor.specialty}`}
                  </p>
                  <p className="mt-1 text-sm text-ink-faint">{next.reason}</p>
                  <Badge tone={APPOINTMENT_STATUS[next.status].tone} className="mt-2">
                    {APPOINTMENT_STATUS[next.status].label}
                  </Badge>
                </div>
              </div>
            ) : (
              <p className="py-2 text-ink-soft">Nothing booked.</p>
            )}
          </Section>

          <Section title="Current medications" action={<Link to="/me/medications" className="text-sm font-medium text-ceil-700">Medication history</Link>}>
            {active.length ? (
              <ul className="divide-y divide-rule">
                {active.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-bold">
                        {r.medication.name} <span className="font-normal">{r.medication.strength}</span>
                      </p>
                      <p className="text-sm text-ink-soft">{r.sig}</p>
                    </div>
                    <FillsMeter rx={r} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-2 text-ink-soft">No active prescriptions.</p>
            )}
          </Section>
        </div>

        <div>
          <Section title="Recently added to your record" action={<Link to="/me/records" className="text-sm font-medium text-ceil-700">Health record</Link>}>
            <ol className="relative ml-1.5 border-l-2 border-ceil-100">
              {(records.data ?? []).slice(0, 5).map((r) => (
                <li key={r.id} className="relative py-3 pl-5">
                  <span className="absolute -left-[7px] top-[1.15rem] h-3 w-3 rounded-full bg-ceil-600 ring-4 ring-paper" aria-hidden />
                  <p className="font-medium">{r.title}</p>
                  <p className="text-sm text-ink-faint">
                    {fmtDate(r.occurredAt)}, {r.author.name}
                  </p>
                </li>
              ))}
              {records.data?.length === 0 && <li className="py-2 pl-5 text-ink-soft">Nothing yet.</li>}
            </ol>
          </Section>
        </div>
      </div>
    </>
  );
}
