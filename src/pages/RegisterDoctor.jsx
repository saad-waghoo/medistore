import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { User, Mail, Lock, Stethoscope, Award, Calendar, Building, Phone } from "lucide-react";
import { register } from "@/lib/api";

export default function RegisterDoctor() {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    registrationNumber: "",
    specialization: "",
    experience: "",
    hospitalName: "",
    contact: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        role: "doctor",
        name: form.fullName,
        email: form.email,
        password: form.password,
        meta: {
          registrationNumber: form.registrationNumber,
          specialization: form.specialization,
          experience: form.experience,
          hospitalName: form.hospitalName,
          contact: form.contact,
        },
      };
      
      // Try remote registration first
      let user = null;
      try {
        user = await register(payload);
      } catch (apiErr) {
        console.warn("Remote register failed — falling back to local user:", apiErr);
      }

      // Fallback to local user creation
      if (!user) {
        user = {
          id: Date.now(),
          name: payload.name,
          email: payload.email,
          role: "doctor",
          meta: payload.meta,
        };
      }

      // Store doctor session (consistent with your login page)
      localStorage.setItem("medistore:doctor", JSON.stringify(user));

      // Also add to global users list for admin management
      try {
        const saved = JSON.parse(localStorage.getItem("users")) || [];
        const exists = saved.some((u) => u.email?.toLowerCase() === user.email?.toLowerCase());
        if (!exists) {
          const newEntry = {
            id: user.id || Date.now(),
            name: user.name,
            email: user.email,
            role: "Doctor",
            status: "Active",
          };
          saved.push(newEntry);
          saved.sort((a, b) => a.name.localeCompare(b.name));
          localStorage.setItem("users", JSON.stringify(saved));
        }
      } catch (err) {
        console.warn("Could not persist users list locally:", err);
      }

      // Navigate directly to doctor dashboard
      navigate("/doctor");
    } catch (err) {
      setError(err?.message || "Sign up failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-[#14b8a6] to-teal-500 rounded-xl flex items-center justify-center shadow-sm">
              <Stethoscope className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold">
              <span className="text-slate-800">Medi</span>
              <span className="text-[#14b8a6]">Store</span>
            </h1>
          </div>
          <p className="text-slate-600">
            Your secure digital health record buddy
          </p>
        </div>

        {/* Form Container */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
              Doctor Registration
            </h2>
            <p className="text-slate-600 text-sm mt-2">
              Join our network of healthcare professionals
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-5">
            {/* Full Name */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input 
                  name="fullName" 
                  value={form.fullName} 
                  onChange={onChange} 
                  className="pl-10 bg-slate-50 border-slate-200 rounded-xl py-3 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent transition-all duration-200"
                  placeholder="Dr. John Doe"
                  required 
                />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input 
                  type="email" 
                  name="email" 
                  value={form.email} 
                  onChange={onChange} 
                  className="pl-10 bg-slate-50 border-slate-200 rounded-xl py-3 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent transition-all duration-200"
                  placeholder="doctor@hospital.com"
                  required 
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input 
                  type="password" 
                  name="password" 
                  value={form.password} 
                  onChange={onChange} 
                  className="pl-10 bg-slate-50 border-slate-200 rounded-xl py-3 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent transition-all duration-200"
                  placeholder="Create a secure password"
                  required 
                />
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input 
                  type="password" 
                  name="confirmPassword" 
                  value={form.confirmPassword} 
                  onChange={onChange} 
                  className="pl-10 bg-slate-50 border-slate-200 rounded-xl py-3 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent transition-all duration-200"
                  placeholder="Confirm your password"
                  required 
                />
              </div>
            </div>

            {/* Medical Registration Number */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">Medical Registration Number</label>
              <div className="relative">
                <Award className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input 
                  name="registrationNumber" 
                  value={form.registrationNumber} 
                  onChange={onChange} 
                  className="pl-10 bg-slate-50 border-slate-200 rounded-xl py-3 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent transition-all duration-200"
                  placeholder="MCI123456"
                />
              </div>
            </div>

            {/* Specialization */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">Specialization</label>
              <div className="relative">
                <Stethoscope className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-500" />
                <select
                  name="specialization"
                  value={form.specialization}
                  onChange={onChange}
                  className="w-full pl-10 bg-slate-50 border border-slate-200 rounded-xl py-3 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent transition-all duration-200 appearance-none cursor-pointer"
                >
                  <option value="">Select specialization</option>
                  <option>General Physician</option>
                  <option>Cardiology</option>
                  <option>Pediatrics</option>
                  <option>Dermatology</option>
                  <option>Orthopedics</option>
                  <option>Neurology</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Experience */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">Years of Experience</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input 
                  type="number" 
                  min="0" 
                  name="experience" 
                  value={form.experience} 
                  onChange={onChange} 
                  className="pl-10 bg-slate-50 border-slate-200 rounded-xl py-3 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent transition-all duration-200"
                  placeholder="5"
                />
              </div>
            </div>

            {/* Hospital Name */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">Clinic/Hospital Name</label>
              <div className="relative">
                <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input 
                  name="hospitalName" 
                  value={form.hospitalName} 
                  onChange={onChange} 
                  className="pl-10 bg-slate-50 border-slate-200 rounded-xl py-3 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent transition-all duration-200"
                  placeholder="ABC Medical Center"
                />
              </div>
            </div>

            {/* Contact */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">Contact Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input 
                  name="contact" 
                  value={form.contact} 
                  onChange={onChange} 
                  className="pl-10 bg-slate-50 border-slate-200 rounded-xl py-3 focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent transition-all duration-200"
                  placeholder="+91 9876543210"
                />
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <p className="text-red-700 text-sm text-center">{error}</p>
              </div>
            )}

            {/* Submit Button */}
            <Button 
              type="submit" 
              disabled={submitting} 
              className="w-full bg-gradient-to-r from-[#14b8a6] to-teal-500 hover:from-[#14b8a6]/90 hover:to-teal-500/90 text-white font-medium py-3 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Creating Doctor Account...
                </div>
              ) : (
                "Register as Doctor"
              )}
            </Button>

            {/* Login Link */}
            <div className="text-center pt-4 border-t border-slate-100">
              <p className="text-slate-600 text-sm">
                Already have an account?{" "}
                <button 
                  type="button" 
                  onClick={() => navigate("/login")} 
                  className="text-[#14b8a6] font-semibold hover:underline transition-colors duration-200"
                >
                  Sign in
                </button>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}