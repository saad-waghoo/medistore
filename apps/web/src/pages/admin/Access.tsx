import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api } from '@/lib/api';
import { fmtDate, fmtDateTime } from '@/lib/format';
import { Badge, Button, Empty, ErrorNote, Field, FormError, Loading, PageHeader, Section, Select } from '@/components/ui';
import { useToast } from '@/components/toast';
import type { AdminUserPage, CareLinkRow } from './types';

const SOURCE = {
  appointment: { label: 'Booked an appointment', tone: 'neutral' as const },
  admin: { label: 'Assigned by an admin', tone: 'ceil' as const },
  break_glass: { label: 'Emergency access', tone: 'restricted' as const },
};

export default function Access() {
  const qc = useQueryClient();
  const toast = useToast();
  const links = useQuery({ queryKey: ['care-links'], queryFn: () => api.get<CareLinkRow[]>('/admin/care-links') });
  const patients = useQuery({ queryKey: ['admin-users', 'patient', 'all'], queryFn: () => api.get<AdminUserPage>('/admin/users?role=patient&pageSize=100') });
  const doctors = useQuery({ queryKey: ['admin-users', 'doctor', 'all'], queryFn: () => api.get<AdminUserPage>('/admin/users?role=doctor&status=active&pageSize=100') });
  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const assign = useMutation({
    mutationFn: () => api.post('/admin/care-links', { patientId, doctorId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['care-links'] });
      toast('Doctor added to the care team');
      setPatientId('');
      setDoctorId('');
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not assign'),
  });
  const revoke = useMutation({
    mutationFn: (id: string) => api.del(`/admin/care-links/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['care-links'] });
      toast('Access removed');
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not remove access'),
  });

  return (
    <>
      <PageHeader
        title="Care team access"
        description="A doctor can open a patient’s chart only while one of these links is active. Removing a link closes the chart to them immediately."
      />
      <Section title="Assign a doctor to a patient">
        <form
          className="grid items-end gap-4 py-2 sm:grid-cols-[1fr_1fr_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            assign.mutate();
          }}
        >
          <Field label="Patient">
            {(p) => (
              <Select {...p} value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
                <option value="">Choose a patient</option>
                {patients.data?.items.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Doctor">
            {(p) => (
              <Select {...p} value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
                <option value="">Choose a doctor</option>
                {doctors.data?.items.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                    {u.specialty ? `, ${u.specialty}` : ''}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Button type="submit" busy={assign.isPending} disabled={!patientId || !doctorId}>
            Assign
          </Button>
        </form>
        <FormError message={error} />
      </Section>

      <Section title="Active links">
        {links.isLoading ? (
          <Loading />
        ) : links.error ? (
          <ErrorNote error={links.error} />
        ) : links.data!.length === 0 ? (
          <Empty title="No active links" />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="table-ruled min-w-[44rem]">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Patient</th>
                  <th>How</th>
                  <th>Since</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {links.data!.map((l) => (
                  <tr key={l.id}>
                    <td className="font-semibold">{l.doctor.name}</td>
                    <td>{l.patient.name}</td>
                    <td>
                      <Badge tone={SOURCE[l.source].tone}>{SOURCE[l.source].label}</Badge>
                      {l.expiresAt && <p className="mt-1 text-xs text-ink-faint">Ends {fmtDateTime(l.expiresAt)}</p>}
                      {l.reason && <p className="mt-1 max-w-xs text-xs text-ink-faint">“{l.reason}”</p>}
                    </td>
                    <td className="text-sm text-ink-soft">{fmtDate(l.createdAt)}</td>
                    <td className="text-right">
                      <Button size="sm" variant="ghost" onClick={() => revoke.mutate(l.id)} busy={revoke.isPending && revoke.variables === l.id}>
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
}
