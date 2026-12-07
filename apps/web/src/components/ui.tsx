import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { clsx } from 'clsx';
import { AlertTriangle, Loader2, X } from 'lucide-react';

/* ---------- Button ---------- */

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'restricted';

const variants: Record<Variant, string> = {
  primary: 'bg-ceil-500 text-ink hover:bg-ceil-300 active:bg-ceil-600',
  secondary: 'bg-surface text-ink border border-rule-strong hover:border-ink-faint hover:bg-paper',
  ghost: 'text-ceil-700 hover:bg-ceil-50',
  danger: 'bg-allergy-600 text-white hover:bg-allergy-700',
  restricted: 'bg-restricted-600 text-white hover:bg-restricted-700',
};

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md'; busy?: boolean }
>(function Button({ variant = 'primary', size = 'md', busy, className, children, disabled, ...props }, ref) {
  return (
    <button
      ref={ref}
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-[background-color,border-color,transform] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55 disabled:active:translate-y-0',
        size === 'md' ? 'h-11 px-4 text-sm' : 'h-9 px-3 text-sm',
        variants[variant],
        className,
      )}
      disabled={disabled || busy}
      {...props}
    >
      {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
});

/* ---------- Form fields ---------- */

interface FieldProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: (props: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }) => ReactNode;
}

export function Field({ label, error, hint, className, children }: FieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={clsx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children({ id, ...(error ? { 'aria-invalid': true } : {}), ...(describedBy ? { 'aria-describedby': describedBy } : {}) })}
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-allergy-700">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-ink-faint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const control =
  'w-full rounded-lg border border-rule-strong bg-surface px-3 text-base text-ink placeholder:text-ink-faint/80 hover:border-ink-faint aria-[invalid=true]:border-allergy-600 aria-[invalid=true]:bg-allergy-50/40';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  // Emails are identifiers, not prose: no red squiggles or auto-capitalised first letters.
  const identifier = props.type === 'email' ? { spellCheck: false, autoCapitalize: 'off' } : {};
  return <input ref={ref} className={clsx(control, 'h-11', className)} {...identifier} {...props} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, ...props },
  ref,
) {
  return <textarea ref={ref} className={clsx(control, 'min-h-28 py-2.5 leading-relaxed', className)} {...props} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...props },
  ref,
) {
  return (
    <select ref={ref} className={clsx(control, 'h-11 pr-8', className)} {...props}>
      {children}
    </select>
  );
});

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg bg-allergy-50 px-3 py-2.5 text-sm text-allergy-700">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  );
}

/* ---------- Dialog (native <dialog> for focus trapping and Esc for free) ---------- */

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  tone = 'default',
  width = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  tone?: 'default' | 'restricted' | 'allergy';
  width?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={clsx('w-[calc(100%-2rem)] overscroll-contain rounded-xl bg-surface p-0 text-ink shadow-dialog', width)}
    >
      {open && (
        <div
          className={clsx(
            'border-t-[6px] p-6',
            tone === 'restricted' && 'border-restricted-600',
            tone === 'allergy' && 'border-allergy-600',
            tone === 'default' && 'border-ceil-500',
          )}
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl">{title}</h2>
              {description && <div className="mt-1 text-sm text-ink-soft">{description}</div>}
            </div>
            <button
              onClick={onClose}
              className="-mr-2 -mt-1 rounded-lg p-2 text-ink-faint hover:bg-paper hover:text-ink"
              aria-label="Close"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/* ---------- Status and layout bits ---------- */

const tones = {
  neutral: 'bg-paper text-ink-soft ring-rule-strong',
  ceil: 'bg-ceil-50 text-ceil-700 ring-ceil-200',
  ok: 'bg-ok-50 text-ok-700 ring-ok-600/30',
  caution: 'bg-caution-50 text-caution-800 ring-caution-500/40',
  allergy: 'bg-allergy-50 text-allergy-700 ring-allergy-600/30',
  restricted: 'bg-restricted-50 text-restricted-700 ring-restricted-600/30',
};
export type Tone = keyof typeof tones;

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={clsx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', tones[tone], className)}
    >
      {children}
    </span>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-prose">
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Section({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={clsx('mb-10', className)}>
      <div className="mb-3 flex items-center justify-between gap-4 border-b border-rule-strong pb-2.5">
        <h2 className="text-lg">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-rule-strong px-6 py-10 text-center">
      <p className="font-medium">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 py-10 text-ink-faint" role="status">
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
      <span className="text-sm">{label}…</span>
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : 'Something went wrong loading this.';
  return <FormError message={message} />;
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const letters = name
    .replace(/^Dr\.?\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('');
  return (
    <span
      aria-hidden
      className={clsx('inline-grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ceil-100 text-sm font-semibold text-ceil-800', className)}
    >
      {letters}
    </span>
  );
}

export function Code({ children }: { children: ReactNode }) {
  return <span className="font-mono text-[0.92em] font-semibold tracking-wide text-ink">{children}</span>;
}
