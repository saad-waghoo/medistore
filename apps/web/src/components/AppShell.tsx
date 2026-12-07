import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { clsx } from 'clsx';
import {
  Activity,
  CalendarDays,
  ClipboardList,
  Eye,
  FileText,
  LayoutGrid,
  LogOut,
  Menu,
  Pill,
  ScrollText,
  Stethoscope,
  UserCog,
  UserRound,
  Users,
  X,
  Link2,
  type LucideIcon,
} from 'lucide-react';
import { ROLE_LABELS, type Role } from '@medistore/shared';
import { useAuth, useMe } from '@/lib/auth';
import { Avatar } from './ui';
import { Logo } from './Logo';
import { ErrorBoundary } from './ErrorBoundary';

type Item = { to: string; label: string; icon: LucideIcon; end?: boolean };

const NAV: Record<Role, Item[]> = {
  patient: [
    { to: '/me', label: 'Overview', icon: LayoutGrid, end: true },
    { to: '/me/appointments', label: 'Appointments', icon: CalendarDays },
    { to: '/me/medications', label: 'Medications', icon: Pill },
    { to: '/me/records', label: 'Health record', icon: FileText },
    { to: '/me/vitals', label: 'Vitals', icon: Activity },
    { to: '/me/access', label: 'Who viewed my chart', icon: Eye },
    { to: '/me/profile', label: 'Profile and allergies', icon: UserRound },
  ],
  doctor: [
    { to: '/doctor', label: 'Today', icon: Stethoscope, end: true },
    { to: '/doctor/patients', label: 'My patients', icon: Users },
    { to: '/doctor/schedule', label: 'Schedule', icon: CalendarDays },
    { to: '/profile', label: 'Account', icon: UserRound },
  ],
  pharmacist: [
    { to: '/pharmacy', label: 'Dispensing queue', icon: ClipboardList, end: true },
    { to: '/profile', label: 'Account', icon: UserRound },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: LayoutGrid, end: true },
    { to: '/admin/users', label: 'People', icon: UserCog },
    { to: '/admin/access', label: 'Care team access', icon: Link2 },
    { to: '/admin/audit', label: 'Audit log', icon: ScrollText },
    { to: '/profile', label: 'Account', icon: UserRound },
  ],
};

function NavItems({ role }: { role: Role }) {
  return (
    <ul className="flex flex-col gap-1">
      {NAV[role].map(({ to, label, icon: Icon, end }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={end}
            className={({ isActive }) =>
              clsx(
                'relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-ceil-500',
                isActive
                  ? 'bg-white/[0.08] text-white before:absolute before:-left-4 before:top-2 before:h-[calc(100%-1rem)] before:w-1 before:rounded-r before:bg-trace'
                  : 'text-white/70 hover:bg-white/5 hover:text-white',
              )
            }
          >
            <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

function UserBlock() {
  const me = useMe();
  const { signOut } = useAuth();
  return (
    <div className="flex items-center gap-3 border-t border-white/10 px-2 pt-4">
      <Avatar name={me.name} className="!bg-white/10 !text-white" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">{me.name}</p>
        <p className="truncate text-xs text-white/55">{ROLE_LABELS[me.role]}</p>
      </div>
      <button
        onClick={signOut}
        className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white focus-visible:outline-ceil-500"
        aria-label="Sign out"
        title="Sign out"
      >
        <LogOut className="h-[18px] w-[18px]" aria-hidden />
      </button>
    </div>
  );
}

export function AppShell() {
  const me = useMe();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [location.pathname]);

  // The mobile menu behaves like a modal: focus moves in, Esc closes it, and focus returns to the
  // menu button afterwards. The page behind it doesn't scroll while it's open.
  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    const trigger = menuButton.current;
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      trigger?.focus();
    };
  }, [open]);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:p-3 focus:text-ink">
        Skip to content
      </a>

      {/* Desktop rail */}
      <aside className="sticky top-0 hidden h-screen bg-night flex-col justify-between px-4 py-6 lg:flex">
        <div>
          <Logo inverse className="mb-3 px-2" />
          <p className="mb-8 px-2 text-xs text-white/45">{ROLE_LABELS[me.role]} workspace</p>
          <nav aria-label="Main">
            <NavItems role={me.role} />
          </nav>
        </div>
        <UserBlock />
      </aside>

      {/* Mobile bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between bg-night px-4 py-3 text-white lg:hidden">
        <Logo inverse />
        <button
          ref={menuButton}
          onClick={() => setOpen(true)}
          className="rounded-lg p-2 hover:bg-white/10"
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="mobile-menu"
        >
          <Menu className="h-6 w-6" aria-hidden />
        </button>
      </div>
      {open && (
        <div id="mobile-menu" className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-night/60" onClick={() => setOpen(false)} aria-hidden />
          <div className="absolute inset-y-0 right-0 bg-night flex w-72 flex-col justify-between overflow-y-auto overscroll-contain px-4 py-5">
            <div>
              <div className="mb-6 flex items-center justify-between px-2 text-white">
                <Logo inverse />
                <button
                  ref={closeButton}
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-2 hover:bg-white/10"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>
              <nav aria-label="Main">
                <NavItems role={me.role} />
              </nav>
            </div>
            <UserBlock />
          </div>
        </div>
      )}

      <main id="main" className="min-w-0 px-4 py-8 sm:px-8 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-6xl">
          <ErrorBoundary resetKey={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </div>
      </main>
    </div>
  );
}
