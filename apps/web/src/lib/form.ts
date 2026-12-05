import { useState, type FormEvent } from 'react';
import type { z } from 'zod';
import { ApiError } from './api';

/**
 * Minimal form helper: validates with the same zod schema the API uses, and
 * maps server-side field errors back onto the same inputs.
 */
export function useZodForm<S extends z.ZodType>(schema: S, onValid: (data: z.output<S>) => Promise<unknown> | unknown) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submitWith = (getValues: () => unknown) => async (e?: FormEvent) => {
    e?.preventDefault();
    setFormError(null);
    const parsed = schema.safeParse(getValues());
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[issue.path.join('.')] ??= issue.message;
      setErrors(next);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await onValid(parsed.data);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields);
        if (!Object.keys(err.fields).length) setFormError(err.message);
      } else {
        setFormError('Could not reach MediStore. Check your connection and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return { errors, formError, setFormError, submitting, submitWith };
}

/** Read a <form> into a plain object; repeated names become arrays. */
export function formValues(form: HTMLFormElement): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of new FormData(form).entries()) {
    const val = typeof v === 'string' ? v : v.name;
    if (k in out) out[k] = ([] as unknown[]).concat(out[k], val);
    else out[k] = val;
  }
  return out;
}
