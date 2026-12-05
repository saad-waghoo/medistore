import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { ROLE_LABELS, type Me } from '@medistore/shared';
import { ApiError, api } from '@/lib/api';
import { useAuth, useMe } from '@/lib/auth';
import { fmtDate } from '@/lib/format';
import { Button, Field, FormError, Input, PageHeader, Section } from '@/components/ui';
import { useToast } from '@/components/toast';

export default function StaffAccount() {
  const me = useMe();
  const { setUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(me.name);
  const [phone, setPhone] = useState(me.staff?.phone ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: () => api.patch<Me>('/auth/me', { name, phone }),
    onSuccess: (u) => {
      setUser(u);
      toast('Account saved');
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not save'),
  });

  return (
    <>
      <PageHeader title="Account" description={`${ROLE_LABELS[me.role]} since ${fmtDate(me.createdAt)}.`} />
      <Section title="Details">
        <form
          className="grid max-w-2xl gap-5 py-2 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            save.mutate();
          }}
        >
          <div className="sm:col-span-2">
            <FormError message={error} />
          </div>
          <Field label="Full name">{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
          <Field label="Phone">{(p) => <Input {...p} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />}</Field>
          <Field label="Email" hint="Ask an administrator to change your sign-in email.">
            {(p) => <Input {...p} value={me.email} disabled />}
          </Field>
          {me.staff?.licenseNumber && (
            <Field label="License number">{(p) => <Input {...p} value={me.staff!.licenseNumber} disabled className="font-mono" />}</Field>
          )}
          <div className="sm:col-span-2">
            <Button type="submit" busy={save.isPending}>
              Save changes
            </Button>
          </div>
        </form>
      </Section>
      <Section title="Password">
        <p className="py-2 text-ink-soft">
          Changing your password signs you out on every other device.{' '}
          <Link to="/password" className="font-medium text-ceil-700 underline">
            Change password
          </Link>
        </p>
      </Section>
    </>
  );
}
