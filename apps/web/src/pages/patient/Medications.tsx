import { useMe } from '@/lib/auth';
import { usePrescriptions } from '@/lib/queries';
import { ErrorNote, Loading, PageHeader, Section } from '@/components/ui';
import { PrescriptionTable } from '@/components/clinical';

export default function Medications() {
  const me = useMe();
  const { data, isLoading, error } = usePrescriptions(me.id);
  if (isLoading) return <Loading />;
  if (error) return <ErrorNote error={error} />;
  const active = data!.filter((r) => r.status === 'active');
  const past = data!.filter((r) => r.status !== 'active');
  return (
    <>
      <PageHeader
        title="Medications"
        description="Give the Rx number to any pharmacist on the MediStore network to collect a fill."
      />
      <Section title="Taking now">
        <PrescriptionTable items={active} />
      </Section>
      {past.length > 0 && (
        <Section title="Stopped or finished">
          <PrescriptionTable items={past} />
        </Section>
      )}
    </>
  );
}
