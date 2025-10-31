import { useEffect, useState } from "react";
import { Users, UserPlus, BarChart3 } from "lucide-react";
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

export default function Index() {
  const [adminName, setAdminName] = useState("Admin");
  const [stats, setStats] = useState({ totalPatients: 0, totalDoctors: 0 });
  const [lifetimeStats, setLifetimeStats] = useState({ patients: 0, doctors: 0 });
  const [viewMode, setViewMode] = useState({ patients: "month", doctors: "month" });
  const [monthlyData, setMonthlyData] = useState([]);

  const getMonthKey = (date) => date.toLocaleString("default", { month: "short", year: "numeric" });

  const generatePatientGrowthData = (currentTotalPatients) => {
    const growthData = JSON.parse(localStorage.getItem("growthData")) || {};
    const now = new Date();
    const currentMonthKey = getMonthKey(now);
    growthData[currentMonthKey] = { total: currentTotalPatients };
    const monthKeys = Object.keys(growthData).sort((a, b) => new Date(`1 ${a}`) - new Date(`1 ${b}`));
    const chartData = monthKeys.map((month) => ({
      month,
      total: growthData[month].total,
    }));
    const lastSixMonths = chartData.slice(-6);
    localStorage.setItem("growthData", JSON.stringify(growthData));
    setMonthlyData(lastSixMonths);
  };

  const fetchCounts = () => {
    try {
      const saved = localStorage.getItem("users");
      if (saved) {
        const users = JSON.parse(saved);
        const currentUser = JSON.parse(localStorage.getItem("currentUser"));
        if (currentUser?.name) setAdminName(currentUser.name);
        const totalPatients = users.filter((u) => u.role?.toLowerCase() === "patient").length;
        const totalDoctors = users.filter((u) => u.role?.toLowerCase() === "doctor").length;

        setStats({ totalPatients, totalDoctors });
        generatePatientGrowthData(totalPatients);

        const growthData = JSON.parse(localStorage.getItem("growthData")) || {};
        const allTimePatients = Math.max(...Object.values(growthData).map((g) => g.total), totalPatients);
        const lifetimeDoctors = Math.round(totalDoctors + totalPatients * 0.05);
        setLifetimeStats({ patients: allTimePatients, doctors: lifetimeDoctors });
      }
    } catch (err) {
      console.error("Error loading users:", err);
    }
  };

  useEffect(() => {
    if (!localStorage.getItem("growthData")) localStorage.setItem("growthData", JSON.stringify({}));
    fetchCounts();
    window.addEventListener("storage", fetchCounts);
    return () => window.removeEventListener("storage", fetchCounts);
  }, []);

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem("growthData")) || {};
    const monthKeys = Object.keys(saved).sort((a, b) => new Date(`1 ${a}`) - new Date(`1 ${b}`));
    const chartData = monthKeys.map((month) => ({
      month,
      total: saved[month].total,
    }));
    setMonthlyData(chartData.slice(-6));
  }, []);

  const getDisplayText = (type, monthVal, lifetimeVal) =>
    viewMode[type] === "month" ? `This Month: ${monthVal}` : `Lifetime: ${lifetimeVal}`;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center md:text-left">
        <h1 className="text-4xl font-bold text-foreground mb-2 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
          {adminName}'s Dashboard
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
              <p className="text-white/80 text-sm">Updated automatically</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Patients */}
        <StatCard
          title="Total Patients"
          value={
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="secondary"
                  className="w-full text-lg font-semibold flex justify-between items-center p-6 hover:shadow-md transition-all duration-200"
                >
                  {getDisplayText("patients", stats.totalPatients, lifetimeStats.patients)}
                  <Users className="h-5 w-5 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-[220px]">
                <DropdownMenuItem
                  onClick={() => setViewMode((prev) => ({ ...prev, patients: "month" }))}
                  className="cursor-pointer py-3"
                >
                  <div className="flex justify-between w-full">
                    <span>This Month:</span>
                    <span className="font-semibold">{stats.totalPatients}</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setViewMode((prev) => ({ ...prev, patients: "lifetime" }))}
                  className="cursor-pointer py-3"
                >
                  <div className="flex justify-between w-full">
                    <span>Lifetime:</span>
                    <span className="font-semibold">{lifetimeStats.patients}</span>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          }
          icon={Users}
          iconColor="blue"
          description="Registered patients in the system"
        />

        {/* Doctors */}
        <StatCard
          title="Total Doctors"
          value={
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="secondary"
                  className="w-full text-lg font-semibold flex justify-between items-center p-6 hover:shadow-md transition-all duration-200"
                >
                  {getDisplayText("doctors", stats.totalDoctors, lifetimeStats.doctors)}
                  <UserPlus className="h-5 w-5 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-[220px]">
                <DropdownMenuItem
                  onClick={() => setViewMode((prev) => ({ ...prev, doctors: "month" }))}
                  className="cursor-pointer py-3"
                >
                  <div className="flex justify-between w-full">
                    <span>This Month:</span>
                    <span className="font-semibold">{stats.totalDoctors}</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setViewMode((prev) => ({ ...prev, doctors: "lifetime" }))}
                  className="cursor-pointer py-3"
                >
                  <div className="flex justify-between w-full">
                    <span>Lifetime:</span>
                    <span className="font-semibold">{lifetimeStats.doctors}</span>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          }
          icon={UserPlus}
          iconColor="green"
          description="Medical professionals registered"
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
              Last 6 months patient registration trend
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
    </div>
  );
}
