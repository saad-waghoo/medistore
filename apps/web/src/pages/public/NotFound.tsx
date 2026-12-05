import { Link } from 'react-router-dom';
import { homeFor, useAuth } from '@/lib/auth';
import { PublicFrame } from './PublicFrame';

export function NotFound() {
  const { user } = useAuth();
  return (
    <PublicFrame nav={!user}>
      <div className="mx-auto max-w-xl px-4 py-24 sm:px-8">
        <h1 className="text-3xl">There’s no page at this address</h1>
        <p className="mt-2 text-ink-soft">The link may be out of date, or the page may belong to a different role.</p>
        <Link to={user ? homeFor(user.role) : '/'} className="mt-6 inline-flex h-11 items-center rounded-lg bg-ceil-600 px-5 text-sm font-medium text-white hover:bg-ceil-700">
          {user ? 'Go to your home page' : 'Go to the MediStore home page'}
        </Link>
      </div>
    </PublicFrame>
  );
}
