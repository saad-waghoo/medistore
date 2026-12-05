import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { ROLE_LABELS, type AuditEvent, type Paginated } from '@medistore/shared';
import { api, qs } from '@/lib/api';
import { fmtDateTime } from '@/lib/format';
import { Badge, Button, Empty, ErrorNote, Loading, PageHeader, Select } from '@/components/ui';

const ACTION_GROUPS: { value: string; label: string }[] = [
  { value: '', label: 'All activity' },
  { value: 'chart.break_glass', label: 'Emergency access' },
  { value: 'chart', label: 'Chart views' },
  { value: 'record', label: 'Record changes' },
  { value: 'prescription', label: 'Prescribing and dispensing' },
  { value: 'auth', label: 'Sign-ins and sessions' },
  { value: 'user', label: 'Account management' },
  { value: 'care_link', label: 'Care team changes' },
  { value: 'appointment', label: 'Appointments' },
];

export default function Audit() {
  const [params, setParams] = useSearchParams();
  const action = params.get('action') ?? '';
  const outcome = params.get('outcome') ?? '';
  const page = Number(params.get('page') ?? 1);
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    if (k !== 'page') next.delete('page');
    setParams(next);
  };

  const log = useQuery({
    queryKey: ['audit', action, outcome, page],
    queryFn: () => api.get<Paginated<AuditEvent>>(`/admin/audit${qs({ action, outcome, page, pageSize: 50 })}`),
    placeholderData: (prev) => prev,
  });
  const pages = log.data ? Math.max(1, Math.ceil(log.data.total / log.data.pageSize)) : 1;

  return (
    <>
      <PageHeader
        title="Audit log"
        description="Every sign-in, chart view, change and refusal, newest first. Entries are append-only; nobody can edit or delete them from the application."
      />
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Activity
          <Select value={action} onChange={(e) => set('action', e.target.value)} className="w-64">
            {ACTION_GROUPS.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </Select>
        </label>
        <div className="flex rounded-lg bg-paper p-1 ring-1 ring-inset ring-rule" role="group" aria-label="Outcome">
          {[
            ['', 'All'],
            ['success', 'Allowed'],
            ['denied', 'Denied'],
          ].map(([v, label]) => (
            <button
              key={v}
              aria-pressed={outcome === v}
              onClick={() => set('outcome', v!)}
              className={clsx('rounded-md px-3 py-1.5 text-sm font-medium', outcome === v ? 'bg-surface shadow-lift' : 'text-ink-soft')}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {log.isLoading ? (
        <Loading />
      ) : log.error ? (
        <ErrorNote error={log.error} />
      ) : log.data!.items.length === 0 ? (
        <Empty title="No matching entries" />
      ) : (
        <>
          <div className="relative overflow-x-auto">
            <table className="table-ruled min-w-[52rem] text-sm">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Who</th>
                  <th>What</th>
                  <th>Outcome</th>
                  <th>From</th>
                </tr>
              </thead>
              <tbody>
                {log.data!.items.map((e) => (
                  <tr key={e.id} className={e.action === 'chart.break_glass' ? 'bg-restricted-50/70' : undefined}>
                    <td className="whitespace-nowrap text-ink-soft">{fmtDateTime(e.at)}</td>
                    <td>
                      {e.actor ? (
                        <>
                          <span className="font-medium">{e.actor.name}</span>
                          <span className="block text-xs text-ink-faint">{ROLE_LABELS[e.actor.role]}</span>
                        </>
                      ) : (
                        <span className="text-ink-faint">{e.actorRole === 'anonymous' ? 'Not signed in' : e.actorRole}</span>
                      )}
                    </td>
                    <td>
                      <span className="font-mono text-[0.85em]">{e.action}</span>
                      {e.reason && <span className="block max-w-sm text-xs text-ink-faint">{e.reason}</span>}
                    </td>
                    <td>{e.outcome === 'denied' ? <Badge tone="allergy">Denied</Badge> : <Badge tone="ok">Allowed</Badge>}</td>
                    <td className="font-mono text-xs text-ink-faint">{e.ip ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center justify-between text-sm text-ink-soft">
            <span>{log.data!.total === 1 ? "1 entry" : `${log.data!.total} entries`}</span>
            {pages > 1 && (
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => set('page', String(page - 1))}>
                  Newer
                </Button>
                <span>
                  Page {page} of {pages}
                </span>
                <Button size="sm" variant="secondary" disabled={page >= pages} onClick={() => set('page', String(page + 1))}>
                  Older
                </Button>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}

