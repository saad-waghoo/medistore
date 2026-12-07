import { clsx } from 'clsx';
import { ShieldAlert, TriangleAlert } from 'lucide-react';
import type { Allergy } from '@medistore/shared';
import { age, chartNumber, fmtDate, fmtTime } from '@/lib/format';

/** Deterministic barcode bars from the chart id, like the strip printed on a real ID band. */
function Barcode({ seed }: { seed: string }) {
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  for (let i = 0; i < seed.length * 2 && x < 92; i++) {
    const code = seed.charCodeAt(i % seed.length) + i * 7;
    const w = (code % 3) + 1;
    if (i % 2 === 0) bars.push({ x, w });
    x += w + ((code >> 2) % 2) + 1;
  }
  return (
    <svg viewBox="0 0 96 28" className="h-7 w-24" aria-hidden>
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y="0" width={b.w} height="28" fill="currentColor" />
      ))}
    </svg>
  );
}

interface WristbandProps {
  id: string;
  name: string;
  dateOfBirth: string | null;
  /** Omitted for views that shouldn't show it (the pharmacy sees identity and allergies only). */
  sex?: string;
  bloodType?: string | null;
  allergies: Allergy[];
  /** Shown as an amber restricted-access clip when a doctor is using break-glass access. */
  emergencyUntil?: string | null;
  /** 'auto' adapts to its container; 'band' always draws the pill-shaped wristband. */
  layout?: 'auto' | 'band';
  className?: string;
}

/**
 * The patient's identity band. It sits at the top of every chart and every
 * pharmacy order, so the two safety facts (who this is, what they react to)
 * are never more than a glance away. Colour follows hospital wristband codes.
 */
export function Wristband({ id, name, dateOfBirth, sex, bloodType, allergies, emergencyUntil, layout = 'auto', className }: WristbandProps) {
  // Two explicit class sets rather than string surgery, so no base class fights a variant.
  const band = layout === 'band';
  const cls = band
    ? {
        root: 'flex flex-row items-stretch overflow-hidden rounded-full border border-rule-strong bg-surface shadow-lift',
        main: 'flex min-w-0 flex-1 items-center gap-4 py-3 pl-4 pr-5',
        snap: 'block h-6 w-6 shrink-0 rounded-full border-[5px] border-rule bg-paper',
        allergy: 'flex max-w-[45%] items-center gap-3 py-3 pl-5 pr-8 text-white',
        none: 'flex items-center border-l border-rule py-3 pl-5 pr-8 text-sm text-ink-soft',
      }
    : {
        root: 'flex flex-col overflow-hidden rounded-xl border border-rule-strong bg-surface shadow-lift @2xl:flex-row @2xl:items-stretch @2xl:rounded-full',
        main: 'flex min-w-0 flex-1 items-center gap-4 px-5 py-3 @2xl:pl-4',
        snap: 'hidden h-6 w-6 shrink-0 rounded-full border-[5px] border-rule bg-paper @2xl:block',
        allergy: 'flex items-center gap-3 px-5 py-3 text-white @2xl:max-w-[45%] @2xl:pr-8',
        none: 'flex items-center border-t border-rule px-5 py-3 text-sm text-ink-soft @2xl:border-l @2xl:border-t-0 @2xl:pr-8',
      };
  const years = age(dateOfBirth);
  const severe = allergies.some((a) => a.severity === 'severe');

  return (
    // Sized by its container, not the viewport: the band sits in full-width charts and in narrow pharmacy panels.
    <div className={clsx('@container', className)}>
    <div className={cls.root}>
      <div className={cls.main}>
        {/* the snap */}
        <span aria-hidden className={cls.snap} />
        <div className="min-w-0">
          <p className="truncate text-xl font-semibold leading-tight tracking-[-0.015em]">{name}</p>
          <dl className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-ink-soft">
            <div className="flex gap-1">
              <dt className="sr-only">Date of birth</dt>
              <dd>
                {fmtDate(dateOfBirth)}
                {years !== null && <span className="text-ink-faint"> ({years}y)</span>}
              </dd>
            </div>
            {sex !== undefined && (
              <div className="flex gap-1">
                <dt className="sr-only">Sex</dt>
                <dd className="capitalize">{sex === 'unspecified' ? 'Sex not recorded' : sex}</dd>
              </div>
            )}
            {bloodType !== undefined && (
              <div className="flex gap-1">
                <dt className="text-ink-faint">Blood</dt>
                <dd className="font-semibold text-ink">{bloodType ?? '—'}</dd>
              </div>
            )}
            <div className="flex gap-1">
              <dt className="sr-only">Chart number</dt>
              <dd className="font-mono text-[0.9em]">{chartNumber(id)}</dd>
            </div>
          </dl>
        </div>
        <span className="ml-auto hidden text-ink @4xl:block">
          <Barcode seed={id} />
        </span>
      </div>

      {emergencyUntil && (
        <div className="flex items-center gap-2 bg-restricted-600 px-5 py-3 text-white">
          <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden />
          <p className="text-sm leading-tight">
            <span className="font-semibold">Emergency access</span>
            <br />
            ends {fmtTime(emergencyUntil)}
          </p>
        </div>
      )}

      {allergies.length > 0 ? (
        <div className={clsx(cls.allergy, severe ? 'bg-allergy-600' : 'bg-allergy-700/90')}>
          <TriangleAlert className="h-5 w-5 shrink-0" aria-hidden />
          <div className="min-w-0 text-sm leading-tight">
            <p className="font-semibold">Allergies</p>
            <p className="@5xl:truncate">
              {allergies.map((a, i) => (
                <span key={a.substance}>
                  {i > 0 && ', '}
                  {a.substance}
                  {a.severity === 'severe' && <span className="font-semibold"> (severe)</span>}
                </span>
              ))}
            </p>
          </div>
        </div>
      ) : (
        <div className={cls.none}>No known allergies</div>
      )}
    </div>
    </div>
  );
}
