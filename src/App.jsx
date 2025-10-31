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

// ✅ DOCTOR IMPORTS
import { SidebarProvider } from "@/doctor_components/ui/sidebar";
import { AppSidebar } from "@/doctor_components/AppSidebar";
import DoctorDashboard from "@/doctor_pages/Dashboard";
import DoctorPatients from "@/doctor_pages/Patients";
import DoctorPatientDetail from "@/doctor_pages/PatientDetail";
import DoctorAppointments from "@/doctor_pages/Appointments";
import DoctorPrescriptions from "@/doctor_pages/Prescriptions";
import DoctorNotFound from "@/doctor_pages/NotFound";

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

// ✅ Simple Doctor Auth Guard
const DoctorRoute = ({ children }) => {
  let doctor = null;
  try {
    // Check both possible storage locations for backward compatibility
    doctor = JSON.parse(localStorage.getItem("medistore:doctor")) || 
             JSON.parse(localStorage.getItem("medistore:user"));
  } catch {}
  if (!doctor || doctor.role !== "doctor") return <Navigate to="/login" replace />;
  return children;
};

// ✅ Simple Patient Auth Guard
const PatientRoute = ({ children }) => {
  let patient = null;
  try {
    patient = JSON.parse(localStorage.getItem("medistore:user"));
  } catch {}
  if (!patient || patient.role !== "patient") return <Navigate to="/login" replace />;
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

          {/* 🩺 PATIENT ROUTES — nested under /patient/* */}
          <Route
            path="/patient/*"
            element={
              <PatientRoute>
                <PatientDashboard />
              </PatientRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<div>Patient Dashboard Content</div>} />
            <Route path="records" element={<MedicalRecordsPage />} />
            <Route path="medications" element={<MedicationsPage />} />
            <Route path="appointments" element={<AppointmentsPage />} />
            <Route path="analytics" element={<HealthAnalyticsPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>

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
            <Route index element={<Index />} />
            <Route path="users" element={<ManageUsers />} />
            <Route path="records" element={<EditRecords />} />
            <Route path="logs" element={<SystemLogs />} />
            <Route path="patient/:patientId" element={<PatientDetail />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* 👨‍⚕️ DOCTOR ROUTES — nested under /doctor/* */}
          <Route
            path="/doctor/*"
            element={
              <DoctorRoute>
                <SidebarProvider>
                  <div className="flex min-h-screen w-full">
                    <AppSidebar />
                    <main className="flex-1">
                      <Routes>
                        <Route index element={<DoctorDashboard />} />
                        <Route path="patients" element={<DoctorPatients />} />
                        <Route path="patients/:patientId" element={<DoctorPatientDetail />} />
                        <Route path="appointments" element={<DoctorAppointments />} />
                        <Route path="prescriptions" element={<DoctorPrescriptions />} />
                        <Route path="*" element={<DoctorNotFound />} />
                      </Routes>
                    </main>
                  </div>
                </SidebarProvider>
              </DoctorRoute>
            }
          />

          {/* 🚫 404 CATCH-ALL */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;