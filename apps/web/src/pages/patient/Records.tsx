import { useState } from 'react';
import { RECORD_KINDS, RECORD_KIND_LABELS, type RecordKind } from '@medistore/shared';
import { clsx } from 'clsx';
import { useMe } from '@/lib/auth';
import { useRecords } from '@/lib/queries';
import { ErrorNote, Loading, PageHeader } from '@/components/ui';
import { RecordTimeline } from '@/components/clinical';

export default function Records() {
  const me = useMe();
  const { data, isLoading, error } = useRecords(me.id);
  const [kind, setKind] = useState<RecordKind | 'all'>('all');
  if (isLoading) return <Loading />;
  if (error) return <ErrorNote error={error} />;
  const present = RECORD_KINDS.filter((k) => data!.some((r) => r.kind === k));
  const shown = kind === 'all' ? data! : data!.filter((r) => r.kind === kind);

  return (
    <>
      <PageHeader
        title="Health record"
        description="Everything your clinicians have written. Entries are never edited in place: corrections are added as amendments, and you can see the history."
      />
      {present.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by type">
          {(['all', ...present] as const).map((k) => (
            <button
              key={k}
              onClick={() => setKind(k)}
              aria-pressed={kind === k}
              className={clsx(
                'rounded-full px-3 py-1 text-sm font-medium ring-1 ring-inset',
                kind === k ? 'bg-ink text-white ring-ink' : 'text-ink-soft ring-rule-strong hover:bg-surface',
              )}
            >
              {k === 'all' ? 'Everything' : RECORD_KIND_LABELS[k]}
            </button>
          ))}
        </div>
      )}
      <RecordTimeline records={shown} />
    </>
  );
}
