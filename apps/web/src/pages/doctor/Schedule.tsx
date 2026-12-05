import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import { useAppointments } from '@/lib/queries';
import { ErrorNote, Loading, PageHeader } from '@/components/ui';
import { AppointmentList } from '@/components/AppointmentList';

export default function Schedule() {
  const [when, setWhen] = useState<'upcoming' | 'past'>('upcoming');
  const { data, isLoading, error } = useAppointments(when);
  const navigate = useNavigate();
  return (
    <>
      <PageHeader
        title="Schedule"
        actions={
          <div className="flex rounded-lg bg-paper p-1 ring-1 ring-inset ring-rule" role="group">
            {(['upcoming', 'past'] as const).map((w) => (
              <button
                key={w}
                onClick={() => setWhen(w)}
                aria-pressed={when === w}
                className={clsx('rounded-md px-3 py-1.5 text-sm font-medium', when === w ? 'bg-surface shadow-lift' : 'text-ink-soft')}
              >
                {w === 'upcoming' ? 'Upcoming' : 'Past'}
              </button>
            ))}
          </div>
        }
      />
      {isLoading ? <Loading /> : error ? <ErrorNote error={error} /> : (
        <AppointmentList items={data!} perspective="doctor" onOpenPatient={(id) => navigate(`/doctor/patients/${id}`)} />
      )}
    </>
  );
}
