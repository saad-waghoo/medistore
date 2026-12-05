import { useNavigate } from 'react-router-dom';
import { useMe } from '@/lib/auth';
import { useAppointments } from '@/lib/queries';
import { fmtDay } from '@/lib/format';
import { ErrorNote, Loading, Section } from '@/components/ui';
import { AppointmentList } from '@/components/AppointmentList';

export default function Today() {
  const me = useMe();
  const navigate = useNavigate();
  const { data, isLoading, error } = useAppointments('all');
  if (isLoading) return <Loading />;
  if (error) return <ErrorNote error={error} />;

  const today = new Date().toDateString();
  const todays = data!.filter((a) => new Date(a.startsAt).toDateString() === today && a.status !== 'cancelled');
  const now = Date.now();
  const requests = data!.filter((a) => a.status === 'requested' && new Date(a.startsAt).getTime() > now);
  const later = data!
    .filter((a) => new Date(a.startsAt).getTime() > now && new Date(a.startsAt).toDateString() !== today && a.status === 'confirmed')
    .slice(0, 8);
  const open = (id: string) => navigate(`/doctor/patients/${id}`);

  return (
    <>
      <header className="paper-grid -mx-4 -mt-8 mb-10 border-b border-rule bg-surface px-4 pb-8 pt-8 sm:-mx-8 sm:px-8 lg:-mx-12 lg:-mt-10 lg:px-12 lg:pt-10">
        <p className="text-sm text-ink-faint">{fmtDay(new Date().toISOString())}</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
          {new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening'}, Dr. {me.name.split(' ').pop()}
        </h1>
        <p className="mt-1 text-ink-soft">{me.staff?.specialty}</p>
        <dl className="mt-6 grid max-w-2xl grid-cols-3 gap-4">
          {[
            { label: 'Patients today', value: todays.length },
            { label: 'Still to see', value: todays.filter((a) => new Date(a.endsAt).getTime() > Date.now() && a.status === 'confirmed').length },
            { label: 'Requests waiting', value: requests.length, tone: requests.length > 0 },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl bg-surface px-4 py-3 shadow-card ring-1 ring-rule">
              <dt className="text-xs text-ink-soft">{s.label}</dt>
              <dd className={s.tone ? 'text-3xl font-extrabold text-caution-800' : 'text-3xl font-extrabold'}>{s.value}</dd>
            </div>
          ))}
        </dl>
      </header>
      <Section title="Today">
        <AppointmentList
          timeline
          items={todays}
          perspective="doctor"
          onOpenPatient={open}
          emptyTitle="No one booked today"
          emptyText="Confirmed requests for today will show here."
        />
      </Section>
      {requests.length > 0 && (
        <Section title="Waiting for you to confirm">
          <AppointmentList items={requests} perspective="doctor" onOpenPatient={open} />
        </Section>
      )}
      <Section title="Coming up">
        <AppointmentList items={later} perspective="doctor" onOpenPatient={open} emptyTitle="Nothing else confirmed" />
      </Section>
    </>
  );
}
