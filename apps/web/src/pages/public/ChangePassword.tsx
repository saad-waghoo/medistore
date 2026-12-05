import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { changePasswordSchema, type Me } from '@medistore/shared';
import { api } from '@/lib/api';
import { homeFor, useAuth } from '@/lib/auth';
import { formValues, useZodForm } from '@/lib/form';
import { Button, Field, FormError, Input } from '@/components/ui';
import { useToast } from '@/components/toast';
import { AuthFrame } from './AuthFrame';

export function ChangePassword() {
  const { user, setUser, signOut } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const form = useRef<HTMLFormElement>(null);
  const { errors, formError, submitting, submitWith } = useZodForm(changePasswordSchema, async (data) => {
    const me = await api.post<Me>('/auth/password', data);
    setUser(me);
    toast('Password updated');
    navigate(homeFor(me.role), { replace: true });
  });

  return (
    <AuthFrame
      aside={{
        title: 'A password only you know.',
        body: 'Changing it signs you out on every other device straight away.',
      }}
    >
      <div className="max-w-md">
        <h1 className="text-3xl font-extrabold tracking-[-0.02em]">Set your own password</h1>
        <p className="mt-2 text-ink-soft">
          {user?.mustChangePassword
            ? `Welcome, ${user.name}. Your administrator gave you a temporary password; replace it before you continue.`
            : 'Changing your password signs you out on every other device.'}
        </p>
        <form ref={form} onSubmit={submitWith(() => formValues(form.current!))} className="mt-8 flex flex-col gap-5" noValidate>
          <FormError message={formError} />
          <Field label={user?.mustChangePassword ? 'Temporary password' : 'Current password'} error={errors.currentPassword}>
            {(p) => <Input {...p} name="currentPassword" type="password" autoComplete="current-password" />}
          </Field>
          <Field label="New password" error={errors.newPassword} hint="At least 10 characters with upper case, lower case and a number.">
            {(p) => <Input {...p} name="newPassword" type="password" autoComplete="new-password" />}
          </Field>
          <Button type="submit" busy={submitting}>
            Save password
          </Button>
          <Button type="button" variant="ghost" onClick={signOut}>
            Sign out instead
          </Button>
        </form>
      </div>
    </AuthFrame>
  );
}
