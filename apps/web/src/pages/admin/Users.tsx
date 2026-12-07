import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { Copy, KeyRound, Search, UserPlus } from 'lucide-react';
import { ROLES, ROLE_LABELS, STAFF_ROLES, createStaffSchema, type Role } from '@medistore/shared';
import { ApiError, api, qs } from '@/lib/api';
import { useMe } from '@/lib/auth';
import { fmtDate, fmtRelative } from '@/lib/format';
import { useZodForm } from '@/lib/form';
import { Avatar, Badge, Button, Dialog, ErrorNote, Field, FormError, Input, Loading, PageHeader, Select } from '@/components/ui';
import { useToast } from '@/components/toast';
import type { AdminUser, AdminUserPage } from './types';

export default function Users() {
  const me = useMe();
  const qc = useQueryClient();
  const toast = useToast();
  const [role, setRole] = useState<Role | ''>('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [issued, setIssued] = useState<{ user: AdminUser; temporaryPassword: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const users = useQuery({
    queryKey: ['admin-users', role, q, page],
    queryFn: () => api.get<AdminUserPage>(`/admin/users${qs({ role, q, page, pageSize: 20 })}`),
    placeholderData: (prev) => prev,
  });

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'active' | 'disabled' }) => api.patch<AdminUser>(`/admin/users/${id}/status`, { status }),
    onSuccess: (u) => {
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      toast(u.status === 'disabled' ? `${u.name} disabled and signed out everywhere` : `${u.name} re-enabled`);
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not update the account'),
  });
  const reset = useMutation({
    mutationFn: (id: string) => api.post<{ user: AdminUser; temporaryPassword: string }>(`/admin/users/${id}/reset-password`),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      setIssued(res);
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not reset the password'),
  });

  const data = users.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <PageHeader
        title="People"
        description="Patients register themselves. Staff accounts are created here and start on a one-time temporary password."
        actions={
          <Button onClick={() => setCreating(true)}>
            <UserPlus className="h-4 w-4" aria-hidden /> Add staff member
          </Button>
        }
      />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by role">
          {(['', ...ROLES] as const).map((r) => (
            <button
              key={r || 'all'}
              aria-pressed={role === r}
              onClick={() => {
                setRole(r);
                setPage(1);
              }}
              className={clsx(
                'rounded-full px-3 py-1 text-sm font-medium ring-1 ring-inset',
                role === r ? 'bg-ink text-white ring-ink' : 'text-ink-soft ring-rule-strong hover:bg-surface',
              )}
            >
              {r ? `${ROLE_LABELS[r]}s` : 'Everyone'}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:ml-auto sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            type="search"
            placeholder="Name or email…"
            autoComplete="off"
            spellCheck={false}
            className="pl-9"
            aria-label="Search people"
          />
        </div>
      </div>
      <FormError message={error} />

      {users.isLoading ? (
        <Loading />
      ) : users.error ? (
        <ErrorNote error={users.error} />
      ) : (
        <>
          <div className="relative overflow-x-auto">
            <table className="table-ruled min-w-[48rem]">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Last sign-in</th>
                  <th>Status</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {data!.items.map((u) => (
                  <tr key={u.id} className={u.status === 'disabled' ? 'opacity-60' : undefined}>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} />
                        <div>
                          <p className="font-semibold">{u.name}</p>
                          <p className="text-xs text-ink-faint">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="text-sm">
                      {ROLE_LABELS[u.role]}
                      {u.specialty && <span className="block text-xs text-ink-faint">{u.specialty}</span>}
                    </td>
                    <td className="text-sm text-ink-soft">{u.lastLoginAt ? fmtRelative(u.lastLoginAt) : `Never (joined ${fmtDate(u.createdAt)})`}</td>
                    <td>
                      {u.status === 'disabled' ? (
                        <Badge>Disabled</Badge>
                      ) : u.mustChangePassword ? (
                        <Badge tone="caution">Temporary password</Badge>
                      ) : (
                        <Badge tone="ok">Active</Badge>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-right">
                      {u.id !== me.id && (
                        <>
                          <Button size="sm" variant="ghost" onClick={() => reset.mutate(u.id)} busy={reset.isPending && reset.variables === u.id}>
                            <KeyRound className="h-4 w-4" aria-hidden /> Reset password
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setStatus.mutate({ id: u.id, status: u.status === 'active' ? 'disabled' : 'active' })}
                          >
                            {u.status === 'active' ? 'Disable' : 'Enable'}
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center justify-between text-sm text-ink-soft">
            <span>
              {data!.total} {data!.total === 1 ? 'person' : 'people'}
            </span>
            {pages > 1 && (
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  Previous
                </Button>
                <span>
                  Page {page} of {pages}
                </span>
                <Button size="sm" variant="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                  Next
                </Button>
              </div>
            )}
          </div>
        </>
      )}

      <CreateStaffDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(res) => {
          setCreating(false);
          setIssued(res);
          qc.invalidateQueries({ queryKey: ['admin-users'] });
        }}
      />
      <Dialog
        open={Boolean(issued)}
        onClose={() => setIssued(null)}
        title={`Temporary password for ${issued?.user.name}`}
        description="Shown once only. Pass it on securely; they’ll be asked to choose their own the first time they sign in."
      >
        {issued && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3 rounded-xl bg-paper px-4 py-3 ring-1 ring-inset ring-rule">
              <span className="break-all font-mono text-lg font-semibold">{issued.temporaryPassword}</span>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => navigator.clipboard.writeText(issued.temporaryPassword).then(() => toast('Copied'))}
              >
                <Copy className="h-4 w-4" aria-hidden /> Copy
              </Button>
            </div>
            <p className="text-sm text-ink-soft">
              Sign-in email: <span className="font-medium text-ink">{issued.user.email}</span>
            </p>
            <div className="flex justify-end">
              <Button onClick={() => setIssued(null)}>Done</Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}

function CreateStaffDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (res: { user: AdminUser; temporaryPassword: string }) => void;
}) {
  const blank = { name: '', email: '', role: 'doctor', specialty: '', licenseNumber: '' };
  const [v, setV] = useState(blank);
  const { errors, formError, submitting, submitWith } = useZodForm(createStaffSchema, async (data) => {
    const res = await api.post<{ user: AdminUser; temporaryPassword: string }>('/admin/users', data);
    setV(blank);
    onCreated(res);
  });
  return (
    <Dialog open={open} onClose={onClose} title="Add a staff member">
      <form
        noValidate
        onSubmit={submitWith(() => ({ ...v, specialty: v.specialty || undefined, licenseNumber: v.licenseNumber || undefined }))}
        className="grid gap-4 sm:grid-cols-2"
      >
        <div className="sm:col-span-2">
          <FormError message={formError} />
        </div>
        <Field label="Full name" error={errors.name} className="sm:col-span-2">
          {(p) => <Input {...p} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />}
        </Field>
        <Field label="Work email" error={errors.email} className="sm:col-span-2">
          {(p) => <Input {...p} type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />}
        </Field>
        <Field label="Role" error={errors.role}>
          {(p) => (
            <Select {...p} value={v.role} onChange={(e) => setV({ ...v, role: e.target.value })}>
              {STAFF_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="License number" error={errors.licenseNumber} hint="Optional">
          {(p) => <Input {...p} value={v.licenseNumber} onChange={(e) => setV({ ...v, licenseNumber: e.target.value })} />}
        </Field>
        {v.role === 'doctor' && (
          <Field label="Specialty" error={errors.specialty} className="sm:col-span-2">
            {(p) => <Input {...p} value={v.specialty} onChange={(e) => setV({ ...v, specialty: e.target.value })} placeholder="e.g. Family medicine" />}
          </Field>
        )}
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" busy={submitting}>
            Create account
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
