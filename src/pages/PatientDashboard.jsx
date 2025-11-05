import { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { usePatientData } from '@/hooks/use-patient-data';
import { useAuth } from '@/context/AuthContext';
import { updatePatientProfile } from '@/lib/api';
import { 
  LayoutDashboard, 
  FileText, 
  Pill, 
  Calendar, 
  BarChart3,
  LogOut,
  Menu,
  X,
  User,
  Clock,
  ArrowUpRight,
  Edit,
  Phone,
  MapPin,
  Droplets,
  Shield
} from 'lucide-react';

export default function PatientDashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const { user, profile, loading, error, appointments: fetchedAppointments, medications: fetchedMedications } = usePatientData();
  
  // Use profile data from backend (which has the most up-to-date info)
  const patientData = profile || user;
  
  const [patientInfo, setPatientInfo] = useState({
    phone: patientData?.phone || "",
    address: patientData?.address || "",
    age: patientData?.age || "",
    gender: patientData?.gender || "",
    bloodType: patientData?.bloodType || "",
    conditions: patientData?.conditions || [],
    allergens: patientData?.allergens || [],
    emergencyContact: patientData?.emergencyContact || {
      name: "",
      relationship: "",
      phone: ""
    }
  });

  // Update patientInfo when profile data loads
  useEffect(() => {
    if (patientData) {
      setPatientInfo({
        phone: patientData.phone || "",
        address: patientData.address || "",
        age: patientData.age || "",
        gender: patientData.gender || "",
        bloodType: patientData.bloodType || "",
        conditions: patientData.conditions || [],
        allergens: patientData.allergens || [],
        emergencyContact: patientData.emergencyContact || {
          name: "",
          relationship: "",
          phone: ""
        }
      });
    }
  }, [patientData]);

  const menuItems = [
    { path: '/patient/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/patient/records', icon: FileText, label: 'Medical Records' },
    { path: '/patient/medications', icon: Pill, label: 'Medications' },
    { path: '/patient/appointments', icon: Calendar, label: 'Appointments' },
    { path: '/patient/analytics', icon: BarChart3, label: 'Health Analytics' },
  ];

  // Use real data from backend
  const upcomingAppointments = fetchedAppointments || [];
  const currentMedications = fetchedMedications || [];

  const isActivePath = (path) => {
    return location.pathname === path;
  };

  const { logout } = useAuth();
  
  const handleLogout = () => {
    logout();
  };

  const handleEditToggle = () => {
    setIsEditing(!isEditing);
  };

  const handleSave = async () => {
    try {
      await updatePatientProfile(patientInfo);
      setIsEditing(false);
      // Optionally show a success message
      alert('Profile updated successfully!');
    } catch (err) {
      console.error('Error updating profile:', err);
      alert('Failed to update profile. Please try again.');
    }
  };

  const handleInputChange = (field, value) => {
    setPatientInfo(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleEmergencyContactChange = (field, value) => {
    setPatientInfo(prev => ({
      ...prev,
      emergencyContact: {
        ...prev.emergencyContact,
        [field]: value
      }
    }));
  };

  const shouldRenderDashboard = location.pathname === '/patient/dashboard' || location.pathname === '/patient';

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-white shadow-lg transition-all duration-300 flex flex-col z-10`}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          {sidebarOpen && (
            <h1 className="text-xl font-bold text-gray-800">Patient Portal</h1>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* User Profile */}
        <div className="p-4 border-b">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-sm">
              <User className="w-6 h-6 text-white" />
            </div>
            {sidebarOpen && (
              <div>
                <p className="font-semibold text-gray-800">{user?.name || 'Loading...'}</p>
                <p className="text-sm text-gray-600">{user?.email}</p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = isActivePath(item.path);
              
              return (
                <li key={item.path}>
                  <button
                    onClick={() => navigate(item.path)}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg transition-all duration-200 ${
                      isActive 
                        ? 'bg-blue-50 text-blue-600 border-r-2 border-blue-600 shadow-sm' 
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 hover:shadow-sm'
                    }`}
                  >
                    <Icon size={20} />
                    {sidebarOpen && <span className="font-medium">{item.label}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Logout Button */}
        <div className="p-4 border-t">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 p-3 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition-all duration-200 group"
          >
            <LogOut size={20} />
            {sidebarOpen && <span className="font-medium">Logout</span>}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <div className="p-6">
          {shouldRenderDashboard ? (
            // Dashboard Content
            <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
              <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                      {user?.name || 'Patient'}'s Dashboard
                    </h1>
                    <p className="text-gray-600 mt-2">Welcome back! Here's your health overview and quick access.</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="w-5 h-5 text-gray-500" />
                    <span className="text-gray-700 font-medium">
                      {new Date().toLocaleDateString('en-US', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </span>
                  </div>
                </div>

                {/* Patient Information Section */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="p-6 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-8 bg-blue-500 rounded-full"></div>
                        <h2 className="text-2xl font-semibold text-gray-900">Personal Information</h2>
                      </div>
                      <button 
                        onClick={isEditing ? handleSave : handleEditToggle}
                        className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium transition-colors"
                      >
                        {isEditing ? (
                          <>
                            <Shield className="w-4 h-4" />
                            Save Changes
                          </>
                        ) : (
                          <>
                            <Edit className="w-4 h-4" />
                            Edit Information
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      {/* Personal Details */}
                      <div className="space-y-6">
                        <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Personal Details</h3>
                        
                        <div className="space-y-4">
                          <div className="flex items-center gap-3">
                            <User className="w-5 h-5 text-gray-500" />
                            <div>
                              <p className="text-sm text-gray-600">Full Name</p>
                              <p className="font-semibold text-gray-900">{patientData?.name || 'N/A'}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <User className="w-5 h-5 text-gray-500" />
                            <div>
                              <p className="text-sm text-gray-600">Email</p>
                              <p className="font-semibold text-gray-900">{patientData?.email || 'N/A'}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <User className="w-5 h-5 text-gray-500" />
                            <div>
                              <p className="text-sm text-gray-600">Age</p>
                              <p className="font-semibold text-gray-900">{patientData?.age || 'Not provided'}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <User className="w-5 h-5 text-gray-500" />
                            <div>
                              <p className="text-sm text-gray-600">Gender</p>
                              <p className="font-semibold text-gray-900">{patientData?.gender || 'Not provided'}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <Phone className="w-5 h-5 text-gray-500" />
                            <div className="flex-1">
                              <p className="text-sm text-gray-600">Phone Number</p>
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={patientInfo.phone}
                                  onChange={(e) => handleInputChange('phone', e.target.value)}
                                  className="w-full px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                              ) : (
                                <p className="font-semibold text-gray-900">{patientInfo.phone || 'Not provided'}</p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <MapPin className="w-5 h-5 text-gray-500" />
                            <div className="flex-1">
                              <p className="text-sm text-gray-600">Address</p>
                              {isEditing ? (
                                <textarea
                                  value={patientInfo.address}
                                  onChange={(e) => handleInputChange('address', e.target.value)}
                                  className="w-full px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                                  rows="2"
                                />
                              ) : (
                                <p className="font-semibold text-gray-900">{patientInfo.address || 'Not provided'}</p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <Droplets className="w-5 h-5 text-gray-500" />
                            <div>
                              <p className="text-sm text-gray-600">Blood Type</p>
                              <p className="font-semibold text-gray-900">{patientInfo.bloodType || 'Not provided'}</p>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <p className="text-sm text-gray-600">Medical Conditions</p>
                            {patientInfo.conditions && patientInfo.conditions.length > 0 ? (
                              <div className="flex flex-wrap gap-2">
                                {patientInfo.conditions.map((condition, idx) => (
                                  <span key={idx} className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">
                                    {condition}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <p className="font-semibold text-gray-900">None reported</p>
                            )}
                          </div>

                          <div className="space-y-2">
                            <p className="text-sm text-gray-600">Allergies</p>
                            {patientInfo.allergens && patientInfo.allergens.length > 0 ? (
                              <div className="flex flex-wrap gap-2">
                                {patientInfo.allergens.map((allergen, idx) => (
                                  <span key={idx} className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                                    {allergen}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <p className="font-semibold text-gray-900">None reported</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Emergency Contact */}
                      <div className="space-y-6">
                        <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Emergency Contact</h3>
                        
                        <div className="space-y-4">
                          <div>
                            <p className="text-sm text-gray-600">Contact Name</p>
                            {isEditing ? (
                              <input
                                type="text"
                                value={patientInfo.emergencyContact.name}
                                onChange={(e) => handleEmergencyContactChange('name', e.target.value)}
                                className="w-full px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              />
                            ) : (
                              <p className="font-semibold text-gray-900">{patientInfo.emergencyContact.name || 'Not provided'}</p>
                            )}
                          </div>

                          <div>
                            <p className="text-sm text-gray-600">Relationship</p>
                            {isEditing ? (
                              <input
                                type="text"
                                value={patientInfo.emergencyContact.relationship}
                                onChange={(e) => handleEmergencyContactChange('relationship', e.target.value)}
                                className="w-full px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              />
                            ) : (
                              <p className="font-semibold text-gray-900">{patientInfo.emergencyContact.relationship || 'Not provided'}</p>
                            )}
                          </div>

                          <div>
                            <p className="text-sm text-gray-600">Emergency Phone</p>
                            {isEditing ? (
                              <input
                                type="text"
                                value={patientInfo.emergencyContact.phone}
                                onChange={(e) => handleEmergencyContactChange('phone', e.target.value)}
                                className="w-full px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              />
                            ) : (
                              <p className="font-semibold text-gray-900">{patientInfo.emergencyContact.phone || 'Not provided'}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {isEditing && (
                      <div className="flex gap-3 mt-6 pt-6 border-t border-gray-200">
                        <button
                          onClick={handleSave}
                          className="bg-blue-500 hover:bg-blue-600 text-white font-medium px-6 py-2 rounded-xl transition-colors"
                        >
                          Save Changes
                        </button>
                        <button
                          onClick={() => {
                            setIsEditing(false);
                            // Reset form data if needed
                          }}
                          className="bg-gray-500 hover:bg-gray-600 text-white font-medium px-6 py-2 rounded-xl transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Upcoming Appointments */}
                  <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-6 border-b border-gray-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-8 bg-teal-500 rounded-full"></div>
                          <h2 className="text-2xl font-semibold text-gray-900">Upcoming Appointments</h2>
                        </div>
                        <button 
                          onClick={() => navigate('/patient/appointments')}
                          className="flex items-center gap-2 text-teal-600 hover:text-teal-700 font-medium transition-colors"
                        >
                          View All
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-gray-100">
                      {upcomingAppointments && upcomingAppointments.length > 0 ? (
                        upcomingAppointments.slice(0, 3).map((appointment) => (
                        <div key={appointment._id} className="p-6 hover:bg-gray-50 transition-all duration-200 group">
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-sm">
                              <Calendar className="w-6 h-6 text-white" />
                            </div>
                            <div className="flex-1">
                              <h3 className="text-lg font-semibold text-gray-900 group-hover:text-teal-600 transition-colors">
                                {appointment.reason || 'General Consultation'}
                              </h3>
                              <p className="text-gray-600 mb-2">
                                {appointment.doctor ? `Dr. ${appointment.doctor.name}` : 'Doctor TBA'}
                              </p>
                              <div className="flex items-center gap-4 text-sm text-gray-600">
                                <span>{new Date(appointment.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                                <span>•</span>
                                <span>{appointment.time}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                      ) : null}
                    </div>

                    {(!upcomingAppointments || upcomingAppointments.length === 0) && (
                      <div className="p-8 text-center">
                        <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">No upcoming appointments</h3>
                        <p className="text-gray-600 mb-4">Schedule your first appointment to get started</p>
                        <button 
                          onClick={() => navigate('/patient/appointments')}
                          className="bg-teal-500 hover:bg-teal-600 text-white font-medium px-6 py-2 rounded-xl transition-colors"
                        >
                          Book Appointment
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Current Medications */}
                  <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-6 border-b border-gray-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-8 bg-green-500 rounded-full"></div>
                          <h2 className="text-2xl font-semibold text-gray-900">Current Medications</h2>
                        </div>
                        <button 
                          onClick={() => navigate('/patient/medications')}
                          className="flex items-center gap-2 text-green-600 hover:text-green-700 font-medium transition-colors"
                        >
                          View All
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-gray-100">
                      {currentMedications && currentMedications.length > 0 ? (
                        currentMedications.slice(0, 4).map((medication) => (
                        <div key={medication._id} className="p-6 hover:bg-gray-50 transition-all duration-200 group">
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-sm">
                              <Pill className="w-6 h-6 text-white" />
                            </div>
                            <div className="flex-1">
                              <h3 className="text-lg font-semibold text-gray-900 group-hover:text-green-600 transition-colors">
                                {medication.medicationName || 'Unnamed Medication'}
                              </h3>
                              <div className="flex items-center gap-4 text-sm text-gray-600">
                                <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full font-medium">
                                  {medication.dosage}
                                </span>
                                {medication.duration && <span>{medication.duration}</span>}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                      ) : null}
                    </div>

                    {(!currentMedications || currentMedications.length === 0) && (
                      <div className="p-8 text-center">
                        <Pill className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">No current medications</h3>
                        <p className="text-gray-600">Your prescribed medications will appear here</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                  <h2 className="text-2xl font-semibold text-gray-900 mb-6">Quick Actions</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <button 
                      onClick={() => navigate('/patient/appointments')}
                      className="p-4 border border-gray-200 rounded-xl hover:border-teal-500 hover:bg-teal-50 transition-all duration-200 text-left group"
                    >
                      <div className="w-12 h-12 bg-teal-100 rounded-2xl flex items-center justify-center mb-3 group-hover:bg-teal-200 transition-colors">
                        <Calendar className="w-6 h-6 text-teal-600" />
                      </div>
                      <h3 className="font-semibold text-gray-900 group-hover:text-teal-700">Book Appointment</h3>
                      <p className="text-sm text-gray-600 mt-1">Schedule a new visit</p>
                    </button>

                    <button 
                      onClick={() => navigate('/patient/medications')}
                      className="p-4 border border-gray-200 rounded-xl hover:border-green-500 hover:bg-green-50 transition-all duration-200 text-left group"
                    >
                      <div className="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center mb-3 group-hover:bg-green-200 transition-colors">
                        <Pill className="w-6 h-6 text-green-600" />
                      </div>
                      <h3 className="font-semibold text-gray-900 group-hover:text-green-700">View Medications</h3>
                      <p className="text-sm text-gray-600 mt-1">Check your prescriptions</p>
                    </button>

                    <button 
                      onClick={() => navigate('/patient/records')}
                      className="p-4 border border-gray-200 rounded-xl hover:border-purple-500 hover:bg-purple-50 transition-all duration-200 text-left group"
                    >
                      <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center mb-3 group-hover:bg-purple-200 transition-colors">
                        <FileText className="w-6 h-6 text-purple-600" />
                      </div>
                      <h3 className="font-semibold text-gray-900 group-hover:text-purple-700">Medical Records</h3>
                      <p className="text-sm text-gray-600 mt-1">Access your health history</p>
                    </button>

                    <button 
                      onClick={() => navigate('/patient/analytics')}
                      className="p-4 border border-gray-200 rounded-xl hover:border-orange-500 hover:bg-orange-50 transition-all duration-200 text-left group"
                    >
                      <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center mb-3 group-hover:bg-orange-200 transition-colors">
                        <BarChart3 className="w-6 h-6 text-orange-600" />
                      </div>
                      <h3 className="font-semibold text-gray-900 group-hover:text-orange-700">Health Analytics</h3>
                      <p className="text-sm text-gray-600 mt-1">View your health trends</p>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <Outlet />
          )}
        </div>
      </div>
    </div>
  );
}