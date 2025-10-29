import { Badge } from "@/components/Badge";
import { Phone, Mail, MapPin, Calendar, Heart, AlertTriangle, Edit2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export default function PatientDashboard() {
  const [patient, setPatient] = useState({
    name: "Ruhan Naik",
    age: 20,
    gender: "Male",
    bloodType: "B+",
    phone: "+91 7738284087",
    email: "ruhannaik@gmail.com",
    address: "B1302 Runwal Elegante, Lokhandwala",
    lastVisit: "March 14th, 2025",
    conditions: ["Hypothyroid", "Type 2 diabetes"],
    allergens: ["Penicillin", "Cashews"],
    emergencyContact: {
      primary: "+91 9876543210",
      relationship: "Mother",
      backup: "+91 9123456789"
    }
  });

  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    phone: "",
    email: "",
    address: "",
    emergencyContact: {
      primary: "",
      relationship: "",
      backup: ""
    }
  });

  const startEditing = () => {
    setEditData({
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      emergencyContact: { ...patient.emergencyContact }
    });
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setEditData({
      phone: "",
      email: "",
      address: "",
      emergencyContact: {
        primary: "",
        relationship: "",
        backup: ""
      }
    });
  };

  const saveChanges = () => {
    setPatient(prev => ({
      ...prev,
      phone: editData.phone,
      email: editData.email,
      address: editData.address,
      emergencyContact: { ...editData.emergencyContact }
    }));
    setIsEditing(false);
    // Here you would typically make an API call to save the changes
    alert("Profile updated successfully!");
  };

  const handleInputChange = (field, value) => {
    setEditData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleEmergencyContactChange = (field, value) => {
    setEditData(prev => ({
      ...prev,
      emergencyContact: {
        ...prev.emergencyContact,
        [field]: value
      }
    }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Patient Header Card */}
        <div className="bg-gradient-to-r from-green-50 to-emerald-100 rounded-2xl shadow-sm border border-green-200 hover:shadow-md transition-all duration-300 overflow-hidden">
          <div className="p-8">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                    {patient.name}
                  </h1>
                  {!isEditing && (
                    <Button
                      onClick={startEditing}
                      variant="outline"
                      className="border-[#14b8a6] text-[#14b8a6] hover:bg-[#14b8a6] hover:text-white transition-all duration-200"
                    >
                      <Edit2 className="w-4 h-4 mr-2" />
                      Edit Profile
                    </Button>
                  )}
                </div>
                
                <p className="text-lg text-gray-700 mb-6">
                  {patient.age} years old · {patient.gender} · Blood type{" "}
                  <span className="font-semibold text-gray-900">{patient.bloodType}</span>
                </p>

                <div className="flex flex-col sm:flex-row gap-6">
                  {/* Phone */}
                  <div className="flex items-center gap-3 text-gray-700 group">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm group-hover:shadow-md transition-all duration-200">
                      <Phone className="w-5 h-5 text-green-600" />
                    </div>
                    {isEditing ? (
                      <input
                        type="tel"
                        value={editData.phone}
                        onChange={(e) => handleInputChange('phone', e.target.value)}
                        className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                        placeholder="Phone number"
                      />
                    ) : (
                      <span className="font-medium">{patient.phone}</span>
                    )}
                  </div>

                  {/* Email */}
                  <div className="flex items-center gap-3 text-gray-700 group">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm group-hover:shadow-md transition-all duration-200">
                      <Mail className="w-5 h-5 text-green-600" />
                    </div>
                    {isEditing ? (
                      <input
                        type="email"
                        value={editData.email}
                        onChange={(e) => handleInputChange('email', e.target.value)}
                        className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                        placeholder="Email address"
                      />
                    ) : (
                      <span className="font-medium">{patient.email}</span>
                    )}
                  </div>

                  {/* Address */}
                  <div className="flex items-center gap-3 text-gray-700 group">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm group-hover:shadow-md transition-all duration-200">
                      <MapPin className="w-5 h-5 text-green-600" />
                    </div>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editData.address}
                        onChange={(e) => handleInputChange('address', e.target.value)}
                        className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent w-64"
                        placeholder="Address"
                      />
                    ) : (
                      <span className="font-medium">{patient.address}</span>
                    )}
                  </div>
                </div>

                {/* Edit Actions */}
                {isEditing && (
                  <div className="flex gap-3 mt-6 pt-6 border-t border-green-200">
                    <Button
                      onClick={saveChanges}
                      className="bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium px-6 py-2 rounded-xl"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      Save Changes
                    </Button>
                    <Button
                      onClick={cancelEditing}
                      variant="outline"
                      className="border-gray-300 text-gray-700 hover:bg-gray-50 px-6 py-2 rounded-xl"
                    >
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                  </div>
                )}
              </div>
              
              {/* Blood Type Badge */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 px-6 py-4 text-center">
                <div className="text-sm text-gray-600 mb-1">Blood Type</div>
                <div className="text-3xl font-bold text-gray-900">{patient.bloodType}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Last Visit Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-300 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Last Visit</h3>
              </div>
              <p className="text-2xl font-bold text-gray-900">{patient.lastVisit}</p>
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-sm text-gray-600">Next appointment scheduled</p>
                <p className="text-lg font-semibold text-blue-600">April 15th, 2025</p>
              </div>
            </div>
          </div>

          {/* Active Conditions Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-300 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
                  <Heart className="w-5 h-5 text-orange-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Active Conditions</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {patient.conditions.map((condition, index) => (
                  <div
                    key={condition}
                    className="relative group"
                  >
                    <div className="bg-orange-100 text-orange-800 px-4 py-2 rounded-xl font-medium text-sm border border-orange-200 group-hover:shadow-md transition-all duration-200">
                      {condition}
                    </div>
                    {index === 0 && (
                      <div className="absolute -top-1 -right-1 w-3 h-3 bg-orange-500 rounded-full animate-pulse"></div>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-sm text-gray-600">2 active conditions</p>
                <p className="text-sm text-orange-600 font-medium">Regular monitoring required</p>
              </div>
            </div>
          </div>

          {/* Known Allergens Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-300 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Known Allergens</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {patient.allergens.map((allergen) => (
                  <div
                    key={allergen}
                    className="bg-red-100 text-red-800 px-4 py-2 rounded-xl font-medium text-sm border border-red-200 hover:shadow-md transition-all duration-200"
                  >
                    {allergen}
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-sm text-gray-600">2 known allergens</p>
                <p className="text-sm text-red-600 font-medium">Critical information</p>
              </div>
            </div>
          </div>
        </div>

        {/* Additional Info Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Emergency Contact */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Emergency Contact</h3>
              {isEditing && (
                <span className="text-sm text-[#14b8a6] font-medium">Editing...</span>
              )}
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Primary Contact</span>
                {isEditing ? (
                  <input
                    type="tel"
                    value={editData.emergencyContact.primary}
                    onChange={(e) => handleEmergencyContactChange('primary', e.target.value)}
                    className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent text-right"
                    placeholder="Primary contact"
                  />
                ) : (
                  <span className="font-medium text-gray-900">{patient.emergencyContact.primary}</span>
                )}
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Relationship</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={editData.emergencyContact.relationship}
                    onChange={(e) => handleEmergencyContactChange('relationship', e.target.value)}
                    className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent text-right"
                    placeholder="Relationship"
                  />
                ) : (
                  <span className="font-medium text-gray-900">{patient.emergencyContact.relationship}</span>
                )}
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-600">Backup Contact</span>
                {isEditing ? (
                  <input
                    type="tel"
                    value={editData.emergencyContact.backup}
                    onChange={(e) => handleEmergencyContactChange('backup', e.target.value)}
                    className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent text-right"
                    placeholder="Backup contact"
                  />
                ) : (
                  <span className="font-medium text-gray-900">{patient.emergencyContact.backup}</span>
                )}
              </div>
            </div>
          </div>

          {/* Medical Summary */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Medical Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Patient Since</span>
                <span className="font-medium text-gray-900">January 2023</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Total Visits</span>
                <span className="font-medium text-gray-900">12 visits</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-600">Last Updated</span>
                <span className="font-medium text-gray-900">March 14, 2025</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}