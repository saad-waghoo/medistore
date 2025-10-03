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
import PatientDashboard from "./pages/PatientDashboard";
import MedicalRecordsPage from "./pages/MedicalRecordsPage";
import MedicationsPage from "./pages/MedicationsPage";
import AppointmentsPage from "./pages/AppointmentsPage";
import HealthAnalyticsPage from "./pages/HealthAnalyticsPage";
import NotFound from "./pages/NotFound";
import RegisterPage from "./pages/RegisterPage";
const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />   
          <Route path="/role-selection" element={<RoleSelectionPage />} />
          <Route
            path="/dashboard"
            element={
              <div className="flex min-h-screen w-full bg-background">
                <Sidebar />
                <main className="flex-1 ml-64 p-8">
                  <PatientDashboard />
                </main>
              </div>
            }
          />
          <Route
            path="/medical-records"
            element={
              <div className="flex min-h-screen w-full bg-background">
                <Sidebar />
                <main className="flex-1 ml-64 p-8">
                  <MedicalRecordsPage />
                </main>
              </div>
            }
          />
          <Route
            path="/medications"
            element={
              <div className="flex min-h-screen w-full bg-background">
                <Sidebar />
                <main className="flex-1 ml-64 p-8">
                  <MedicationsPage />
                </main>
              </div>
            }
          />
          <Route
            path="/appointments"
            element={
              <div className="flex min-h-screen w-full bg-background">
                <Sidebar />
                <main className="flex-1 ml-64 p-8">
                  <AppointmentsPage />
                </main>
              </div>
            }
          />
          <Route
            path="/health-analytics"
            element={
              <div className="flex min-h-screen w-full bg-background">
                <Sidebar />
                <main className="flex-1 ml-64 p-8">
                  <HealthAnalyticsPage />
                </main>
              </div>
            }
          />
          <Route
            path="/doctor"
            element={
              <div className="flex min-h-screen w-full bg-background">
                <Sidebar />
                <main className="flex-1 ml-64 p-8">
                  <DoctorDashboard />
                </main>
              </div>
            }
          />
          <Route
            path="/admin"
            element={
              <div className="flex min-h-screen w-full bg-background">
                <Sidebar />
                <main className="flex-1 ml-64 p-8">
                  <AdminDashboard />
                </main>
              </div>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
