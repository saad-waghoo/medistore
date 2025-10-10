import RegisterDoctor from "./pages/RegisterDoctor";
import RegisterAdmin from "./pages/RegisterAdmin";
import DoctorDashboard from "./pages/DoctorDashboard";
import AdminDashboard from "./pages/AdminDashboard";

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Sidebar } from "./components/Sidebar";

import LoginPage from "./pages/LoginPage";
import RoleSelectionPage from "./pages/RoleSelectionPage";
import RegisterPatient from "./pages/RegisterPatient";

import PatientDashboard from "./pages/PatientDashboard";
import MedicalRecordsPage from "./pages/MedicalRecordsPage";
import MedicationsPage from "./pages/MedicationsPage";
import AppointmentsPage from "./pages/AppointmentsPage";
import HealthAnalyticsPage from "./pages/HealthAnalyticsPage";
import NotFound from "./pages/NotFound";

// Layout shell so we don't repeat Sidebar
const Shell = ({ children }) => (
  <div className="flex min-h-screen w-full bg-background">
    <Sidebar />
    <main className="flex-1 ml-64 p-8">{children}</main>
  </div>
);

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          {/* Home → Role Selection */}
          <Route path="/" element={<RoleSelectionPage />} />

          {/* Auth */}
          <Route path="/login" element={<LoginPage />} />

          {/* Registration */}
          <Route path="/register-patient" element={<RegisterPatient />} />
          <Route path="/register-doctor" element={<RegisterDoctor />} />
          <Route path="/register-admin" element={<RegisterAdmin />} />
          {/* Later: <Route path="/register-pharmacist" element={<RegisterPharmacist />} /> */}

          {/* Patient area */}
          <Route
            path="/patient"
            element={
              <Shell>
                <PatientDashboard />
              </Shell>
            }
          />
          <Route
            path="/patient/records"
            element={
              <Shell>
                <MedicalRecordsPage />
              </Shell>
            }
          />
          <Route
            path="/patient/medications"
            element={
              <Shell>
                <MedicationsPage />
              </Shell>
            }
          />
          <Route
            path="/patient/appointments"
            element={
              <Shell>
                <AppointmentsPage />
              </Shell>
            }
          />
          <Route
            path="/patient/analytics"
            element={
              <Shell>
                <HealthAnalyticsPage />
              </Shell>
            }
          />

          {/* Doctor/Admin landings */}
          <Route
            path="/doctor"
            element={
              <Shell>
                <DoctorDashboard />
              </Shell>
            }
          />
          <Route
            path="/admin"
            element={
              <Shell>
                <AdminDashboard />
              </Shell>
            }
          />

          {/* Backward-compat redirects */}
          <Route path="/role-selection" element={<Navigate to="/" replace />} />
          <Route path="/register" element={<Navigate to="/register-patient" replace />} />
          <Route path="/dashboard" element={<Navigate to="/patient" replace />} />
          <Route path="/medical-records" element={<Navigate to="/patient/records" replace />} />
          <Route path="/medications" element={<Navigate to="/patient/medications" replace />} />
          <Route path="/appointments" element={<Navigate to="/patient/appointments" replace />} />
          <Route path="/health-analytics" element={<Navigate to="/patient/analytics" replace />} />

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
