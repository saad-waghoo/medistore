import { useState, useEffect } from "react";
import { useSystemLogs } from "@/admin_context/SystemLogsContext";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { Button } from "@/admin_components/ui/button";
import { Input } from "@/admin_components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/admin_components/ui/card";

export default function EditRecords() {
  const { addLog } = useSystemLogs();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [patients, setPatients] = useState([]);

  // Generate a slug from the patient name
  const generatePatientSlug = (name) => {
    return name.toLowerCase().replace(/\s+/g, "-");
  };

  // Load users (patients) from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("users");
      if (saved) {
        const allUsers = JSON.parse(saved);
        const onlyPatients = allUsers.filter(
          (u) => u.role && u.role.toLowerCase() === "patient"
        );
        setPatients(onlyPatients);
      }
    } catch (err) {
      console.error("Error loading users:", err);
    }
  }, []);

  const matchingPatients = patients.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Navigate to patient detail page for editing
  const handleEditButtonClick = (patient) => {
    const patientSlug = generatePatientSlug(patient.name);
    addLog({
      action: "Record Updated",
      user: "Admin",
      role: "Admin",
      details: `Editing records for ${patient.name}`,
      actionColor: "blue",
    });
    navigate(`/admin/patient/${patientSlug}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold text-foreground mb-2">
          Edit Records
        </h1>
        <p className="text-lg text-muted-foreground">
          Search for a patient to view and edit their medical records
        </p>
      </div>

      {/* Search Card */}
      <Card>
        <CardHeader>
          <CardTitle>Search Patient</CardTitle>
          <CardDescription>
            Enter patient name to find and edit medical records
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Enter patient name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search Results */}
      {searchQuery && (
        <Card>
          <CardHeader>
            <CardTitle>Search Results</CardTitle>
          </CardHeader>
          <CardContent>
            {matchingPatients.length > 0 ? (
              <div className="space-y-4">
                {matchingPatients.map((patient) => (
                  <div
                    key={patient.id}
                    className="flex items-center justify-between border rounded-lg p-4"
                  >
                    <div>
                      <h3 className="font-semibold">{patient.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {patient.email}
                      </p>
                    </div>
                    <Button
                      onClick={() => handleEditButtonClick(patient)}
                      className="bg-primary hover:bg-primary/90"
                    >
                      Edit Records
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">
                  No patients found matching "{searchQuery}"
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
