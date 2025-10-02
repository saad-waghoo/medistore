import { useNavigate } from "react-router-dom";
import { User, Stethoscope, Asterisk, Pill } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RoleSelectionPage() {
  const navigate = useNavigate();

  const handleRoleSelect = (role) => {
    if (role === "patient") {
      navigate("/dashboard");
    } else if (role === "doctor") {
      navigate("/doctor");
    } else if (role === "admin") {
      navigate("/admin");
    } else if (role === "pharmacist") {
      navigate("/pharmacist");
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex items-center justify-center">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold">
            <span className="text-foreground">Medi</span>
            <span className="text-[#14b8a6]">Store</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            your secure digital health record buddy
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-8">
          <h2 className="text-xl font-semibold text-center mb-6">You are a</h2>
          
          <div className="space-y-4">
            <Button
              onClick={() => handleRoleSelect("patient")}
              className="w-full bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium h-12 text-base"
            >
              <User className="w-5 h-5 mr-2" />
              Patient
            </Button>

            <Button
              onClick={() => handleRoleSelect("doctor")}
              className="w-full bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium h-12 text-base"
            >
              <Stethoscope className="w-5 h-5 mr-2" />
              Doctor
            </Button>

            <Button
              onClick={() => handleRoleSelect("admin")}
              className="w-full bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium h-12 text-base"
            >
              <Asterisk className="w-5 h-5 mr-2" />
              Admin
            </Button>

            <Button
              onClick={() => handleRoleSelect("pharmacist")}
              className="w-full bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium h-12 text-base"
            >
              <Pill className="w-5 h-5 mr-2" />
              Pharmacist
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
