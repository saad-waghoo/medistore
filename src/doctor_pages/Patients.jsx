import { useState, useEffect } from "react";
import { Search, Filter, Users, Plus, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/doctor_components/ui/input";
import { PatientCard } from "@/doctor_components/PatientCard";
import { Button } from "@/doctor_components/ui/button";
import { Badge } from "@/doctor_components/ui/badge";
import { getDoctorPatients } from "@/lib/api";
import { config } from "@/config";

const Patients = () => {
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPatientEmail, setNewPatientEmail] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [foundPatient, setFoundPatient] = useState(null);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      setLoading(true);
      const response = await getDoctorPatients();
      setPatients(response.data || []);
      setError(null);
    } catch (err) {
      console.error('Error fetching patients:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchPatient = async (e) => {
    e.preventDefault();
    if (!newPatientEmail.trim()) {
      setSearchError('Please enter a patient email');
      return;
    }

    try {
      setSearchLoading(true);
      setSearchError(null);
      
      const response = await fetch(`${config.API_URL}/doctor/patients/search?email=${encodeURIComponent(newPatientEmail)}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Patient not found');
      }

      setFoundPatient(data.data);
      setSearchError(null);
    } catch (err) {
      console.error('Error searching patient:', err);
      setSearchError(err.message);
      setFoundPatient(null);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleAddPatient = () => {
    if (foundPatient) {
      // Patient found, add to list if not already there
      const exists = patients.some(p => p._id === foundPatient._id);
      if (!exists) {
        setPatients(prev => [foundPatient, ...prev]);
      }
      // Reset modal
      setShowAddModal(false);
      setNewPatientEmail("");
      setFoundPatient(null);
      setSearchError(null);
    }
  };

  const filteredPatients = patients.filter(patient =>
    patient.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.bloodType?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto" />
          <p className="mt-4 text-gray-600">Loading patients...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30 p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8">
          <div className="flex items-center gap-4 mb-4 lg:mb-0">
            <div className="p-3 bg-gradient-to-br from-primary to-blue-600 rounded-2xl shadow-lg">
              <Users className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold text-foreground">
                My Patients
              </h1>
              <p className="text-muted-foreground mt-1">
                Manage and track your patient records
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge
              variant="secondary"
              className="px-3 py-1.5 text-sm bg-white/80 backdrop-blur-sm"
            >
              {patients.length} Patients
            </Badge>
            <Button
              onClick={() => setShowAddModal(true)}
              className="bg-primary hover:bg-primary/90"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Patient
            </Button>
          </div>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
            <p className="font-medium">Error loading patients</p>
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Search */}
        <div className="mb-8">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search patients by name, email, or blood type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 h-12 text-lg border-border/50 bg-white/80 backdrop-blur-sm shadow-sm rounded-xl"
            />
          </div>
        </div>

        {/* Patients Grid */}
        {filteredPatients.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Patients Found</h3>
            <p className="text-gray-600 mb-6">
              {searchTerm ? 'No patients match your search.' : 'Start by adding patients using their email address.'}
            </p>
            <Button
              onClick={() => setShowAddModal(true)}
              className="bg-primary hover:bg-primary/90"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Patient
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredPatients.map((patient) => (
              <div
                key={patient._id}
                onClick={() => navigate(`/doctor/patients/${patient._id}`)}
                className="group cursor-pointer transform hover:scale-[1.02] transition-all duration-200"
              >
                <PatientCard
                  name={patient.name}
                  age={patient.age}
                  gender={patient.gender}
                  bloodType={patient.bloodType}
                  lastVisit={patient.lastVisit || 'No visits yet'}
                  status="active"
                  className="group-hover:shadow-xl group-hover:border-primary/20 transition-all duration-200"
                />
              </div>
            ))}
          </div>
        )}

        {/* Add Patient Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Add Patient</h2>
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    setNewPatientEmail("");
                    setFoundPatient(null);
                    setSearchError(null);
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleSearchPatient} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Patient's Email Address
                  </label>
                  <Input
                    type="email"
                    required
                    value={newPatientEmail}
                    onChange={(e) => setNewPatientEmail(e.target.value)}
                    placeholder="patient@example.com"
                    className="w-full"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Enter the email address of a registered patient
                  </p>
                </div>

                {searchError && (
                  <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
                    {searchError}
                  </div>
                )}

                {foundPatient && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <p className="font-medium text-green-900">Patient Found!</p>
                    <p className="text-sm text-green-800 mt-1">
                      <strong>Name:</strong> {foundPatient.name}
                    </p>
                    <p className="text-sm text-green-800">
                      <strong>Email:</strong> {foundPatient.email}
                    </p>
                    {foundPatient.bloodType && (
                      <p className="text-sm text-green-800">
                        <strong>Blood Type:</strong> {foundPatient.bloodType}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex gap-3 mt-6">
                  {!foundPatient ? (
                    <Button
                      type="submit"
                      disabled={searchLoading}
                      className="flex-1 bg-primary hover:bg-primary/90"
                    >
                      {searchLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Searching...
                        </>
                      ) : (
                        <>
                          <Search className="w-4 h-4 mr-2" />
                          Search Patient
                        </>
                      )}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={handleAddPatient}
                      className="flex-1 bg-green-600 hover:bg-green-700"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add to My Patients
                    </Button>
                  )}
                  <Button
                    type="button"
                    onClick={() => {
                      setShowAddModal(false);
                      setNewPatientEmail("");
                      setFoundPatient(null);
                      setSearchError(null);
                    }}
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
};

export default Patients;
