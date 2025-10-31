import { Search, Filter, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/doctor_components/ui/input";
import { PatientCard } from "@/doctor_components/PatientCard";
import { Button } from "@/doctor_components/ui/button";
import { Badge } from "@/doctor_components/ui/badge";

const Patients = () => {
  const navigate = useNavigate();

  const patients = [
    {
      id: "ruhan-naik",
      name: "Ruhan Naik",
      age: 20,
      gender: "Male",
      bloodType: "B+",
      lastVisit: "March 14th, 2025",
      status: "active",
    },
    {
      id: "shreya-sawant",
      name: "Shreya Sawant",
      age: 34,
      gender: "Female",
      bloodType: "A+",
      lastVisit: "September 28th, 2025",
      status: "active",
    },
    {
      id: "mannan-mallik",
      name: "Mannan Mallik",
      age: 45,
      gender: "Male",
      bloodType: "O-",
      lastVisit: "September 30th, 2025",
      status: "follow-up",
    },
    {
      id: "priya-sharma",
      name: "Priya Sharma",
      age: 28,
      gender: "Female",
      bloodType: "AB+",
      lastVisit: "October 1st, 2025",
      status: "new",
    },
  ];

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
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mb-8 space-y-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search patients by name, blood type, or condition..."
                className="pl-10 h-12 text-lg border-border/50 bg-white/80 backdrop-blur-sm shadow-sm rounded-xl"
              />
            </div>
            <Button
              variant="outline"
              className="h-12 px-6 border-border/50 bg-white/80 backdrop-blur-sm shadow-sm rounded-xl"
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </Button>
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap gap-2">
            <Badge
              variant="secondary"
              className="px-3 py-1.5 cursor-pointer hover:bg-primary/10 transition-colors bg-white/80"
            >
              All Patients
            </Badge>
            <Badge
              variant="outline"
              className="px-3 py-1.5 cursor-pointer hover:bg-primary/10 transition-colors"
            >
              Active
            </Badge>
            <Badge
              variant="outline"
              className="px-3 py-1.5 cursor-pointer hover:bg-primary/10 transition-colors"
            >
              New
            </Badge>
            <Badge
              variant="outline"
              className="px-3 py-1.5 cursor-pointer hover:bg-primary/10 transition-colors"
            >
              Follow-up
            </Badge>
          </div>
        </div>

        {/* Patients Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {patients.map((patient) => (
            <div
              key={patient.id}
              onClick={() => navigate(`/doctor/patients/${patient.id}`)} // FIXED THIS LINE
              className="group cursor-pointer transform hover:scale-[1.02] transition-all duration-200"
            >
              <PatientCard
                name={patient.name}
                age={patient.age}
                gender={patient.gender}
                bloodType={patient.bloodType}
                lastVisit={patient.lastVisit}
                status={patient.status}
                className="group-hover:shadow-xl group-hover:border-primary/20 transition-all duration-200"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Patients;