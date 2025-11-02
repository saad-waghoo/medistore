import { Badge } from "@/components/Badge";
import { Calendar, Clock, MapPin, X, Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { getPatientAppointments, bookAppointment, cancelAppointment } from "@/lib/api";
import { config } from "@/config";

export default function AppointmentsPage() {
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [pastAppointments, setPastAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingData, setBookingData] = useState({
    doctorEmail: "",
    date: "",
    time: "",
  });
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState(null);

  useEffect(() => {
    fetchAppointments();
  }, []);

  async function fetchAppointments() {
    try {
      setLoading(true);
      const response = await getPatientAppointments();
      const allAppointments = response.data || [];
      
      const now = new Date();
      
      // Separate upcoming and past appointments
      const upcoming = allAppointments.filter(appt => {
        const apptDate = new Date(appt.date);
        return apptDate >= now || appt.status === 'pending';
      });
      
      const past = allAppointments.filter(appt => {
        const apptDate = new Date(appt.date);
        return apptDate < now && appt.status !== 'pending';
      });
      
      setUpcomingAppointments(upcoming);
      setPastAppointments(past);
      setError(null);
    } catch (err) {
      console.error('Error fetching appointments:', err);
      setError(err.message);
      setUpcomingAppointments([]);
      setPastAppointments([]);
    } finally {
      setLoading(false);
    }
  }

  const availableTimeSlots = [
    "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
    "14:00", "14:30", "15:00", "15:30", "16:00", "16:30"
  ];

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "scheduled":
        return "bg-green-100 text-green-800 border-green-200";
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "completed":
        return "bg-gray-100 text-gray-800 border-gray-200";
      case "cancelled":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case "scheduled":
        return "✅";
      case "pending":
        return "⏳";
      case "completed":
        return "✅";
      case "cancelled":
        return "❌";
      default:
        return "📅";
    }
  };

  const handleBookAppointment = () => {
    setShowBookingModal(true);
    setBookingData({
      doctorEmail: "",
      date: "",
      time: "",
    });
    setBookingError(null);
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setBookingLoading(true);
    setBookingError(null);

    try {
      // Call the API to book appointment
      const response = await fetch(`${config.API_URL}/appointments/request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          doctorEmail: bookingData.doctorEmail,
          date: bookingData.date,
          time: bookingData.time
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to book appointment');
      }

      // Refresh appointments list
      await fetchAppointments();
      
      // Reset and close modal
      setShowBookingModal(false);
      alert("Appointment request sent! The doctor will review your request.");
      
    } catch (err) {
      console.error('Error booking appointment:', err);
      setBookingError(err.message);
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    if (!confirm("Are you sure you want to cancel this appointment?")) {
      return;
    }

    try {
      await cancelAppointment(appointmentId);
      await fetchAppointments(); // Refresh the list
      alert("Appointment cancelled successfully.");
    } catch (err) {
      console.error('Error cancelling appointment:', err);
      alert("Failed to cancel appointment. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto" />
          <p className="mt-4 text-gray-600">Loading appointments...</p>
        </div>
      </div>
    );
  }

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

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
            <p className="font-medium">Error loading appointments</p>
            <p className="text-sm">{error}</p>
          </div>
        )}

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
            {upcomingAppointments.length > 0 ? (
              upcomingAppointments.map((appointment) => (
                <div key={appointment._id} className="p-6 hover:bg-gray-50 transition-all duration-200 group">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="text-xl font-semibold text-gray-900">
                            {appointment.doctor?.name ? `Dr. ${appointment.doctor.name}` : 'Doctor TBD'}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(appointment.status)}`}>
                              {getStatusIcon(appointment.status)} {appointment.status?.toUpperCase()}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 text-gray-600">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-gray-500" />
                          <span className="text-sm font-medium">
                            {new Date(appointment.date).toLocaleDateString('en-US', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-gray-500" />
                          <span className="text-sm font-medium">{appointment.time}</span>
                        </div>
                      </div>
                    </div>

                    {appointment.status === 'pending' && (
                      <Button
                        onClick={() => handleCancelAppointment(appointment._id)}
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        Cancel Request
                      </Button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="p-12 text-center">
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600">No upcoming appointments</p>
                <Button
                  onClick={handleBookAppointment}
                  className="mt-4 bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white"
                >
                  Book Your First Appointment
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Past Appointments Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-3 h-8 bg-gray-400 rounded-full"></div>
              <h2 className="text-2xl font-semibold text-gray-900">Past Appointments</h2>
              <span className="bg-gray-100 text-gray-800 text-sm font-medium px-3 py-1 rounded-full">
                {pastAppointments.length}
              </span>
            </div>
          </div>

          <div className="divide-y divide-gray-100">
            {pastAppointments.length > 0 ? (
              pastAppointments.map((appointment) => (
                <div key={appointment._id} className="p-6 hover:bg-gray-50 transition-all duration-200">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-900 mb-3">
                        {appointment.doctor?.name ? `Dr. ${appointment.doctor.name}` : 'Doctor TBD'}
                      </h3>

                      <div className="space-y-2 text-gray-600">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-gray-500" />
                          <span className="text-sm font-medium">
                            {new Date(appointment.date).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-gray-500" />
                          <span className="text-sm font-medium">{appointment.time}</span>
                        </div>
                      </div>
                    </div>

                    <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(appointment.status)}`}>
                      {getStatusIcon(appointment.status)} {appointment.status?.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-12 text-center">
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600">No past appointments</p>
              </div>
            )}
          </div>
        </div>

        {/* Booking Modal */}
        {showBookingModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Book Appointment</h2>
                <button
                  onClick={() => setShowBookingModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleBookingSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Doctor's Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={bookingData.doctorEmail}
                    onChange={(e) => setBookingData({ ...bookingData, doctorEmail: e.target.value })}
                    placeholder="doctor@example.com"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">Enter the email address of your doctor</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Appointment Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={bookingData.date}
                    onChange={(e) => setBookingData({ ...bookingData, date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Appointment Time <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={bookingData.time}
                    onChange={(e) => setBookingData({ ...bookingData, time: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                  >
                    <option value="">Select a time</option>
                    {availableTimeSlots.map(time => (
                      <option key={time} value={time}>{time}</option>
                    ))}
                  </select>
                </div>

                {bookingError && (
                  <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
                    {bookingError}
                  </div>
                )}

                <div className="flex gap-3 mt-6">
                  <Button
                    type="submit"
                    disabled={bookingLoading}
                    className="flex-1 bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium py-2 rounded-xl disabled:opacity-50"
                  >
                    {bookingLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Requesting...
                      </>
                    ) : (
                      'Request Appointment'
                    )}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setShowBookingModal(false)}
                    variant="outline"
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
