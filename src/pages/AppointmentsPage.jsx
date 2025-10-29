import { Badge } from "@/components/Badge";
import { Calendar, Clock, MapPin, ChevronRight, User, Stethoscope, X, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export default function AppointmentsPage() {
  const [upcomingAppointments, setUpcomingAppointments] = useState([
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
  ]);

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

  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingStep, setBookingStep] = useState(1);
  const [bookingData, setBookingData] = useState({
    doctor: "",
    date: "",
    time: "",
    reason: "",
    notes: ""
  });
  const [bookingLoading, setBookingLoading] = useState(false);

  // Mock doctors data
  const doctors = [
    { id: 1, name: "Dr. Krish Dhameja", specialization: "General Physician", available: true },
    { id: 2, name: "Dr. Saarthakk Suri", specialization: "Cardiologist", available: true },
    { id: 3, name: "Dr. Luke Dsilva", specialization: "General Physician", available: false },
    { id: 4, name: "Dr. Hriday Doshi", specialization: "Dentist", available: true },
  ];

  const availableTimeSlots = [
    "9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM",
    "2:00 PM", "2:30 PM", "3:00 PM", "3:30 PM", "4:00 PM", "4:30 PM"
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

  const handleBookAppointment = () => {
    setShowBookingModal(true);
    setBookingStep(1);
    setBookingData({
      doctor: "",
      date: "",
      time: "",
      reason: "",
      notes: ""
    });
  };

  const handleBookingSubmit = async () => {
    setBookingLoading(true);

    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Create new appointment (frontend only - will be replaced with real API later)
      const newAppointment = {
        id: upcomingAppointments.length + 1,
        title: bookingData.reason || "Consultation",
        provider: bookingData.doctor,
        date: new Date(bookingData.date).toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        }),
        time: bookingData.time,
        location: "Main Clinic",
        status: "Pending"
      };

      // Add to upcoming appointments
      setUpcomingAppointments(prev => [newAppointment, ...prev]);
      
      // Reset and close modal
      setShowBookingModal(false);
      setBookingStep(1);
      setBookingData({
        doctor: "",
        date: "",
        time: "",
        reason: "",
        notes: ""
      });

      alert("Appointment request sent! The doctor will review your request and confirm via notification.");
      
    } catch (error) {
      alert("Failed to book appointment. Please try again.");
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCancelAppointment = (appointmentId) => {
    if (confirm("Are you sure you want to cancel this appointment?")) {
      setUpcomingAppointments(prev => 
        prev.filter(appt => appt.id !== appointmentId)
      );
      alert("Appointment cancelled successfully.");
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
          <Button 
            onClick={handleBookAppointment}
            className="bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium px-6 py-2 rounded-xl"
          >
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
                      onClick={() => handleCancelAppointment(appointment.id)}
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

        {/* Empty State */}
        {upcomingAppointments.length === 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
            <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Calendar className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No upcoming appointments</h3>
            <p className="text-gray-600 mb-6">Schedule your first appointment to get started</p>
            <Button 
              onClick={handleBookAppointment}
              className="bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium px-6 py-2 rounded-xl"
            >
              Book Appointment
            </Button>
          </div>
        )}

        {/* Booking Modal */}
        {showBookingModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center p-6 border-b border-gray-200">
                <h3 className="text-xl font-semibold text-gray-900">
                  {bookingStep === 1 ? "Select Doctor" : 
                   bookingStep === 2 ? "Choose Date & Time" : 
                   "Appointment Details"}
                </h3>
                <button 
                  onClick={() => setShowBookingModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6">
                {bookingStep === 1 && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                      <Search className="w-5 h-5 text-gray-500" />
                      <input
                        type="text"
                        placeholder="Search doctors..."
                        className="bg-transparent border-0 focus:ring-0 w-full placeholder-gray-500"
                      />
                    </div>
                    
                    <div className="space-y-3 max-h-60 overflow-y-auto">
                      {doctors.map((doctor) => (
                        <button
                          key={doctor.id}
                          onClick={() => {
                            setBookingData(prev => ({ ...prev, doctor: doctor.name }));
                            setBookingStep(2);
                          }}
                          disabled={!doctor.available}
                          className="w-full text-left p-4 border border-gray-200 rounded-xl hover:border-[#14b8a6] hover:bg-blue-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-semibold text-gray-900">{doctor.name}</h4>
                              <p className="text-sm text-gray-600">{doctor.specialization}</p>
                            </div>
                            {doctor.available ? (
                              <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">Available</span>
                            ) : (
                              <span className="bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded-full">Unavailable</span>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {bookingStep === 2 && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Select Date</label>
                      <input
                        type="date"
                        min={new Date().toISOString().split('T')[0]}
                        value={bookingData.date}
                        onChange={(e) => setBookingData(prev => ({ ...prev, date: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Select Time</label>
                      <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                        {availableTimeSlots.map((time) => (
                          <button
                            key={time}
                            onClick={() => setBookingData(prev => ({ ...prev, time }))}
                            className={`p-2 text-sm border rounded-lg transition-all duration-200 ${
                              bookingData.time === time
                                ? 'bg-[#14b8a6] text-white border-[#14b8a6]'
                                : 'border-gray-300 text-gray-700 hover:border-[#14b8a6]'
                            }`}
                          >
                            {time}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-3 pt-4">
                      <Button
                        variant="outline"
                        onClick={() => setBookingStep(1)}
                        className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"
                      >
                        Back
                      </Button>
                      <Button
                        onClick={() => setBookingStep(3)}
                        disabled={!bookingData.date || !bookingData.time}
                        className="flex-1 bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white disabled:opacity-50"
                      >
                        Continue
                      </Button>
                    </div>
                  </div>
                )}

                {bookingStep === 3 && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Reason for Visit</label>
                      <input
                        type="text"
                        value={bookingData.reason}
                        onChange={(e) => setBookingData(prev => ({ ...prev, reason: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                        placeholder="e.g., General Checkup, Follow-up"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Additional Notes (Optional)</label>
                      <textarea
                        value={bookingData.notes}
                        onChange={(e) => setBookingData(prev => ({ ...prev, notes: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                        placeholder="Any specific concerns or symptoms..."
                        rows="3"
                      />
                    </div>

                    {/* Appointment Summary */}
                    <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                      <h4 className="font-semibold text-gray-900">Appointment Summary</h4>
                      <div className="text-sm text-gray-600">
                        <p><strong>Doctor:</strong> {bookingData.doctor}</p>
                        <p><strong>Date:</strong> {new Date(bookingData.date).toLocaleDateString()}</p>
                        <p><strong>Time:</strong> {bookingData.time}</p>
                        <p><strong>Reason:</strong> {bookingData.reason || "Not specified"}</p>
                      </div>
                    </div>

                    <div className="flex gap-3 pt-4">
                      <Button
                        variant="outline"
                        onClick={() => setBookingStep(2)}
                        className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"
                      >
                        Back
                      </Button>
                      <Button
                        onClick={handleBookingSubmit}
                        disabled={bookingLoading}
                        className="flex-1 bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white disabled:opacity-50"
                      >
                        {bookingLoading ? (
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Booking...
                          </div>
                        ) : (
                          'Confirm Booking'
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}