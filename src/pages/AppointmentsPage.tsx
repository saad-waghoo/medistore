import { Badge } from "@/components/Badge";
import { Calendar, Clock, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppointmentsPage() {
  const upcomingAppointments = [
    {
      id: 1,
      title: "General Checkup",
      provider: "Dr. Sarah Johnson",
      date: "October 15, 2025",
      time: "10:00 AM",
      location: "Main Clinic, Room 201",
      status: "Confirmed",
    },
    {
      id: 2,
      title: "Follow-up Visit",
      provider: "Dr. Michael Chen",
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
      provider: "Dr. Emily Rodriguez",
      date: "March 14, 2025",
      time: "11:00 AM",
      location: "Main Clinic, Room 105",
      status: "Completed",
    },
    {
      id: 2,
      title: "Dental Checkup",
      provider: "Dr. James Wilson",
      date: "January 20, 2025",
      time: "3:00 PM",
      location: "Dental Wing",
      status: "Completed",
    },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-foreground">Appointments</h1>

      <div>
        <h2 className="text-xl font-semibold text-foreground mb-6">Upcoming Appointments</h2>
        <div className="space-y-4">
          {upcomingAppointments.map((appointment) => (
            <div key={appointment.id} className="bg-card border border-border rounded-lg p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-1">
                    {appointment.title}
                  </h3>
                  <p className="text-sm text-primary">{appointment.provider}</p>
                </div>
                <Badge variant={appointment.status === "Confirmed" ? "confirmed" : "scheduled"}>
                  {appointment.status}
                </Badge>
              </div>

              <div className="space-y-2 text-sm text-muted-foreground mb-4">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  {appointment.date}
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  {appointment.time}
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  {appointment.location}
                </div>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" size="sm" className="text-primary border-primary">
                  Reschedule
                </Button>
                <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                  Cancel
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold text-foreground mb-6">Past Appointments</h2>
        <div className="space-y-4">
          {pastAppointments.map((appointment) => (
            <div key={appointment.id} className="bg-card border border-border rounded-lg p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-1">
                    {appointment.title}
                  </h3>
                  <p className="text-sm text-primary">{appointment.provider}</p>
                </div>
                <Badge variant="completed">{appointment.status}</Badge>
              </div>

              <div className="space-y-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  {appointment.date}
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  {appointment.time}
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  {appointment.location}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
