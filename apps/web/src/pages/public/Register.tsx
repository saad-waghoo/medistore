import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SEXES, registerSchema } from '@medistore/shared';
import { useAuth } from '@/lib/auth';
import { formValues, useZodForm } from '@/lib/form';
import { Button, Field, FormError, Input, Select } from '@/components/ui';
import { AuthFrame } from './AuthFrame';

const SEX_LABELS: Record<(typeof SEXES)[number], string> = {
  female: 'Female',
  male: 'Male',
  intersex: 'Intersex',
  unspecified: 'Prefer not to say',
};

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const form = useRef<HTMLFormElement>(null);
  const { errors, formError, submitting, submitWith } = useZodForm(registerSchema, async (data) => {
    await register(data);
    navigate('/me/profile', { replace: true, state: { welcome: true } });
  });

  return (
    <AuthFrame
      aside={{
        title: 'One chart, and you decide who sees it.',
        body: 'Booking with a doctor opens your chart to them. Every look after that shows up in your access log.',
      }}
    >
      <div>
        <h1 className="text-3xl font-extrabold tracking-[-0.02em]">Create your patient account</h1>
        <p className="mt-2 text-ink-soft">
          Already registered? <Link to="/signin" className="font-medium text-ceil-700 underline underline-offset-4">Sign in</Link>.
          Doctors and pharmacists get their accounts from an administrator.
        </p>

        <form ref={form} onSubmit={submitWith(() => formValues(form.current!))} className="mt-8 grid gap-5 sm:grid-cols-2" noValidate>
          <div className="sm:col-span-2">
            <FormError message={formError} />
          </div>
          <Field label="Full name" error={errors.name} className="sm:col-span-2">
            {(p) => <Input {...p} name="name" autoComplete="name" />}
          </Field>
          <Field label="Email" error={errors.email} className="sm:col-span-2">
            {(p) => <Input {...p} name="email" type="email" autoComplete="email" />}
          </Field>
          <Field label="Date of birth" error={errors.dateOfBirth}>
            {(p) => <Input {...p} name="dateOfBirth" type="date" autoComplete="bday" max={new Date().toISOString().slice(0, 10)} />}
          </Field>
          <Field label="Sex" error={errors.sex}>
            {(p) => (
              <Select {...p} name="sex" defaultValue="unspecified">
                {SEXES.map((s) => (
                  <option key={s} value={s}>
                    {SEX_LABELS[s]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Phone" error={errors.phone} hint="Optional. Used by your clinic to reach you." className="sm:col-span-2">
            {(p) => <Input {...p} name="phone" type="tel" autoComplete="tel" />}
          </Field>
          <Field
            label="Password"
            error={errors.password}
            hint="At least 10 characters with upper case, lower case and a number."
            className="sm:col-span-2"
          >
            {(p) => <Input {...p} name="password" type="password" autoComplete="new-password" />}
          </Field>
          <Button type="submit" busy={submitting} className="h-12 sm:col-span-2">
            Create account
          </Button>
        </form>
      </div>
    </AuthFrame>
  );
}
