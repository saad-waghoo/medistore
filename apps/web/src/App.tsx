import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { Role } from '@medistore/shared';
import { homeFor, useAuth } from './lib/auth';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Loading } from './components/ui';
import { SignIn } from './pages/public/SignIn';
import { Register } from './pages/public/Register';
import { ChangePassword } from './pages/public/ChangePassword';
import { NotFound } from './pages/public/NotFound';

// Each role's area is its own chunk; a patient never downloads the admin console.
const PatientOverview = lazy(() => import('./pages/patient/Overview'));
const PatientAppointments = lazy(() => import('./pages/patient/Appointments'));
const PatientMedications = lazy(() => import('./pages/patient/Medications'));
const PatientRecords = lazy(() => import('./pages/patient/Records'));
const PatientVitals = lazy(() => import('./pages/patient/Vitals'));
const PatientAccess = lazy(() => import('./pages/patient/AccessLog'));
const PatientProfile = lazy(() => import('./pages/patient/Profile'));
const DoctorToday = lazy(() => import('./pages/doctor/Today'));
const DoctorPatients = lazy(() => import('./pages/doctor/Patients'));
const DoctorChart = lazy(() => import('./pages/doctor/Chart'));
const DoctorSchedule = lazy(() => import('./pages/doctor/Schedule'));
const PharmacyQueue = lazy(() => import('./pages/pharmacy/Queue'));
const AdminOverview = lazy(() => import('./pages/admin/Overview'));
const AdminUsers = lazy(() => import('./pages/admin/Users'));
const AdminAccess = lazy(() => import('./pages/admin/Access'));
const AdminAudit = lazy(() => import('./pages/admin/Audit'));
const StaffAccount = lazy(() => import('./pages/StaffAccount'));

function Splash() {
  return (
    <div className="grid min-h-screen place-items-center">
      <Loading label="Opening MediStore" />
    </div>
  );
}

/** Route guard: signed in, on the right role, and not on a temporary password. */
function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user, status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <Splash />;
  if (!user) return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
  if (user.mustChangePassword) return <Navigate to="/password" replace />;
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <>{children}</>;
}

function PublicOnly({ children }: { children: ReactNode }) {
  const { user, status } = useAuth();
  if (status === 'loading') return <Splash />;
  if (user) return <Navigate to={user.mustChangePassword ? '/password' : homeFor(user.role)} replace />;
  return <>{children}</>;
}

/**
 * "/" is the static landing page (index.html), which the server serves for a full page load. A client-side
 * visit to "/" (a stale link, the back button) reloads it from the server. If this app itself was served at "/"
 * (a host misconfigured to send every route to app.html), a second reload within a few seconds is skipped and
 * the sign-in page is shown instead.
 */
const LANDING_RELOAD_KEY = 'medistore:landing-reload-at';

function ToLanding() {
  const [looped] = useState(() => Date.now() - Number(sessionStorage.getItem(LANDING_RELOAD_KEY) ?? 0) < 5000);
  useEffect(() => {
    if (looped) return;
    sessionStorage.setItem(LANDING_RELOAD_KEY, String(Date.now()));
    window.location.replace('/');
  }, [looped]);
  return looped ? <Navigate to="/signin" replace /> : <Splash />;
}

const area = (roles: Role[]) => (
  <RequireRole roles={roles}>
    <Suspense fallback={<Loading />}>
      <AppShell />
    </Suspense>
  </RequireRole>
);

export function App() {
  const { status, user } = useAuth();
  const { pathname } = useLocation();
  return (
    <ErrorBoundary resetKey={pathname}>
      <Suspense fallback={<Splash />}>
        <Routes>
          <Route path="/" element={<ToLanding />} />
          <Route path="/signin" element={<PublicOnly><SignIn /></PublicOnly>} />
          <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />
          <Route
            path="/password"
            element={status === 'loading' ? <Splash /> : user ? <ChangePassword /> : <Navigate to="/signin" replace />}
          />

          <Route path="/me" element={area(['patient'])}>
            <Route index element={<PatientOverview />} />
            <Route path="appointments" element={<PatientAppointments />} />
            <Route path="medications" element={<PatientMedications />} />
            <Route path="records" element={<PatientRecords />} />
            <Route path="vitals" element={<PatientVitals />} />
            <Route path="access" element={<PatientAccess />} />
            <Route path="profile" element={<PatientProfile />} />
          </Route>

          <Route path="/doctor" element={area(['doctor'])}>
            <Route index element={<DoctorToday />} />
            <Route path="patients" element={<DoctorPatients />} />
            <Route path="patients/:patientId" element={<DoctorChart />} />
            <Route path="schedule" element={<DoctorSchedule />} />
          </Route>

          <Route path="/pharmacy" element={area(['pharmacist'])}>
            <Route index element={<PharmacyQueue />} />
          </Route>

          <Route path="/admin" element={area(['admin'])}>
            <Route index element={<AdminOverview />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="access" element={<AdminAccess />} />
            <Route path="audit" element={<AdminAudit />} />
          </Route>

          <Route path="/profile" element={area(['doctor', 'pharmacist', 'admin'])}>
            <Route index element={<StaffAccount />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
