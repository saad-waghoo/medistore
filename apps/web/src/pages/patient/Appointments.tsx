import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { useAppointments, useDoctors } from '@/lib/queries';
import { Button, ErrorNote, Loading, PageHeader, Section } from '@/components/ui';
import { AppointmentList } from '@/components/AppointmentList';
import { BookingDialog } from '@/components/BookingDialog';

export default function Appointments() {
  const upcoming = useAppointments('upcoming');
  const past = useAppointments('past');
  const doctors = useDoctors();
  const [booking, setBooking] = useState(false);

  return (
    <>
      <PageHeader
        title="Appointments"
        description="Requests go to the doctor to confirm. Booking with a doctor also gives them access to your chart."
        actions={
          <Button onClick={() => setBooking(true)}>
            <CalendarPlus className="h-4 w-4" aria-hidden /> Book a visit
          </Button>
        }
      />
      <Section title="Coming up">
        {upcoming.isLoading ? <Loading /> : upcoming.error ? <ErrorNote error={upcoming.error} /> : (
          <AppointmentList items={upcoming.data!} perspective="patient" emptyTitle="Nothing booked" emptyText="Book a visit and it will appear here." />
        )}
      </Section>
      <Section title="Past">
        {past.data && <AppointmentList items={past.data.filter((a) => new Date(a.startsAt) < new Date())} perspective="patient" emptyTitle="No past visits" />}
      </Section>
      {doctors.data && <BookingDialog open={booking} onClose={() => setBooking(false)} doctors={doctors.data} />}
    </>
  );
}
