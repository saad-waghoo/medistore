import { clsx } from 'clsx';

/** The landing page's mark: the initial on a sky tile, then the name. */
export function Logo({ className, inverse }: { className?: string; inverse?: boolean }) {
  return (
    <span className={clsx('inline-flex items-center gap-2', className)}>
      <span aria-hidden className="grid h-7 w-7 place-items-center rounded-md bg-ceil-500 text-[15px] font-semibold leading-none text-ink">
        M
      </span>
      <span className={clsx('text-lg font-medium tracking-[-0.02em]', inverse ? 'text-white' : 'text-ink')}>MediStore</span>
    </span>
  );
}
