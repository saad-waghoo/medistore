import { Link } from 'react-router-dom';
import { clsx } from 'clsx';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts';
import { ShieldAlert, ShieldX } from 'lucide-react';
import { ROLES, ROLE_LABELS, type AdminStats, type AuditEvent, type Paginated } from '@medistore/shared';
import { api } from '@/lib/api';
import { fmtDateTime, fmtShortDate } from '@/lib/format';
import { ErrorNote, Loading, PageHeader, Section } from '@/components/ui';

function Stat({ label, value, note, tone }: { label: string; value: number; note?: string; tone?: 'restricted' | 'allergy' }) {
  return (
    <div>
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd
        className={clsx(
          'text-4xl font-medium tracking-[-0.02em]',
          tone === 'restricted' && 'text-restricted-700',
          tone === 'allergy' && 'text-allergy-700',
        )}
      >
        {value}
      </dd>
      {note && <dd className="mt-1 text-xs text-ink-faint">{note}</dd>}
    </div>
  );
}

function SignupTooltip({ active, payload }: TooltipProps<number, string>) {
  const p = payload?.[0]?.payload as { date: string; count: number } | undefined;
  if (!active || !p) return null;
  return (
    <div className="rounded-lg border border-rule bg-surface px-3 py-2 text-sm shadow-lift">
      <p className="text-xs text-ink-faint">{fmtShortDate(p.date)}</p>
      <p className="font-semibold">
        {p.count} new account{p.count === 1 ? '' : 's'}
      </p>
    </div>
  );
}

export default function Overview() {
  const stats = useQuery({ queryKey: ['admin-stats'], queryFn: () => api.get<AdminStats>('/admin/stats') });
  const flagged = useQuery({
    queryKey: ['admin-flagged'],
    queryFn: async () => {
      const [glass, denied] = await Promise.all([
        api.get<Paginated<AuditEvent>>('/admin/audit?action=chart.break_glass&pageSize=5'),
        api.get<Paginated<AuditEvent>>('/admin/audit?outcome=denied&pageSize=6'),
      ]);
      return { glass: glass.items, denied: denied.items };
    },
  });

  if (stats.isLoading) return <Loading />;
  if (stats.error) return <ErrorNote error={stats.error} />;
  const s = stats.data!;
  const total = ROLES.reduce((n, r) => n + s.users[r], 0);

  return (
    <>
      <PageHeader title="Overview" description="Who’s using MediStore, and anything in the access log that needs a second look." />

      <dl className="mb-12 grid grid-cols-2 gap-x-8 gap-y-6 border-y border-rule py-6 md:grid-cols-3 xl:grid-cols-5">
        <Stat label="People" value={total} note={ROLES.map((r) => `${s.users[r]} ${ROLE_LABELS[r].toLowerCase()}${s.users[r] === 1 ? '' : 's'}`).join(', ')} />
        <Stat label="Appointments" value={s.appointmentsThisWeek} note="Last 7 days and next 7 days" />
        <Stat label="Active prescriptions" value={s.activePrescriptions} />
        <Stat label="Emergency access" value={s.breakGlassLast30d} note="Last 30 days" tone={s.breakGlassLast30d ? 'restricted' : undefined} />
        <Stat label="Denied requests" value={s.deniedLast24h} note="Last 24 hours" tone={s.deniedLast24h ? 'allergy' : undefined} />
      </dl>

      <div className="grid gap-x-12 lg:grid-cols-[1.3fr_1fr] [&>*]:min-w-0">
        <Section title="New accounts, last 30 days">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.signupsByDay} margin={{ top: 12, right: 0, bottom: 0, left: -20 }} barCategoryGap={2}>
                <XAxis
                  dataKey="date"
                  tickFormatter={(d: string) => fmtShortDate(d)}
                  tick={{ fill: '#5E6675', fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: '#C3CAD5' }}
                  minTickGap={32}
                />
                <YAxis allowDecimals={false} tick={{ fill: '#5E6675', fontSize: 12 }} tickLine={false} axisLine={false} />
                <Tooltip content={<SignupTooltip />} cursor={{ fill: '#EEF7FE' }} />
                <Bar dataKey="count" fill="#1A7FC4" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>

        <div>
          <Section title="Emergency access" action={<Link to="/admin/audit?action=chart.break_glass" className="text-sm font-medium text-ceil-700">All</Link>}>
            <EventList events={flagged.data?.glass} icon="glass" empty="No emergency access used recently." />
          </Section>
          <Section title="Recently denied" action={<Link to="/admin/audit?outcome=denied" className="text-sm font-medium text-ceil-700">All</Link>}>
            <EventList events={flagged.data?.denied} icon="denied" empty="Nothing denied recently." />
          </Section>
        </div>
      </div>
    </>
  );
}

function EventList({ events, icon, empty }: { events?: AuditEvent[]; icon: 'glass' | 'denied'; empty: string }) {
  if (!events) return <Loading />;
  if (!events.length) return <p className="py-2 text-ink-soft">{empty}</p>;
  const Icon = icon === 'glass' ? ShieldAlert : ShieldX;
  return (
    <ul className="divide-y divide-rule">
      {events.map((e) => (
        <li key={e.id} className="flex gap-3 py-3">
          <Icon className={icon === 'glass' ? 'mt-0.5 h-4 w-4 shrink-0 text-restricted-600' : 'mt-0.5 h-4 w-4 shrink-0 text-allergy-600'} aria-hidden />
          <div className="min-w-0 text-sm">
            <p>
              <span className="font-semibold">{e.actor?.name ?? 'Unknown caller'}</span>{' '}
              <span className="text-ink-soft">{icon === 'glass' ? 'opened a chart in an emergency' : e.action}</span>
            </p>
            {e.reason && <p className="truncate text-ink-faint">{e.reason}</p>}
            <p className="text-xs text-ink-faint">{fmtDateTime(e.at)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

