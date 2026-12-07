import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { ALLERGY_SEVERITIES, BLOOD_TYPES, SEXES, type Allergy, type Me } from '@medistore/shared';
import { ApiError, api } from '@/lib/api';
import { useAuth, useMe } from '@/lib/auth';
import { Button, Field, FormError, Input, PageHeader, Section, Select } from '@/components/ui';
import { useToast } from '@/components/toast';

export default function Profile() {
  const me = useMe();
  const { setUser } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const welcome = (useLocation().state as { welcome?: boolean } | null)?.welcome;
  const p = me.patient!;

  const [draft, setDraft] = useState(() => ({
    name: me.name,
    phone: p.phone,
    address: p.address,
    bloodType: p.bloodType ?? '',
    sex: p.sex,
    conditions: p.conditions.join('\n'),
    allergies: p.allergies.map((a) => ({ ...a })),
    emergencyContact: { ...p.emergencyContact },
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  useEffect(() => setErrors({}), [draft]);

  const save = useMutation({
    mutationFn: () =>
      api.patch<Me>('/auth/me', {
        name: draft.name,
        phone: draft.phone,
        address: draft.address,
        bloodType: draft.bloodType || null,
        sex: draft.sex,
        conditions: draft.conditions.split('\n').map((c) => c.trim()).filter(Boolean),
        allergies: draft.allergies.filter((a) => a.substance.trim()),
        emergencyContact: draft.emergencyContact,
      }),
    onSuccess: (updated) => {
      setUser(updated);
      qc.invalidateQueries({ queryKey: ['chart', me.id] });
      toast('Profile saved');
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setErrors(err.fields);
        setFormError(err.message);
      } else setFormError('Could not reach MediStore. Try again.');
    },
  });

  const setAllergy = (i: number, patch: Partial<Allergy>) =>
    setDraft((d) => ({ ...d, allergies: d.allergies.map((a, j) => (j === i ? { ...a, ...patch } : a)) }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setFormError(null);
        save.mutate();
      }}
      noValidate
    >
      <PageHeader
        title={welcome ? 'Welcome to MediStore' : 'Profile and allergies'}
        description={
          welcome
            ? 'Add your allergies now. They print on your band at the top of your chart and on every prescription a pharmacist fills.'
            : 'Your allergies appear on every chart view and every prescription a pharmacist sees.'
        }
        actions={<Button type="submit" busy={save.isPending}>Save changes</Button>}
      />
      <div className="mb-6">
        <FormError message={formError} />
      </div>

      <Section
        title="Allergies"
        action={
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setDraft((d) => ({ ...d, allergies: [...d.allergies, { substance: '', reaction: '', severity: 'moderate' }] }))}
          >
            <Plus className="h-4 w-4" aria-hidden /> Add allergy
          </Button>
        }
      >
        {draft.allergies.length === 0 ? (
          <p className="py-2 text-ink-soft">No known allergies. Add one if a medicine, food or material has ever caused a reaction.</p>
        ) : (
          <ul className="flex flex-col gap-4 py-2">
            {draft.allergies.map((a, i) => (
              <li key={i} className="grid items-end gap-3 border-l-4 border-allergy-600 pl-4 sm:grid-cols-[1fr_1fr_10rem_auto]">
                <Field label="Substance" error={errors[`allergies.${i}.substance`]}>
                  {(p) => <Input {...p} value={a.substance} onChange={(e) => setAllergy(i, { substance: e.target.value })} placeholder="e.g. Penicillin" />}
                </Field>
                <Field label="Reaction">
                  {(p) => <Input {...p} value={a.reaction} onChange={(e) => setAllergy(i, { reaction: e.target.value })} placeholder="e.g. Hives" />}
                </Field>
                <Field label="Severity">
                  {(p) => (
                    <Select {...p} value={a.severity} onChange={(e) => setAllergy(i, { severity: e.target.value as Allergy['severity'] })}>
                      {ALLERGY_SEVERITIES.map((s) => (
                        <option key={s} value={s} className="capitalize">
                          {s[0]!.toUpperCase() + s.slice(1)}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Button
                  type="button"
                  variant="ghost"
                  aria-label={`Remove ${a.substance || 'allergy'}`}
                  onClick={() => setDraft((d) => ({ ...d, allergies: d.allergies.filter((_, j) => j !== i) }))}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="About you">
        <div className="grid gap-5 py-2 sm:grid-cols-2">
          <Field label="Full name" error={errors.name}>
            {(p) => <Input {...p} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} autoComplete="name" />}
          </Field>
          <Field label="Phone" error={errors.phone}>
            {(p) => <Input {...p} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} type="tel" />}
          </Field>
          <Field label="Address" error={errors.address} className="sm:col-span-2">
            {(p) => <Input {...p} value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} autoComplete="street-address" />}
          </Field>
          <Field label="Blood type">
            {(p) => (
              <Select {...p} value={draft.bloodType} onChange={(e) => setDraft({ ...draft, bloodType: e.target.value })}>
                <option value="">Not known</option>
                {BLOOD_TYPES.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Sex">
            {(p) => (
              <Select {...p} value={draft.sex} onChange={(e) => setDraft({ ...draft, sex: e.target.value })}>
                {SEXES.map((s) => (
                  <option key={s} value={s}>
                    {s === 'unspecified' ? 'Prefer not to say' : s[0]!.toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Long-term conditions" hint="One per line." className="sm:col-span-2">
            {(p) => (
              <textarea
                {...p}
                value={draft.conditions}
                onChange={(e) => setDraft({ ...draft, conditions: e.target.value })}
                className="min-h-24 w-full rounded-lg border border-rule-strong bg-surface px-3 py-2.5"
              />
            )}
          </Field>
        </div>
      </Section>

      <Section title="Emergency contact">
        <div className="grid gap-5 py-2 sm:grid-cols-3">
          {(['name', 'relationship', 'phone'] as const).map((k) => (
            <Field key={k} label={k[0]!.toUpperCase() + k.slice(1)}>
              {(p) => (
                <Input
                  {...p}
                  {...(k === 'phone' ? { type: 'tel', autoComplete: 'off' } : { autoComplete: 'off' })}
                  value={draft.emergencyContact[k]}
                  onChange={(e) => setDraft({ ...draft, emergencyContact: { ...draft.emergencyContact, [k]: e.target.value } })}
                />
              )}
            </Field>
          ))}
        </div>
      </Section>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link to="/password" className="text-sm font-medium text-ceil-700 underline underline-offset-4">
          Change password
        </Link>
        <Button type="submit" busy={save.isPending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
