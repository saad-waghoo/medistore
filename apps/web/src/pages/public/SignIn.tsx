import { useEffect, useRef } from 'react';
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
  const demo = useRef<HTMLDivElement>(null);
  const toDemo = DEMO_ENABLED && location.hash === '#demo';

  // The landing page's "Try a demo account" links here: bring the demo accounts into view.
  useEffect(() => {
    if (toDemo) demo.current?.scrollIntoView({ block: 'start' });
  }, [toDemo]);

  const { errors, formError, submitting, submitWith } = useZodForm(loginSchema, async (data) => {
    const me = await signIn(data);
    navigate(me.mustChangePassword ? '/password' : from && from.startsWith(homeFor(me.role)) ? from : homeFor(me.role), {
      replace: true,
    });
  });

  return (
    <AuthFrame aside={{ title: 'Welcome back to your chart.', body: 'Every sign-in is logged. After five wrong passwords the account locks for 15 minutes.' }}>
      <h1 className="text-3xl font-medium tracking-[-0.02em]">Sign in</h1>
      <p className="mt-2 text-ink-soft">
        New patient?{' '}
        <Link to="/register" className="font-medium text-ceil-700 underline underline-offset-4">
          Create an account
        </Link>
      </p>
      <form ref={form} onSubmit={submitWith(() => formValues(form.current!))} className="mt-8 flex flex-col gap-5" noValidate>
        <FormError message={formError} />
        <Field label="Email" error={errors.email}>
          {(p) => <Input {...p} name="email" type="email" autoComplete="username" autoFocus={!toDemo} />}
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
        <div id="demo" ref={demo} className="mt-12 scroll-mt-6">
          <div className="flex items-center gap-4">
            <span className="h-px flex-1 bg-rule" />
            <h2 className="text-sm font-medium text-ink-soft">Or try a demo account</h2>
            <span className="h-px flex-1 bg-rule" />
          </div>
          <div className="mt-2 rounded-xl bg-surface px-5 shadow-card ring-1 ring-rule">
            <DemoAccounts compact />
          </div>
        </div>
      )}
    </AuthFrame>
  );
}
