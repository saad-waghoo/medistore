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
      <div className="space-y-2">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 via-gray-800 to-gray-700 bg-clip-text text-transparent">
          {user?.name || 'Admin'}'s Dashboard
        </h1>
        <p className="text-base text-gray-600">
          Welcome back! Here's your system overview and analytics.
        </p>
      </div>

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
      <Card className="p-8 shadow-lg border border-gray-100 transition-all duration-300 hover:shadow-xl bg-white">
        <div className="flex items-start gap-4 mb-8">
          <div className="bg-gradient-to-br from-teal-500 to-emerald-500 p-3 rounded-xl shadow-sm">
            <BarChart3 className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-gray-900 mb-1">Patient Growth Trend</h2>
            <p className="text-gray-600">
              Cumulative patient registration over time
            </p>
          </div>
        </div>

        {monthlyData.length > 0 ? (
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="month" 
                stroke="#9ca3af" 
                fontSize={13}
                tickLine={false}
                axisLine={{ stroke: '#e5e7eb' }}
              />
              <YAxis 
                stroke="#9ca3af" 
                fontSize={13}
                tickLine={false}
                axisLine={{ stroke: '#e5e7eb' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "white",
                  border: "1px solid #e5e7eb",
                  borderRadius: "12px",
                  boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
                  padding: "12px 16px"
                }}
                labelStyle={{ fontWeight: 600, color: "#374151", marginBottom: "4px" }}
              />
              <Line
                type="monotone"
                dataKey="total"
                stroke="#14b8a6"
                strokeWidth={3}
                dot={{ fill: "#14b8a6", strokeWidth: 2, r: 5 }}
                activeDot={{ r: 7, fill: "#0d9488", strokeWidth: 3, stroke: "#fff" }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[320px] flex items-center justify-center border-2 border-dashed border-gray-200 rounded-xl bg-gray-50">
            <div className="text-center">
              <BarChart3 className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 text-lg font-medium">No patient data available yet</p>
              <p className="text-gray-400 text-sm mt-1">Patient registrations will appear here</p>
            </div>
          </div>
        )}
      </Card>

      {/* Quick Stats Summary */}
      <Card className="p-8 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 border-0 shadow-lg">
        <h3 className="text-xl font-bold text-gray-900 mb-6">Platform Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center p-4 bg-white/80 backdrop-blur-sm rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
            <p className="text-4xl font-bold text-blue-600 mb-2">{stats.totalPatients + stats.totalDoctors}</p>
            <p className="text-sm font-medium text-gray-600">Total Users</p>
          </div>
          <div className="text-center p-4 bg-white/80 backdrop-blur-sm rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
            <p className="text-4xl font-bold text-green-600 mb-2">{stats.totalDoctors}</p>
            <p className="text-sm font-medium text-gray-600">Active Doctors</p>
          </div>
          <div className="text-center p-4 bg-white/80 backdrop-blur-sm rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
            <p className="text-4xl font-bold text-purple-600 mb-2">{stats.totalAppointments}</p>
            <p className="text-sm font-medium text-gray-600">Appointments</p>
          </div>
          <div className="text-center p-4 bg-white/80 backdrop-blur-sm rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
            <p className="text-4xl font-bold text-orange-600 mb-2">{stats.pendingAppointments}</p>
            <p className="text-sm font-medium text-gray-600">Pending</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
