import { useNavigate } from "react-router-dom";
import { User, Stethoscope, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RoleSelectionPage() {
  const navigate = useNavigate();

  const handleRoleSelect = (role) => {
    if (role === "patient") navigate("/register-patient");
    else if (role === "doctor") navigate("/register-doctor");
    else if (role === "admin") navigate("/register-admin");
  };

  const roles = [
    {
      id: "patient",
      title: "Patient",
      description: "Access your medical records and manage appointments",
      icon: User,
      color: "from-blue-500 to-cyan-500",
      bgColor: "bg-blue-50",
      textColor: "text-blue-700"
    },
    {
      id: "doctor",
      title: "Doctor",
      description: "Manage patient records and provide medical care",
      icon: Stethoscope,
      color: "from-green-500 to-emerald-500",
      bgColor: "bg-green-50",
      textColor: "text-green-700"
    },
    {
      id: "admin",
      title: "Admin",
      description: "Manage system operations and user accounts",
      icon: Shield,
      color: "from-purple-500 to-indigo-500",
      bgColor: "bg-purple-50",
      textColor: "text-purple-700"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-[#14b8a6] to-teal-500 rounded-2xl flex items-center justify-center shadow-sm">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-4xl font-bold">
              <span className="text-slate-800">Medi</span>
              <span className="text-[#14b8a6]">Store</span>
            </h1>
          </div>
          <p className="text-lg text-slate-600 mb-2">
            Your secure digital health record buddy
          </p>
          <p className="text-slate-500">
            Choose your role to get started
          </p>
        </div>

        {/* Role Selection Cards */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
              Select Your Role
            </h2>
            <p className="text-slate-600 mt-2">
              Choose how you'd like to use MediStore
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {roles.map((role) => {
              const IconComponent = role.icon;
              return (
                <button
                  key={role.id}
                  onClick={() => handleRoleSelect(role.id)}
                  className="group text-left bg-white rounded-xl border border-slate-200 p-6 hover:shadow-lg hover:border-slate-300 transition-all duration-300 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#14b8a6] focus:ring-offset-2"
                >
                  {/* Icon */}
                  <div className={`w-16 h-16 bg-gradient-to-br ${role.color} rounded-2xl flex items-center justify-center shadow-sm group-hover:shadow-md transition-all duration-300 mb-4`}>
                    <IconComponent className="w-8 h-8 text-white" />
                  </div>

                  {/* Content */}
                  <h3 className="text-xl font-semibold text-slate-800 mb-2 group-hover:text-[#14b8a6] transition-colors">
                    {role.title}
                  </h3>
                  <p className="text-slate-600 text-sm leading-relaxed">
                    {role.description}
                  </p>

                  {/* Hover Indicator */}
                  <div className="mt-4 flex items-center text-sm font-medium text-slate-500 group-hover:text-[#14b8a6] transition-colors">
                    Continue as {role.title}
                    <svg 
                      className="w-4 h-4 ml-1 transform group-hover:translate-x-1 transition-transform" 
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="text-center mt-8 pt-6 border-t border-slate-100">
            <p className="text-slate-600 text-sm">
              Already have an account?{" "}
              <button 
                onClick={() => navigate("/login")}
                className="text-[#14b8a6] font-semibold hover:underline transition-colors duration-200"
              >
                Sign in here
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}