import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/Logo';

export function PublicFrame({ children, nav = true }: { children: ReactNode; nav?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-rule/70 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3.5 sm:px-8">
          <Link to="/" aria-label="MediStore home">
            <Logo />
          </Link>
          {nav && (
            <nav className="flex items-center gap-1 text-sm font-medium">
              <Link to="/signin" className="rounded-lg px-3 py-2 text-ink-soft hover:bg-ceil-50 hover:text-ink">
                Sign in
              </Link>
              <Link to="/register" className="rounded-lg bg-ceil-600 px-3.5 py-2 text-white hover:bg-ceil-700">
                Create account
              </Link>
            </nav>
          )}
        </div>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="border-t border-rule bg-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-ink-faint sm:px-8">
          <Logo />
          <p>A portfolio project. Please don’t enter real health information.</p>
        </div>
      </footer>
    </div>
  );
}
