import { useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { loginSchema } from '@medistore/shared';
import { homeFor, useAuth } from '@/lib/auth';
import { formValues, useZodForm } from '@/lib/form';
import { DEMO_ENABLED } from '@/lib/demo';
import { Button, Field, FormError, Input } from '@/components/ui';
import { AuthFrame } from './AuthFrame';
import { DemoAccounts } from './DemoAccounts';

export function SignIn() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  const form = useRef<HTMLFormElement>(null);

  const { errors, formError, submitting, submitWith } = useZodForm(loginSchema, async (data) => {
    const me = await signIn(data);
    navigate(me.mustChangePassword ? '/password' : from && from.startsWith(homeFor(me.role)) ? from : homeFor(me.role), {
      replace: true,
    });
  });

  return (
    <AuthFrame aside={{ title: 'Welcome back to your chart.', body: 'Every sign-in is logged. After five wrong passwords the account locks for 15 minutes.' }}>
      <h1 className="text-3xl font-extrabold tracking-[-0.02em]">Sign in</h1>
      <p className="mt-2 text-ink-soft">
        New patient?{' '}
        <Link to="/register" className="font-medium text-ceil-700 underline underline-offset-4">
          Create an account
        </Link>
      </p>
      <form ref={form} onSubmit={submitWith(() => formValues(form.current!))} className="mt-8 flex flex-col gap-5" noValidate>
        <FormError message={formError} />
        <Field label="Email" error={errors.email}>
          {(p) => <Input {...p} name="email" type="email" autoComplete="username" autoFocus />}
        </Field>
        <Field label="Password" error={errors.password}>
          {(p) => <Input {...p} name="password" type="password" autoComplete="current-password" />}
        </Field>
        <Button type="submit" busy={submitting} className="mt-1 h-12">
          Sign in
        </Button>
        <p className="text-xs text-ink-faint">Doctors, pharmacists and administrators get their accounts from an administrator.</p>
      </form>
      {DEMO_ENABLED && (
        <div className="mt-12">
          <div className="flex items-center gap-4">
            <span className="h-px flex-1 bg-rule" />
            <h2 className="text-sm font-medium text-ink-soft">Or try a demo account</h2>
            <span className="h-px flex-1 bg-rule" />
          </div>
          <div className="mt-2 rounded-2xl bg-surface px-5 shadow-card ring-1 ring-rule">
            <DemoAccounts compact />
          </div>
        </div>
      )}
    </AuthFrame>
  );
}
