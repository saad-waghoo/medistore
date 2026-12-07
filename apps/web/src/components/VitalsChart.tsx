import { useId, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from 'recharts';
import { VITAL_META, type Vital, type VitalType } from '@medistore/shared';
import { fmtDate, fmtShortDate } from '@/lib/format';

/** Validated pair (light surface): passes lightness, chroma, CVD and contrast checks. */
const SERIES = { primary: '#1A7FC4', secondary: '#B45F06' };

/** Typical adult reference ranges, shaded so a reading's meaning is visible at a glance. */
export const NORMAL_RANGE: Partial<Record<VitalType, [number, number]>> = {
  heart_rate: [60, 100],
  glucose: [70, 130],
  spo2: [95, 100],
  temperature: [36.1, 37.2],
};

export function formatVital(v: Pick<Vital, 'type' | 'value' | 'value2'>) {
  if (v.type === 'blood_pressure') return `${Math.round(v.value)}/${Math.round(v.value2 ?? 0)}`;
  if (v.type === 'weight' || v.type === 'temperature') return v.value.toFixed(1);
  return String(Math.round(v.value));
}

type Point = { t: number; value: number; value2?: number };

function ChartTooltip({ active, payload, type }: TooltipProps<number, string> & { type: VitalType }) {
  const p = payload?.[0]?.payload as Point | undefined;
  if (!active || !p) return null;
  return (
    <div className="rounded-lg border border-rule bg-surface px-3 py-2 text-sm shadow-lift">
      <p className="text-xs text-ink-faint">{fmtDate(new Date(p.t).toISOString())}</p>
      <p className="font-semibold text-ink">
        {formatVital({ type, value: p.value, value2: p.value2 })}{' '}
        <span className="font-normal text-ink-soft">{VITAL_META[type].unit}</span>
      </p>
    </div>
  );
}

export function VitalsChart({ type, data, height = 220 }: { type: VitalType; data: Vital[]; height?: number }) {
  const [showTable, setShowTable] = useState(false);
  const tableId = useId();
  const points: Point[] = data.map((v) => ({ t: new Date(v.measuredAt).getTime(), value: v.value, value2: v.value2 }));
  const isBp = type === 'blood_pressure';
  const range = NORMAL_RANGE[type];

  if (points.length === 0) {
    return <p className="py-8 text-sm text-ink-faint">No {VITAL_META[type].label.toLowerCase()} readings yet.</p>;
  }

  return (
    <figure>
      {isBp && (
        <ul className="mb-2 flex gap-4 text-xs text-ink-soft" aria-label="Legend">
          <li className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded" style={{ background: SERIES.primary }} /> Systolic
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded" style={{ background: SERIES.secondary }} /> Diastolic
          </li>
        </ul>
      )}
      <div className="ecg-paper rounded-lg border border-ecg" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 16, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid stroke="transparent" />
            {range && <ReferenceArea y1={range[0]} y2={range[1]} fill="#1E7A50" fillOpacity={0.07} ifOverflow="extendDomain" />}
            {isBp && <ReferenceArea y1={60} y2={120} fill="#1E7A50" fillOpacity={0.05} ifOverflow="extendDomain" />}
            <XAxis
              dataKey="t"
              type="number"
              scale="time"
              domain={['dataMin', 'dataMax']}
              tickFormatter={(t: number) => fmtShortDate(new Date(t).toISOString())}
              tick={{ fill: '#5E6675', fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: '#C3CAD5' }}
              minTickGap={40}
            />
            <YAxis
              width={44}
              domain={['auto', 'auto']}
              tick={{ fill: '#5E6675', fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              allowDecimals={type === 'weight' || type === 'temperature'}
            />
            <Tooltip content={<ChartTooltip type={type} />} cursor={{ stroke: '#3E4654', strokeDasharray: '3 3' }} />
            <Line
              type="monotone"
              dataKey="value"
              stroke={SERIES.primary}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 5, stroke: '#FFFFFF', strokeWidth: 2 }}
              isAnimationActive={false}
              name={isBp ? 'Systolic' : VITAL_META[type].label}
            />
            {isBp && (
              <Line
                type="monotone"
                dataKey="value2"
                stroke={SERIES.secondary}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5, stroke: '#FFFFFF', strokeWidth: 2 }}
                isAnimationActive={false}
                name="Diastolic"
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-faint">
        <span>{range || isBp ? 'Shaded band: typical adult range.' : `${points.length} readings.`}</span>
        <button
          className="font-medium text-ceil-700 underline underline-offset-2"
          onClick={() => setShowTable((s) => !s)}
          aria-expanded={showTable}
          aria-controls={tableId}
        >
          {showTable ? 'Hide readings' : 'Show readings as a table'}
        </button>
      </figcaption>
      {showTable && (
        <div id={tableId} className="mt-3 max-h-64 overflow-auto">
          <table className="table-ruled text-sm">
            <thead>
              <tr>
                <th>Date</th>
                <th>Reading ({VITAL_META[type].unit})</th>
                <th>Recorded by</th>
              </tr>
            </thead>
            <tbody>
              {[...data].reverse().map((v) => (
                <tr key={v.id}>
                  <td>{fmtDate(v.measuredAt)}</td>
                  <td className="font-medium">{formatVital(v)}</td>
                  <td className="text-ink-soft">{v.source === 'patient' ? 'Patient' : 'Clinician'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </figure>
  );
}
