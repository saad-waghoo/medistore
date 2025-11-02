import { useEffect, useState } from "react";
import { Users, UserPlus, BarChart3, Calendar, Loader2 } from "lucide-react";
import { StatCard } from "@/admin_components/StatCard";
import { Card } from "@/admin_components/ui/card";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/admin_components/ui/dropdown-menu";
import { Button } from "@/admin_components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { getAdminUsers, getAdminAppointments } from "@/lib/api";

export default function Index() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ 
    totalPatients: 0, 
    totalDoctors: 0,
    totalAppointments: 0,
    pendingAppointments: 0 
  });
  const [viewMode, setViewMode] = useState({ patients: "total", doctors: "total" });
  const [monthlyData, setMonthlyData] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch users and appointments from API
      const [usersRes, appointmentsRes] = await Promise.all([
        getAdminUsers(),
        getAdminAppointments(),
      ]);

      const users = usersRes.data || [];
      const appointments = appointmentsRes.data || [];

      // Calculate stats
      const patients = users.filter(u => u.role?.toLowerCase() === 'patient');
      const doctors = users.filter(u => u.role?.toLowerCase() === 'doctor');
      const pending = appointments.filter(appt => appt.status === 'pending');

      setStats({
        totalPatients: patients.length,
        totalDoctors: doctors.length,
        totalAppointments: appointments.length,
        pendingAppointments: pending.length,
      });

      // Generate monthly growth data from user creation dates
      generateGrowthData(patients);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateGrowthData = (patients) => {
    // Group patients by month
    const monthCounts = {};
    
    patients.forEach(patient => {
      if (patient.createdAt) {
        const date = new Date(patient.createdAt);
        const monthKey = date.toLocaleString("default", { month: "short", year: "numeric" });
        monthCounts[monthKey] = (monthCounts[monthKey] || 0) + 1;
      }
    });

    // Convert to chart format and get last 6 months
    const sortedMonths = Object.keys(monthCounts).sort((a, b) => 
      new Date(`1 ${a}`) - new Date(`1 ${b}`)
    );

    // Calculate cumulative totals
    let cumulative = 0;
    const chartData = sortedMonths.map(month => {
      cumulative += monthCounts[month];
      return {
        month,
        total: cumulative,
      };
    });

    // Get last 6 months
    setMonthlyData(chartData.slice(-6));
  };

  const getDisplayText = (type) => {
    if (type === "patients") {
      return `Total: ${stats.totalPatients}`;
    } else {
      return `Total: ${stats.totalDoctors}`;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto" />
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center md:text-left">
        <h1 className="text-4xl font-bold text-foreground mb-2 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
          {user?.name || 'Admin'}'s Dashboard
        </h1>
        <p className="text-lg text-muted-foreground">
          Welcome back! Here's your system overview and analytics.
        </p>
      </div>

      {/* System Overview */}
      <Card className="bg-gradient-to-r from-primary to-primary/90 p-8 shadow-xl border-0 transition-all duration-300 hover:shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">System Overview</h2>
            <p className="text-white/90 text-lg max-w-2xl">
              Monitor and manage all aspects of the MediStore platform. Track patient growth, doctor registrations, and
              system performance in real-time.
            </p>
          </div>
          <div className="mt-4 md:mt-0">
            <div className="bg-white/20 backdrop-blur-sm rounded-lg p-4 border border-white/30">
              <p className="text-white font-semibold">Real-time Analytics</p>
              <p className="text-white/80 text-sm">Updated from database</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Patients */}
        <StatCard
          title="Total Patients"
          value={stats.totalPatients}
          icon={Users}
          iconColor="blue"
          description="Registered patients in the system"
        />

        {/* Doctors */}
        <StatCard
          title="Total Doctors"
          value={stats.totalDoctors}
          icon={UserPlus}
          iconColor="green"
          description="Medical professionals registered"
        />

        {/* Appointments */}
        <StatCard
          title="Total Appointments"
          value={stats.totalAppointments}
          icon={Calendar}
          iconColor="purple"
          description="All appointments in system"
        />

        {/* Pending */}
        <StatCard
          title="Pending Appointments"
          value={stats.pendingAppointments}
          icon={BarChart3}
          iconColor="orange"
          description="Awaiting doctor approval"
        />
      </div>

      {/* Growth Chart */}
      <Card className="p-6 shadow-card border-0 transition-all duration-300 hover:shadow-xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-primary/10 p-2 rounded-lg">
            <BarChart3 className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Patient Growth Trend</h2>
            <p className="text-muted-foreground text-sm">
              Cumulative patient registration over time
            </p>
          </div>
        </div>

        {monthlyData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" stroke="#666" fontSize={12} />
              <YAxis stroke="#666" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "white",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                }}
              />
              <Line
                type="monotone"
                dataKey="total"
                stroke="#16a34a"
                strokeWidth={3}
                dot={{ fill: "#16a34a", strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, fill: "#15803d" }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[300px] flex items-center justify-center border-2 border-dashed border-gray-200 rounded-lg">
            <div className="text-center">
              <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No patient data available yet</p>
              <p className="text-gray-400 text-sm">Patient registrations will appear here</p>
            </div>
          </div>
        )}
      </Card>

      {/* Quick Stats Summary */}
      <Card className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
        <h3 className="text-lg font-semibold text-foreground mb-4">Platform Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-3xl font-bold text-blue-600">{stats.totalPatients + stats.totalDoctors}</p>
            <p className="text-sm text-muted-foreground">Total Users</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-green-600">{stats.totalDoctors}</p>
            <p className="text-sm text-muted-foreground">Active Doctors</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-purple-600">{stats.totalAppointments}</p>
            <p className="text-sm text-muted-foreground">Appointments</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-orange-600">{stats.pendingAppointments}</p>
            <p className="text-sm text-muted-foreground">Pending</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
