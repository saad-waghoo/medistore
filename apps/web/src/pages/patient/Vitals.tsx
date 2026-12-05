import { useMe } from '@/lib/auth';
import { PageHeader } from '@/components/ui';
import { VitalsPanel } from '@/components/clinical';

export default function Vitals() {
  const me = useMe();
  return (
    <>
      <PageHeader
        title="Vitals"
        description="Readings you log at home sit alongside the ones taken in clinic, so your doctor sees the whole picture."
      />
      <VitalsPanel patientId={me.id} canLog />
    </>
  );
}
