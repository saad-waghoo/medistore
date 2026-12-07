import { ShieldAlert } from 'lucide-react';
import { ROLE_LABELS } from '@medistore/shared';
import { clsx } from 'clsx';
import { useMe } from '@/lib/auth';
import { useAccessLog } from '@/lib/queries';
import { fmtDateTime } from '@/lib/format';
import { describeAction } from '@/lib/labels';
import { Empty, ErrorNote, Loading, PageHeader } from '@/components/ui';

export default function AccessLog() {
  const me = useMe();
  const { data, isLoading, error } = useAccessLog(me.id);
  if (isLoading) return <Loading />;
  if (error) return <ErrorNote error={error} />;
  const emergencies = data!.filter((e) => e.action === 'chart.break_glass');

  return (
    <>
      <PageHeader
        title="Who viewed my chart"
        description="Every time someone else opens, reads or changes your record, it’s logged here. The log can’t be edited, including by administrators."
      />
      {emergencies.length > 0 && (
        <div className="mb-8 flex gap-3 rounded-xl bg-restricted-50 p-4 text-restricted-700 ring-1 ring-inset ring-restricted-600/30">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p className="text-sm">
            <span className="font-semibold">Emergency access was used on your chart.</span> A doctor outside your care team opened it and
            gave the reason shown below. These events are reviewed by your clinic’s administrator.
          </p>
        </div>
      )}
      {data!.length === 0 ? (
        <Empty title="No one else has opened your chart yet" />
      ) : (
        <ol className="divide-y divide-rule border-t border-rule">
          {data!.map((e) => (
            <li key={e.id} className={clsx('grid gap-1 py-3 sm:grid-cols-[13rem_1fr]', e.action === 'chart.break_glass' && 'bg-restricted-50/60')}>
              <time dateTime={e.at} className="text-sm text-ink-faint">
                {fmtDateTime(e.at)}
              </time>
              <div>
                <p>
                  <span className="font-semibold">{e.actor?.name ?? 'System'}</span>
                  {e.actor && <span className="text-ink-faint"> ({ROLE_LABELS[e.actor.role]})</span>}{' '}
                  <span className="text-ink-soft">{describeAction(e.action).toLowerCase()}</span>
                </p>
                {e.reason && <p className="text-sm text-ink-soft">“{e.reason}”</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
