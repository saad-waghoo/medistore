import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { EcgTrace } from '@/components/EcgTrace';

/**
 * Split screen for sign-in, sign-up and password pages: a bedside-monitor panel
 * on the left, the form on the right. On phones the panel shrinks to a header.
 */
export function AuthFrame({ aside, children }: { aside: { title: string; body: string }; children: ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="monitor-grid relative flex flex-col justify-between overflow-hidden px-6 py-6 text-white sm:px-10 lg:sticky lg:top-0 lg:h-screen lg:py-10">
        <Link to="/" aria-label="MediStore home" className="self-start">
          <Logo inverse />
        </Link>
        <div className="hidden lg:block">
          <p className="max-w-[16ch] text-4xl font-extrabold leading-[1.08] tracking-[-0.025em] text-white">{aside.title}</p>
          <p className="mt-4 max-w-[40ch] text-white/70">{aside.body}</p>
        </div>
        <div className="hidden lg:block">
          <EcgTrace beats={3} stroke="#6EE0AE" className="h-24" />
          <div className="mt-4 flex items-center justify-between text-xs text-white/50">
            <span>Your sign-in token lives in memory only and renews every 15 minutes.</span>
          </div>
        </div>
      </aside>
      <main className="flex min-h-[calc(100vh-4.5rem)] flex-col px-4 py-10 sm:px-10 lg:min-h-screen lg:justify-center lg:py-16 xl:px-20">
        <div className="mx-auto w-full max-w-xl">{children}</div>
      </main>
    </div>
  );
}
