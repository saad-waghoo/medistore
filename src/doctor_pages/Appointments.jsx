import {
  Calendar,
  Clock,
  Search,
  Filter,
  User,
  Stethoscope,
  ChevronDown,
  Check,
  X,
} from "lucide-react";
import { AppointmentCard } from "@/doctor_components/AppointmentCard";
import { Button } from "@/doctor_components/ui/button";
import { Input } from "@/doctor_components/ui/input";
import { Badge } from "@/doctor_components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/doctor_components/ui/card";
import { useState, useMemo } from "react";

const Appointments = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");

  const [appointments, setAppointments] = useState([
    {
      id: 1,
      patientName: "Shreya Sawant",
      appointmentType: "Annual Checkup",
      date: "October 1st, 2025",
      time: "10:00 AM",
      status: "confirmed",
    },
    {
      id: 2,
      patientName: "Mannan Mallik",
      appointmentType: "Follow-up - Asthma",
      date: "October 1st, 2025",
      time: "11:30 AM",
      status: "confirmed",
    },
    {
      id: 3,
      patientName: "Priya Sharma",
      appointmentType: "Migraine Consultation",
      date: "October 1st, 2025",
      time: "2:00 PM",
      status: "pending",
    },
    {
      id: 4,
      patientName: "Ruhan Naik",
      appointmentType: "Diabetes Review",
      date: "October 2nd, 2025",
      time: "9:00 AM",
      status: "confirmed",
    },
    {
      id: 5,
      patientName: "Jasprit Bumrah",
      appointmentType: "New Patient Consultation",
      date: "October 2nd, 2025",
      time: "3:00 PM",
      status: "pending",
    },
  ]);

  // Filter appointments based on search and filters
  const filteredAppointments = useMemo(() => {
    return appointments.filter((appointment) => {
      const matchesSearch =
        appointment.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        appointment.appointmentType.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === "all" || appointment.status === statusFilter;
      const matchesDate = dateFilter === "all" || appointment.date.includes(dateFilter);

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [appointments, searchTerm, statusFilter, dateFilter]);

  // Group appointments by date
  const groupedAppointments = useMemo(() => {
    const groups = {};
    filteredAppointments.forEach((appointment) => {
      if (!groups[appointment.date]) {
        groups[appointment.date] = [];
      }
      groups[appointment.date].push(appointment);
    });
    return groups;
  }, [filteredAppointments]);

  const handleConfirmAppointment = (appointmentId) => {
    setAppointments((prev) =>
      prev.map((apt) => (apt.id === appointmentId ? { ...apt, status: "confirmed" } : apt))
    );
  };

  const handleCancelAppointment = (appointmentId) => {
    setAppointments((prev) =>
      prev.map((apt) => (apt.id === appointmentId ? { ...apt, status: "cancelled" } : apt))
    );
  };

  const handleRescheduleAppointment = (appointmentId) => {
    // In a real app, this would open a reschedule modal
    alert(`Reschedule appointment ${appointmentId}`);
  };

  const todayAppointments = appointments.filter((apt) => apt.date === "October 1st, 2025");
  const tomorrowAppointments = appointments.filter((apt) => apt.date === "October 2nd, 2025");

  const getStatusColor = (status) => {
    switch (status) {
      case "confirmed":
        return "bg-green-100 text-green-800 border-green-300";
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "cancelled":
        return "bg-red-100 text-red-800 border-red-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30 p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header Section */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8">
          <div className="flex items-center gap-4 mb-4 lg:mb-0">
            <div className="p-3 bg-gradient-to-br from-primary to-blue-600 rounded-2xl shadow-lg">
              <Calendar className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold text-foreground">Appointments</h1>
              <p className="text-muted-foreground mt-1">Manage your daily schedule and patient appointments</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="px-3 py-1.5 text-sm bg-white/80 backdrop-blur-sm">
              {appointments.length} Total
            </Badge>
            <Badge className="px-3 py-1.5 text-sm bg-green-100 text-green-800 border-green-300">
              {appointments.filter((a) => a.status === "confirmed").length} Confirmed
            </Badge>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Today</p>
                  <p className="text-2xl font-bold mt-1">{todayAppointments.length}</p>
                </div>
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Clock className="h-4 w-4 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Tomorrow</p>
                  <p className="text-2xl font-bold mt-1">{tomorrowAppointments.length}</p>
                </div>
                <div className="p-2 bg-orange-100 rounded-lg">
                  <Calendar className="h-4 w-4 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Confirmed</p>
                  <p className="text-2xl font-bold mt-1">
                    {appointments.filter((a) => a.status === "confirmed").length}
                  </p>
                </div>
                <div className="p-2 bg-green-100 rounded-lg">
                  <User className="h-4 w-4 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Pending</p>
                  <p className="text-2xl font-bold mt-1">
                    {appointments.filter((a) => a.status === "pending").length}
                  </p>
                </div>
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Clock className="h-4 w-4 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <div className="mb-8 space-y-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search appointments by patient name or type..."
                className="pl-10 h-12 text-lg border-border/50 bg-white/80 backdrop-blur-sm shadow-sm rounded-xl"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <select
                className="h-12 px-4 border border-border/50 bg-white/80 backdrop-blur-sm shadow-sm rounded-xl text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="confirmed">Confirmed</option>
                <option value="pending">Pending</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <select
                className="h-12 px-4 border border-border/50 bg-white/80 backdrop-blur-sm shadow-sm rounded-xl text-sm"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              >
                <option value="all">All Dates</option>
                <option value="October 1st">Today</option>
                <option value="October 2nd">Tomorrow</option>
              </select>
            </div>
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap gap-2">
            <Badge
              variant={statusFilter === "all" ? "secondary" : "outline"}
              className="px-3 py-1.5 cursor-pointer hover:bg-primary/10 transition-colors bg-white/80"
              onClick={() => setStatusFilter("all")}
            >
              All Appointments
            </Badge>
            <Badge
              variant={dateFilter === "October 1st" ? "secondary" : "outline"}
              className="px-3 py-1.5 cursor-pointer hover:bg-primary/10 transition-colors"
              onClick={() => setDateFilter("October 1st")}
            >
              Today
            </Badge>
            <Badge
              variant={dateFilter === "October 2nd" ? "secondary" : "outline"}
              className="px-3 py-1.5 cursor-pointer hover:bg-primary/10 transition-colors"
              onClick={() => setDateFilter("October 2nd")}
            >
              Tomorrow
            </Badge>
            <Badge
              variant={statusFilter === "confirmed" ? "secondary" : "outline"}
              className="px-3 py-1.5 cursor-pointer hover:bg-primary/10 transition-colors"
              onClick={() => setStatusFilter("confirmed")}
            >
              Confirmed
            </Badge>
            <Badge
              variant={statusFilter === "pending" ? "secondary" : "outline"}
              className="px-3 py-1.5 cursor-pointer hover:bg-primary/10 transition-colors"
              onClick={() => setStatusFilter("pending")}
            >
              Pending
            </Badge>
          </div>
        </div>

        {/* Appointments by Date */}
        <div className="space-y-8">
          {Object.keys(groupedAppointments).length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No appointments found</h3>
              <p className="text-muted-foreground">Try adjusting your search or filters</p>
            </div>
          ) : (
            Object.entries(groupedAppointments).map(([date, dateAppointments]) => (
              <div key={date}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Calendar className="h-5 w-5 text-blue-600" />
                  </div>
                  <h2 className="text-2xl font-bold text-foreground">{date}</h2>
                  <Badge variant="outline" className="ml-2 bg-blue-50 text-blue-700">
                    {dateAppointments.length} appointments
                  </Badge>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {dateAppointments.map((appointment) => (
                    <Card
                      key={appointment.id}
                      className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg hover:shadow-xl transition-all duration-200"
                    >
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="text-xl font-semibold text-foreground">{appointment.patientName}</h3>
                            <p className="text-muted-foreground">{appointment.appointmentType}</p>
                          </div>
                          <Badge className={`${getStatusColor(appointment.status)} capitalize`}>
                            {appointment.status}
                          </Badge>
                        </div>

                        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            <span>{appointment.date}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            <span>{appointment.time}</span>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        {appointment.status === "pending" && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700 text-white flex-1"
                              onClick={() => handleConfirmAppointment(appointment.id)}
                            >
                              <Check className="h-4 w-4 mr-1" />
                              Confirm
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1 text-red-600 border-red-300 hover:bg-red-50"
                              onClick={() => handleCancelAppointment(appointment.id)}
                            >
                              <X className="h-4 w-4 mr-1" />
                              Cancel
                            </Button>
                          </div>
                        )}

                        {appointment.status === "confirmed" && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1"
                              onClick={() => handleRescheduleAppointment(appointment.id)}
                            >
                              Reschedule
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 border-red-300 hover:bg-red-50"
                              onClick={() => handleCancelAppointment(appointment.id)}
                            >
                              <X className="h-4 w-4 mr-1" />
                              Cancel
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Appointments;
