import { useState, useEffect } from "react";
import {
  Users,
  Calendar,
  Bell,
  ChevronRight,
  Stethoscope,
  TrendingUp,
  Loader2,
} from "lucide-react";
import { StatCard } from "@/doctor_components/StatCard";
import { NotificationItem } from "@/doctor_components/NotificationItem";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/doctor_components/ui/card";
import { getDoctorPatients, getDoctorAppointments } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalPatients: 0,
    totalAppointments: 0,
    todayAppointments: 0,
    pendingAppointments: 0,
    completedConsultations: 0,
  });
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch patients and appointments
      const [patientsRes, appointmentsRes] = await Promise.all([
        getDoctorPatients(),
        getDoctorAppointments(),
      ]);

      const patients = patientsRes.data || [];
      const appointments = appointmentsRes.data || [];

      // Calculate stats
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const todayAppts = appointments.filter(appt => {
        const apptDate = new Date(appt.date);
        apptDate.setHours(0, 0, 0, 0);
        return apptDate.getTime() === today.getTime();
      });

      const pending = appointments.filter(appt => appt.status === 'pending');
      const completed = appointments.filter(appt => appt.status === 'completed');

      // Get upcoming appointments (next 5)
      const upcoming = appointments
        .filter(appt => new Date(appt.date) >= today && appt.status !== 'cancelled')
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(0, 5);

      setStats({
        totalPatients: patients.length,
        totalAppointments: appointments.length,
        todayAppointments: todayAppts.length,
        pendingAppointments: pending.length,
        completedConsultations: completed.length,
      });

      setRecentAppointments(upcoming);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Create notifications from pending appointments
  const notifications = recentAppointments
    .filter(appt => appt.status === 'pending')
    .slice(0, 3)
    .map(appt => ({
      title: `New appointment request from ${appt.patient?.name || 'Patient'}`,
      time: 'Pending',
      type: 'appointment',
      unread: true,
    }));

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto" />
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-indigo-50/30">
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        {/* Welcome Section */}
        <div className="mb-8 lg:mb-12">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-gradient-to-br from-primary to-primary/80 rounded-2xl shadow-lg">
                  <Stethoscope className="h-7 w-7 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl lg:text-4xl font-bold text-foreground">
                    Welcome back,{" "}
                    <span className="text-transparent bg-gradient-to-r from-primary to-blue-600 bg-clip-text">
                      {user?.name || 'Doctor'}
                    </span>
                  </h1>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">
                      {user?.role || 'Doctor'}
                    </span>
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      Active now
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-lg text-muted-foreground max-w-2xl leading-relaxed">
                {new Date().toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>

            {/* Stats Overview */}
            <div className="flex gap-4 lg:gap-6">
              <div className="text-center p-4 bg-white/80 backdrop-blur-sm rounded-2xl border border-border/50 shadow-sm min-w-[100px]">
                <div className="text-2xl font-bold text-foreground">{stats.totalPatients}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  Patients
                </div>
              </div>
              <div className="text-center p-4 bg-white/80 backdrop-blur-sm rounded-2xl border border-border/50 shadow-sm min-w-[100px]">
                <div className="text-2xl font-bold text-foreground">{stats.totalAppointments}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  Appointments
                </div>
                <div className="text-xs text-orange-600 mt-2 font-medium">
                  Today: {stats.todayAppointments}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            label="Total Patients"
            value={stats.totalPatients}
            icon={Users}
            linkTo="/doctor/patients"
          />
          <StatCard
            label="Total Appointments"
            value={stats.totalAppointments}
            subtitle={`Today: ${stats.todayAppointments}`}
            subtitleColor="text-orange-600"
            icon={Calendar}
            linkTo="/doctor/appointments"
          />
          <StatCard
            label="Pending Requests"
            value={stats.pendingAppointments}
            subtitle="Awaiting response"
            subtitleColor="text-yellow-600"
            icon={Bell}
            linkTo="/doctor/appointments"
          />
          <StatCard
            label="Completed Visits"
            value={stats.completedConsultations}
            subtitle="All time"
            subtitleColor="text-green-600"
            icon={TrendingUp}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Upcoming Appointments */}
          <div className="lg:col-span-2">
            <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Calendar className="h-5 w-5 text-primary" />
                  Upcoming Appointments
                </CardTitle>
              </CardHeader>
              <CardContent>
                {recentAppointments.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No upcoming appointments
                  </div>
                ) : (
                  <div className="space-y-4">
                    {recentAppointments.map((appointment) => (
                      <div
                        key={appointment._id}
                        className="p-4 border border-border rounded-xl hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold text-foreground">
                                {appointment.patient?.name || 'Patient'}
                              </h3>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                appointment.status === 'pending' 
                                  ? 'bg-yellow-100 text-yellow-800' 
                                  : appointment.status === 'scheduled'
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}>
                                {appointment.status}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {new Date(appointment.date).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })} at {appointment.time}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Notifications */}
          <div className="lg:col-span-1">
            <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-sm">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <Bell className="h-5 w-5 text-primary" />
                    Notifications
                  </CardTitle>
                  {notifications.length > 0 && (
                    <span className="flex items-center gap-1.5 text-sm text-red-600 font-medium">
                      <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                      {notifications.length} new
                    </span>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {notifications.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No new notifications
                  </div>
                ) : (
                  <div className="space-y-3">
                    {notifications.map((notification, index) => (
                      <NotificationItem key={index} {...notification} />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
