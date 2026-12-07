import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROLE_LABELS } from '@medistore/shared';
import { useAuth, homeFor } from '@/lib/auth';
import { ApiError } from '@/lib/api';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/lib/demo';
import { Avatar, Button, FormError } from '@/components/ui';

export function DemoAccounts({ compact = false }: { compact?: boolean }) {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const go = async (email: string) => {
    setBusy(email);
    setError(null);
    try {
      const me = await signIn({ email, password: DEMO_PASSWORD });
      navigate(homeFor(me.role));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? `${err.message}. Has the demo data been seeded? Run npm run seed.`
          : 'The API isn’t responding. Start it with npm run dev.',
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <FormError message={error} />
      <ul className="divide-y divide-rule">
        {DEMO_ACCOUNTS.map((a) => (
          <li key={a.email} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-5">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <Avatar name={a.name} className="mt-0.5" />
              <div className="min-w-0">
                <p className="font-semibold">
                  {a.name} <span className="font-normal text-ink-faint">{ROLE_LABELS[a.role].toLowerCase()}</span>
                </p>
                {!compact && <p className="mt-0.5 max-w-prose text-sm text-ink-soft">{a.does}</p>}
              </div>
            </div>
            <Button variant="secondary" size="sm" busy={busy === a.email} onClick={() => go(a.email)} className="shrink-0">
              Sign in as {ROLE_LABELS[a.role].toLowerCase()}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
