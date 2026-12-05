import { clsx } from 'clsx';

export function Logo({ className, inverse }: { className?: string; inverse?: boolean }) {
  return (
    <span className={clsx('inline-flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden>
        <rect x="2" y="9" width="28" height="14" rx="7" fill={inverse ? '#FFFFFF' : '#2F5A9E'} />
        <rect x="18" y="9" width="6" height="14" fill="#C42032" />
        <circle cx="9" cy="16" r="3" fill={inverse ? '#2F5A9E' : '#F5F7FA'} />
      </svg>
      <span className={clsx('text-lg font-extrabold tracking-[-0.02em]', inverse ? 'text-white' : 'text-ink')}>MediStore</span>
    </span>
  );
}
