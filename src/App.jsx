import RegisterDoctor from "./pages/RegisterDoctor";
import RegisterAdmin from "./pages/RegisterAdmin";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import LoginPage from "./pages/LoginPage";
import RoleSelectionPage from "./pages/RoleSelectionPage";
import RegisterPatient from "./pages/RegisterPatient";

import PatientDashboard from "./pages/PatientDashboard";
import MedicalRecordsPage from "./pages/MedicalRecordsPage";
import MedicationsPage from "./pages/MedicationsPage";
import AppointmentsPage from "./pages/AppointmentsPage";
import HealthAnalyticsPage from "./pages/HealthAnalyticsPage";
import NotFound from "./pages/NotFound";

// ✅ ADMIN IMPORTS
import Index from "@/admin_pages/Index";
import ManageUsers from "@/admin_pages/ManageUsers";
import EditRecords from "@/admin_pages/EditRecords";
import SystemLogs from "@/admin_pages/SystemLogs";
import PatientDetail from "@/admin_pages/PatientDetail";
import DashboardLayout from "@/admin_components/DashboardLayout";
import { SystemLogsProvider } from "@/admin_context/SystemLogsContext";

// ✅ Query Client
const queryClient = new QueryClient();

// ✅ Simple Admin Auth Guard
const AdminRoute = ({ children }) => {
  let admin = null;
  try {
    admin = JSON.parse(localStorage.getItem("medistore:admin"));
  } catch {}
  if (!admin) return <Navigate to="/login" replace />;
  return children;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          {/* 🌐 PUBLIC ROUTES */}
          <Route path="/" element={<RoleSelectionPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register-patient" element={<RegisterPatient />} />
          <Route path="/register-doctor" element={<RegisterDoctor />} />
          <Route path="/register-admin" element={<RegisterAdmin />} />

          {/* 🩺 PATIENT ROUTES */}
          <Route path="/patient" element={<PatientDashboard />} />
          <Route path="/patient/records" element={<MedicalRecordsPage />} />
          <Route path="/patient/medications" element={<MedicationsPage />} />
          <Route path="/patient/appointments" element={<AppointmentsPage />} />
          <Route path="/patient/analytics" element={<HealthAnalyticsPage />} />

          {/* 🧠 ADMIN ROUTES — nested under /admin/* */}
          <Route
            path="/admin/*"
            element={
              <AdminRoute>
                <SystemLogsProvider>
                  <DashboardLayout />
                </SystemLogsProvider>
              </AdminRoute>
            }
          >
            {/* ✅ These will render inside <Outlet /> in DashboardLayout */}
            <Route index element={<Index />} />
            <Route path="users" element={<ManageUsers />} />
            <Route path="records" element={<EditRecords />} />
            <Route path="logs" element={<SystemLogs />} />
            <Route path="patient/:patientId" element={<PatientDetail />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* 🚫 404 CATCH-ALL */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
