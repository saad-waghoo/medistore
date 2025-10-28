import { Badge } from "@/components/Badge";
import { Calendar, Clock, MapPin, ChevronRight, User, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppointmentsPage() {
  const upcomingAppointments = [
    {
      id: 1,
      title: "General Checkup",
      provider: "Dr. Krish Dhameja",
      date: "October 15, 2025",
      time: "10:00 AM",
      location: "Main Clinic, Room 201",
      status: "Confirmed",
    },
    {
      id: 2,
      title: "Follow-up Visit",
      provider: "Dr. Saarthakk Suri",
      date: "October 22, 2025",
      time: "2:30 PM",
      location: "Cardiology Department",
      status: "Confirmed",
    },
    {
      id: 3,
      title: "Lab Work",
      provider: "Lab Technician",
      date: "November 5, 2025",
      time: "9:00 AM",
      location: "Laboratory, Ground Floor",
      status: "Scheduled",
    },
  ];

  const pastAppointments = [
    {
      id: 1,
      title: "Annual Physical",
      provider: "Dr. Luke Dsilva",
      date: "March 14, 2025",
      time: "11:00 AM",
      location: "Main Clinic, Room 105",
      status: "Completed",
    },
    {
      id: 2,
      title: "Dental Checkup",
      provider: "Dr. Hriday Doshi",
      date: "January 20, 2025",
      time: "3:00 PM",
      location: "Dental Wing",
      status: "Completed",
    },
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case "Confirmed":
        return "bg-green-100 text-green-800 border-green-200";
      case "Scheduled":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "Completed":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "Confirmed":
        return "✅";
      case "Scheduled":
        return "⏰";
      case "Completed":
        return "✅";
      default:
        return "📅";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              Appointments
            </h1>
            <p className="text-gray-600 mt-2">Manage your upcoming and past medical appointments</p>
          </div>
          <Button className="bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium px-6 py-2 rounded-xl">
            Book New Appointment
          </Button>
        </div>

        {/* Upcoming Appointments Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-3 h-8 bg-[#14b8a6] rounded-full"></div>
              <h2 className="text-2xl font-semibold text-gray-900">Upcoming Appointments</h2>
              <span className="bg-[#14b8a6] text-white text-sm font-medium px-3 py-1 rounded-full">
                {upcomingAppointments.length}
              </span>
            </div>
          </div>

          <div className="divide-y divide-gray-100">
            {upcomingAppointments.map((appointment) => (
              <div key={appointment.id} className="p-6 hover:bg-gray-50 transition-all duration-200 group">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Appointment Info */}
                  <div className="flex-1">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-[#14b8a6] to-emerald-500 rounded-2xl flex items-center justify-center shadow-sm">
                        <Stethoscope className="w-6 h-6 text-white" />
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3">
                          <h3 className="text-xl font-semibold text-gray-900 group-hover:text-[#14b8a6] transition-colors">
                            {appointment.title}
                          </h3>
                          <div className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(appointment.status)}`}>
                            <span className="text-xs">{getStatusIcon(appointment.status)}</span>
                            {appointment.status}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2 text-gray-700 mb-3">
                          <User className="w-4 h-4 text-gray-500" />
                          <span className="font-medium">{appointment.provider}</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                          <div className="flex items-center gap-2 text-gray-600">
                            <Calendar className="w-4 h-4 text-gray-500" />
                            <span>{appointment.date}</span>
                          </div>
                          <div className="flex items-center gap-2 text-gray-600">
                            <Clock className="w-4 h-4 text-gray-500" />
                            <span>{appointment.time}</span>
                          </div>
                          <div className="flex items-center gap-2 text-gray-600">
                            <MapPin className="w-4 h-4 text-gray-500" />
                            <span>{appointment.location}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col sm:flex-row lg:flex-col gap-2 lg:items-end">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="text-[#14b8a6] border-[#14b8a6] hover:bg-[#14b8a6] hover:text-white transition-all duration-200 rounded-xl px-4 py-2"
                    >
                      Reschedule
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-red-600 hover:text-white hover:bg-red-600 transition-all duration-200 rounded-xl px-4 py-2"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Past Appointments Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-3 h-8 bg-gray-400 rounded-full"></div>
              <h2 className="text-2xl font-semibold text-gray-900">Past Appointments</h2>
              <span className="bg-gray-400 text-white text-sm font-medium px-3 py-1 rounded-full">
                {pastAppointments.length}
              </span>
            </div>
          </div>

          <div className="divide-y divide-gray-100">
            {pastAppointments.map((appointment) => (
              <div key={appointment.id} className="p-6 hover:bg-gray-50 transition-all duration-200 group">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Appointment Info */}
                  <div className="flex-1">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-gray-400 to-gray-600 rounded-2xl flex items-center justify-center shadow-sm">
                        <Stethoscope className="w-6 h-6 text-white" />
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3">
                          <h3 className="text-xl font-semibold text-gray-900 group-hover:text-gray-700 transition-colors">
                            {appointment.title}
                          </h3>
                          <div className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(appointment.status)}`}>
                            <span className="text-xs">{getStatusIcon(appointment.status)}</span>
                            {appointment.status}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2 text-gray-700 mb-3">
                          <User className="w-4 h-4 text-gray-500" />
                          <span className="font-medium">{appointment.provider}</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                          <div className="flex items-center gap-2 text-gray-600">
                            <Calendar className="w-4 h-4 text-gray-500" />
                            <span>{appointment.date}</span>
                          </div>
                          <div className="flex items-center gap-2 text-gray-600">
                            <Clock className="w-4 h-4 text-gray-500" />
                            <span>{appointment.time}</span>
                          </div>
                          <div className="flex items-center gap-2 text-gray-600">
                            <MapPin className="w-4 h-4 text-gray-500" />
                            <span>{appointment.location}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* View Details Button */}
                  <div className="flex justify-end">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-gray-600 hover:text-[#14b8a6] hover:bg-gray-100 transition-all duration-200 rounded-xl px-4 py-2"
                    >
                      View Details
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Empty State (for when no appointments) */}
        {upcomingAppointments.length === 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
            <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Calendar className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No upcoming appointments</h3>
            <p className="text-gray-600 mb-6">Schedule your first appointment to get started</p>
            <Button className="bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium px-6 py-2 rounded-xl">
              Book Appointment
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}