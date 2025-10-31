import {
  Users,
  Calendar,
  Bell,
  ChevronRight,
  Stethoscope,
  TrendingUp,
} from "lucide-react";
import { StatCard } from "@/doctor_components/StatCard";
import { NotificationItem } from "@/doctor_components/NotificationItem";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/doctor_components/ui/card";

const Dashboard = () => {
  const notifications = [
    {
      title: "New appointment request from Shreya Sawant",
      time: "5 min ago",
      type: "appointment",
      unread: true,
    },
    {
      title: "Lab results uploaded for Patient ID #1234",
      time: "1 hour ago",
      type: "lab",
      unread: true,
    },
    {
      title: "Prescription approved for Jayden Rodrigues",
      time: "2 hours ago",
      type: "prescription",
      unread: false,
    },
  ];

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
                      Dr. Tushar
                    </span>
                  </h1>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">
                      Cardiologist
                    </span>
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      Active now
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-lg text-muted-foreground max-w-2xl leading-relaxed">
                Nanavati Hospital, Cardiology Department •{" "}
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
                <div className="text-2xl font-bold text-foreground">248</div>
                <div className="text-xs text-muted-foreground mt-1">
                  Patients
                </div>
                <div className="flex items-center justify-center gap-1 text-xs text-green-600 mt-2">
                  <TrendingUp className="h-3 w-3" />
                  +12
                </div>
              </div>
              <div className="text-center p-4 bg-white/80 backdrop-blur-sm rounded-2xl border border-border/50 shadow-sm min-w-[100px]">
                <div className="text-2xl font-bold text-foreground">18</div>
                <div className="text-xs text-muted-foreground mt-1">
                  Appointments
                </div>
                <div className="text-xs text-orange-600 mt-2 font-medium">
                  Today: 5
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Left Column - Stats Cards */}
          <div className="xl:col-span-2 space-y-6">
            {/* Enhanced Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <StatCard
                icon={Users}
                value="248"
                label="Total Patients"
                subtitle="+12 this month"
                subtitleColor="text-green-600"
                linkTo="/doctor/patients"
                gradient="from-blue-500 to-indigo-600"
                className="hover:scale-[1.02] transition-transform duration-200"
              />
              <StatCard
                icon={Calendar}
                value="18"
                label="Upcoming Appointments"
                subtitle="Today: 5"
                subtitleColor="text-orange-600"
                linkTo="/doctor/appointments"
                gradient="from-orange-500 to-red-500"
                className="hover:scale-[1.02] transition-transform duration-200"
              />
            </div>

            {/* Additional Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">
                        Consultations
                      </p>
                      <p className="text-2xl font-bold mt-1">42</p>
                    </div>
                    <div className="p-2 bg-green-100 rounded-lg">
                      <Stethoscope className="h-4 w-4 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">
                        Pending
                      </p>
                      <p className="text-2xl font-bold mt-1">8</p>
                    </div>
                    <div className="p-2 bg-yellow-100 rounded-lg">
                      <Bell className="h-4 w-4 text-yellow-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">
                        Completed
                      </p>
                      <p className="text-2xl font-bold mt-1">34</p>
                    </div>
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Calendar className="h-4 w-4 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Right Column - Notifications */}
          <div className="xl:col-span-1">
            <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg h-full">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-3 text-xl font-semibold">
                    <div className="p-2 bg-gradient-to-br from-primary to-primary/80 rounded-xl">
                      <Bell className="h-5 w-5 text-white" />
                    </div>
                    Notifications
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                    <span className="text-sm font-medium text-foreground">
                      2 new
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-4">
                  {notifications.map((notification, index) => (
                    <NotificationItem
                      key={index}
                      title={notification.title}
                      time={notification.time}
                      type={notification.type}
                      unread={notification.unread}
                    />
                  ))}
                </div>
                <button className="w-full mt-6 py-3 text-primary font-medium text-sm hover:bg-primary/5 rounded-xl transition-colors flex items-center justify-center gap-2 group">
                  View all notifications
                  <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;