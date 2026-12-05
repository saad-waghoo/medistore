import { useMemo } from 'react';
import { clsx } from 'clsx';

/**
 * A lead-II style ECG strip: P wave, QRS complex, T wave, repeated. Draws itself
 * once on load (the page's one orchestrated motion) and leaves a pulsing cursor
 * at the leading edge, like a bedside monitor. Reduced motion shows it static.
 */
function beatPath(beats: number, width: number, mid: number) {
  const w = width / beats;
  let d = `M0 ${mid}`;
  for (let i = 0; i < beats; i++) {
    const x = i * w;
    const at = (f: number) => (x + f * w).toFixed(1);
    d +=
      ` L${at(0.12)} ${mid}` +
      ` Q${at(0.17)} ${mid - 9} ${at(0.22)} ${mid}` + // P
      ` L${at(0.3)} ${mid}` +
      ` L${at(0.33)} ${mid + 7}` + // Q
      ` L${at(0.37)} ${mid - 52}` + // R
      ` L${at(0.41)} ${mid + 16}` + // S
      ` L${at(0.45)} ${mid}` +
      ` L${at(0.55)} ${mid}` +
      ` Q${at(0.64)} ${mid - 15} ${at(0.73)} ${mid}` + // T
      ` L${at(1)} ${mid}`;
  }
  return d;
}

export function EcgTrace({
  beats = 4,
  className,
  stroke = 'currentColor',
  animate = true,
  strokeWidth = 2.25,
}: {
  beats?: number;
  className?: string;
  stroke?: string;
  animate?: boolean;
  strokeWidth?: number;
}) {
  const width = 600;
  const height = 120;
  const mid = 74;
  const d = useMemo(() => beatPath(beats, width, mid), [beats]);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={clsx('block w-full overflow-visible', className)} aria-hidden>
      <path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={animate ? 1 : undefined}
        strokeDashoffset={animate ? 1 : undefined}
        className={animate ? 'animate-draw motion-reduce:[stroke-dashoffset:0]' : undefined}
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={width} cy={mid} r={4} fill={stroke} className={animate ? 'origin-center animate-blip [transform-box:fill-box]' : undefined} />
    </svg>
  );
}
