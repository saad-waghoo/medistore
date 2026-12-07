import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { ShieldAlert, Search } from 'lucide-react';
import { breakGlassByEmailSchema, type PatientSearchResult } from '@medistore/shared';
import { PatientAsk, PatientAskResults } from '@/components/ai';
import { api } from '@/lib/api';
import { age, fmtDate, fmtTime } from '@/lib/format';
import { useZodForm } from '@/lib/form';
import { useMyPatients } from '@/lib/queries';
import { Avatar, Badge, Button, Dialog, Empty, ErrorNote, Field, FormError, Input, Loading, PageHeader, Textarea } from '@/components/ui';

export default function Patients() {
  const [q, setQ] = useState('');
  const { data, isLoading, error } = useMyPatients(q);
  const [emergency, setEmergency] = useState(false);
  const [ask, setAsk] = useState<PatientSearchResult | null>(null);

  return (
    <>
      <PageHeader
        title="My patients"
        description="Patients appear here once they book with you or an administrator adds you to their care team."
        actions={
          <Button variant="restricted" onClick={() => setEmergency(true)}>
            <ShieldAlert className="h-4 w-4" aria-hidden /> Emergency access
          </Button>
        }
      />
      <PatientAsk onResult={setAsk} />
      {ask && <PatientAskResults result={ask} onClear={() => setAsk(null)} />}
      <h2 className="mb-3 text-lg">{ask ? 'Everyone on your care team' : 'Your care team'}</h2>
      <div className="relative mb-6 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
        <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name or email…" autoComplete="off" spellCheck={false} className="pl-9" aria-label="Filter patients" />
      </div>
      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorNote error={error} />
      ) : data!.length === 0 ? (
        <Empty title={q ? 'No matching patients' : 'No patients yet'}>
          {q ? 'Only patients on your care team are searchable.' : 'When a patient books with you, they’ll be listed here.'}
        </Empty>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="table-ruled min-w-[40rem]">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Age</th>
                <th>Allergies</th>
                <th>Next visit</th>
                <th>Access</th>
              </tr>
            </thead>
            <tbody>
              {data!.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link to={`/doctor/patients/${p.id}`} className="flex items-center gap-3 font-semibold hover:underline">
                      <Avatar name={p.name} />
                      <span>
                        {p.name}
                        <span className="block text-xs font-normal text-ink-faint">{p.email}</span>
                      </span>
                    </Link>
                  </td>
                  <td>{age(p.dateOfBirth) ?? '—'}</td>
                  <td>{p.allergyCount ? <Badge tone="allergy">{p.allergyCount} recorded</Badge> : <span className="text-sm text-ink-faint">None known</span>}</td>
                  <td className="text-sm">{p.nextAppointmentAt ? `${fmtDate(p.nextAppointmentAt)}, ${fmtTime(p.nextAppointmentAt)}` : <span className="text-ink-faint">—</span>}</td>
                  <td>
                    {p.access?.source === 'break_glass' ? (
                      <Badge tone="restricted">Emergency until {fmtTime(p.access.expiresAt!)}</Badge>
                    ) : p.access?.source === 'admin' ? (
                      <Badge tone="ceil">Assigned</Badge>
                    ) : (
                      <Badge>Booked with you</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <BreakGlassDialog open={emergency} onClose={() => setEmergency(false)} />
    </>
  );
}

function BreakGlassDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('');
  const grant = useMutation({
    mutationFn: (body: unknown) => api.post<{ patientId: string }>('/patients/break-glass', body),
    onSuccess: ({ patientId }) => navigate(`/doctor/patients/${patientId}`),
  });
  const { errors, formError, submitting, submitWith } = useZodForm(breakGlassByEmailSchema, (d) => grant.mutateAsync(d));

  return (
    <Dialog
      open={open}
      onClose={onClose}
      tone="restricted"
      title="Open a chart in an emergency"
      description="For a patient who isn’t on your care team. Access lasts four hours, your reason is recorded, and the patient and your administrator both see that you used it."
    >
      <form onSubmit={submitWith(() => ({ email, reason }))} className="flex flex-col gap-4" noValidate>
        <FormError message={formError} />
        <Field label="Patient’s email" error={errors.email} hint="Exact match only; there’s no browsing of other patients.">
          {(p) => <Input {...p} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Field label="Why you need access now" error={errors.reason}>
          {(p) => (
            <Textarea {...p} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Unresponsive in ED, need medication and allergy history before treatment" />
          )}
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="restricted" busy={submitting}>
            Open chart with emergency access
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
