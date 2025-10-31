import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Phone, Mail, MapPin, Calendar, Heart, AlertTriangle, User, Droplets, Calendar as CalendarIcon } from "lucide-react";
import { register } from "@/lib/api";

export default function RegisterPatient() {
  const [formData, setFormData] = useState({
    // Basic Info
    name: "",
    email: "",
    password: "",
    phone: "",
    address: "",
    
    // Medical Info
    age: "",
    gender: "",
    bloodType: "",
    
    // Medical History
    conditions: [""],
    allergens: [""],
    
    // Emergency Contact
    emergencyContact: "",
    emergencyRelationship: "",
    emergencyPhone: ""
  });

  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleArrayFieldChange = (field, index, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].map((item, i) => i === index ? value : item)
    }));
  };

  const addArrayField = (field) => {
    setFormData(prev => ({
      ...prev,
      [field]: [...prev[field], ""]
    }));
  };

  const removeArrayField = (field, index) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }));
  };

  const nextStep = () => {
    setCurrentStep(prev => prev + 1);
  };

  const prevStep = () => {
    setCurrentStep(prev => prev - 1);
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    
    try {
      // Filter out empty conditions and allergens
      const submitData = {
        ...formData,
        conditions: formData.conditions.filter(condition => condition.trim() !== ""),
        allergens: formData.allergens.filter(allergen => allergen.trim() !== "")
      };

      // Try remote registration first
      let user = null;
      try {
        user = await register({ role: "patient", ...submitData });
      } catch (apiErr) {
        console.warn("Remote register failed — falling back to local user:", apiErr);
      }

      // Fallback to local user creation
      if (!user) {
        user = {
          id: Date.now(),
          name: submitData.name,
          email: submitData.email,
          role: "patient",
          ...submitData,
        };
      }

      // Store patient session (consistent with your login page)
      localStorage.setItem("medistore:user", JSON.stringify(user));

      // Also add to global users list for admin management
      try {
        const saved = JSON.parse(localStorage.getItem("users")) || [];
        const exists = saved.some((u) => u.email?.toLowerCase() === user.email?.toLowerCase());
        if (!exists) {
          const newEntry = {
            id: user.id || Date.now(),
            name: user.name,
            email: user.email,
            role: "Patient",
            status: "Active",
          };
          saved.push(newEntry);
          saved.sort((a, b) => a.name.localeCompare(b.name));
          localStorage.setItem("users", JSON.stringify(saved));
        }
      } catch (err) {
        console.warn("Could not persist users list locally:", err);
      }

      // Navigate directly to patient dashboard
      navigate("/patient"); 
    } catch (err) {
      setError(err.message || "Sign up failed");
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { number: 1, title: "Basic Info", icon: User },
    { number: 2, title: "Medical Info", icon: Heart },
    { number: 3, title: "Medical History", icon: AlertTriangle },
    { number: 4, title: "Emergency Contact", icon: Phone }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2">
            <span className="bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">Medi</span>
            <span className="text-[#14b8a6]">Store</span>
          </h1>
          <p className="text-lg text-gray-600">
            Your secure digital health record buddy
          </p>
        </div>

        {/* Progress Steps */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-8">
          <div className="flex justify-between items-center">
            {steps.map((step, index) => {
              const StepIcon = step.icon;
              const isCompleted = currentStep > step.number;
              const isCurrent = currentStep === step.number;
              
              return (
                <div key={step.number} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div className={`
                      w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300
                      ${isCompleted ? 'bg-green-500 text-white' : 
                        isCurrent ? 'bg-[#14b8a6] text-white shadow-md' : 
                        'bg-gray-200 text-gray-500'}
                    `}>
                      {isCompleted ? (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <StepIcon className="w-6 h-6" />
                      )}
                    </div>
                    <span className={`
                      text-sm font-medium mt-2
                      ${isCurrent ? 'text-[#14b8a6]' : 
                        isCompleted ? 'text-green-600' : 'text-gray-500'}
                    `}>
                      {step.title}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`
                      flex-1 h-1 mx-4 transition-all duration-300
                      ${isCompleted ? 'bg-green-500' : 'bg-gray-200'}
                    `} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Container */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <form onSubmit={handleSignUp}>
            {/* Step 1: Basic Information */}
            {currentStep === 1 && (
              <div className="p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Basic Information</h2>
                <p className="text-gray-600 mb-8">Tell us about yourself</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-3">Full Name</label>
                    <Input
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      className="bg-gray-50 border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                      placeholder="John Doe"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-3">Email Address</label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      className="bg-gray-50 border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                      placeholder="patient@medistore.com"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-3">Password</label>
                    <Input
                      type="password"
                      value={formData.password}
                      onChange={(e) => handleInputChange('password', e.target.value)}
                      className="bg-gray-50 border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                      placeholder="Create a secure password"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-3">Phone Number</label>
                    <Input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      className="bg-gray-50 border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                      placeholder="+91 7738284087"
                      required
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-900 mb-3">Address</label>
                    <Input
                      type="text"
                      value={formData.address}
                      onChange={(e) => handleInputChange('address', e.target.value)}
                      className="bg-gray-50 border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                      placeholder="B1302 Runwal Elegante, Lokhandwala"
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Medical Information */}
            {currentStep === 2 && (
              <div className="p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Medical Information</h2>
                <p className="text-gray-600 mb-8">Basic health details</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-3">Age</label>
                    <Input
                      type="number"
                      value={formData.age}
                      onChange={(e) => handleInputChange('age', e.target.value)}
                      className="bg-gray-50 border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                      placeholder="20"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-3">Gender</label>
                    <select
                      value={formData.gender}
                      onChange={(e) => handleInputChange('gender', e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                      required
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-3">Blood Type</label>
                    <select
                      value={formData.bloodType}
                      onChange={(e) => handleInputChange('bloodType', e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                      required
                    >
                      <option value="">Select Blood Type</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Medical History */}
            {currentStep === 3 && (
              <div className="p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Medical History</h2>
                <p className="text-gray-600 mb-8">Current conditions and allergies</p>

                <div className="space-y-8">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <label className="block text-sm font-semibold text-gray-900">Medical Conditions</label>
                      <Button
                        type="button"
                        onClick={() => addArrayField('conditions')}
                        className="bg-green-100 text-green-700 hover:bg-green-200 border-0"
                      >
                        + Add Condition
                      </Button>
                    </div>
                    <div className="space-y-3">
                      {formData.conditions.map((condition, index) => (
                        <div key={index} className="flex gap-3">
                          <Input
                            type="text"
                            value={condition}
                            onChange={(e) => handleArrayFieldChange('conditions', index, e.target.value)}
                            className="bg-gray-50 border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                            placeholder="e.g., Hypothyroid, Type 2 diabetes"
                          />
                          {formData.conditions.length > 1 && (
                            <Button
                              type="button"
                              onClick={() => removeArrayField('conditions', index)}
                              className="bg-red-100 text-red-700 hover:bg-red-200 border-0"
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <label className="block text-sm font-semibold text-gray-900">Known Allergens</label>
                      <Button
                        type="button"
                        onClick={() => addArrayField('allergens')}
                        className="bg-orange-100 text-orange-700 hover:bg-orange-200 border-0"
                      >
                        + Add Allergen
                      </Button>
                    </div>
                    <div className="space-y-3">
                      {formData.allergens.map((allergen, index) => (
                        <div key={index} className="flex gap-3">
                          <Input
                            type="text"
                            value={allergen}
                            onChange={(e) => handleArrayFieldChange('allergens', index, e.target.value)}
                            className="bg-gray-50 border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                            placeholder="e.g., Penicillin, Cashews"
                          />
                          {formData.allergens.length > 1 && (
                            <Button
                              type="button"
                              onClick={() => removeArrayField('allergens', index)}
                              className="bg-red-100 text-red-700 hover:bg-red-200 border-0"
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Emergency Contact */}
            {currentStep === 4 && (
              <div className="p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Emergency Contact</h2>
                <p className="text-gray-600 mb-8">Who should we contact in case of emergency?</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-3">Contact Name</label>
                    <Input
                      type="text"
                      value={formData.emergencyContact}
                      onChange={(e) => handleInputChange('emergencyContact', e.target.value)}
                      className="bg-gray-50 border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                      placeholder="Emergency contact name"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-3">Relationship</label>
                    <Input
                      type="text"
                      value={formData.emergencyRelationship}
                      onChange={(e) => handleInputChange('emergencyRelationship', e.target.value)}
                      className="bg-gray-50 border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                      placeholder="e.g., Mother, Father, Spouse"
                      required
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-900 mb-3">Phone Number</label>
                    <Input
                      type="tel"
                      value={formData.emergencyPhone}
                      onChange={(e) => handleInputChange('emergencyPhone', e.target.value)}
                      className="bg-gray-50 border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                      placeholder="+91 9876543210"
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="px-8 pb-4">
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="px-8 py-6 bg-gray-50 border-t border-gray-200">
              <div className="flex justify-between">
                <Button
                  type="button"
                  onClick={prevStep}
                  disabled={currentStep === 1}
                  className="bg-gray-500 text-white hover:bg-gray-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  Previous
                </Button>

                {currentStep < steps.length ? (
                  <Button
                    type="button"
                    onClick={nextStep}
                    className="bg-[#14b8a6] text-white hover:bg-[#14b8a6]/90"
                  >
                    Next Step
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="bg-[#14b8a6] text-white hover:bg-[#14b8a6]/90"
                  >
                    {submitting ? "Creating Account..." : "Complete Registration"}
                  </Button>
                )}
              </div>
            </div>
          </form>
        </div>

        {/* Login Link */}
        <div className="text-center mt-6">
          <p className="text-gray-600">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="text-[#14b8a6] font-semibold hover:underline"
            >
              Sign in here
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}