import { clsx } from 'clsx';

/**
 * A prescription rendered the way it reaches the patient: a pharmacy label with
 * the Rx number, directions in large type, refill count and coloured auxiliary
 * stickers. Used in the pharmacy queue and on the landing page.
 */
export interface RxLabelProps {
  rxNumber: string;
  patientName: string;
  medication: { name: string; strength: string; form: string };
  sig: string;
  quantity: number;
  fillsRemaining: number;
  prescriber: string;
  date: string;
  /** Allergy that the prescriber overrode, if any. */
  allergyOverride?: string | null;
  className?: string;
}

function Barcode({ seed, className }: { seed: string; className?: string }) {
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  for (let i = 0; x < 140; i++) {
    const c = seed.charCodeAt(i % seed.length) * (i + 3);
    const w = (c % 3) + 1;
    if (i % 2 === 0) bars.push({ x, w });
    x += w + (c % 2) + 1;
  }
  return (
    <svg viewBox="0 0 140 30" className={className} aria-hidden preserveAspectRatio="none">
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y={0} width={b.w} height={30} fill="currentColor" />
      ))}
    </svg>
  );
}

export function RxLabel({
  rxNumber,
  patientName,
  medication,
  sig,
  quantity,
  fillsRemaining,
  prescriber,
  date,
  allergyOverride,
  className,
}: RxLabelProps) {
  const withFood = /meal|food/i.test(sig);
  const asNeeded = /as needed|prn/i.test(sig);
  return (
    <figure
      className={clsx('relative overflow-hidden rounded-xl bg-white text-ink shadow-float ring-1 ring-rule', className)}
      aria-label={`Prescription label ${rxNumber}`}
    >
      {/* Perforation along the top edge, like a label torn from a roll */}
      <div className="h-2 bg-[radial-gradient(circle_at_6px_0,transparent_4px,theme(colors.ceil.600)_4.5px)] bg-[length:12px_8px]" aria-hidden />
      <div className="flex items-center justify-between bg-ceil-500 px-4 pb-2 text-ink">
        <span className="text-sm font-semibold">MediStore Pharmacy</span>
        <span className="font-mono text-xs">{rxNumber}</span>
      </div>
      <div className="px-4 pb-4 pt-3">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-lg font-semibold leading-tight">{patientName}</p>
          <p className="shrink-0 text-xs text-ink-faint">{date}</p>
        </div>
        <p className="mt-2 text-[1.05rem] font-medium leading-snug">{sig}</p>
        <p className="mt-3 border-t border-dashed border-rule-strong pt-2 font-semibold">
          {medication.name} {medication.strength} <span className="font-normal capitalize text-ink-soft">{medication.form}</span>
        </p>
        <dl className="mt-1 grid grid-cols-3 gap-2 text-xs text-ink-soft">
          <div>
            <dt className="text-ink-faint">Qty</dt>
            <dd className="font-semibold text-ink">{quantity}</dd>
          </div>
          <div>
            <dt className="text-ink-faint">Refills left</dt>
            <dd className="font-semibold text-ink">{Math.max(0, fillsRemaining - 1)}</dd>
          </div>
          <div>
            <dt className="text-ink-faint">Prescriber</dt>
            <dd className="truncate font-semibold text-ink">{prescriber.replace(/^Dr\.?\s*/, 'Dr ')}</dd>
          </div>
        </dl>
        <div className="mt-3 flex items-end justify-between gap-3">
          <Barcode seed={rxNumber} className="h-7 w-28 text-ink" />
          <div className="flex flex-col items-end gap-1">
            {allergyOverride && (
              <span className="-rotate-2 rounded-sm bg-allergy-600 px-2 py-0.5 text-[0.7rem] font-semibold text-white shadow-sm">
                Allergy reviewed: {allergyOverride}
              </span>
            )}
            {withFood && (
              <span className="rotate-1 rounded-sm bg-caution-500 px-2 py-0.5 text-[0.7rem] font-semibold text-ink shadow-sm">Take with food</span>
            )}
            {asNeeded && (
              <span className="-rotate-1 rounded-sm bg-ceil-100 px-2 py-0.5 text-[0.7rem] font-semibold text-ceil-800 shadow-sm">Only as needed</span>
            )}
          </div>
        </div>
      </div>
    </figure>
  );
}
