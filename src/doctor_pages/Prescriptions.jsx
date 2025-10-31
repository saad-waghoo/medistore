import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/doctor_components/ui/button";
import { PrescriptionCard } from "@/doctor_components/PrescriptionCard";
import { AddPrescriptionDialog } from "@/doctor_components/AddPrescriptionDialog";

const Prescriptions = () => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const prescriptions = [
    {
      medicationName: "Metformin",
      patientName: "Ruhan Naik",
      dosage: "500mg",
      duration: "3 months",
      datePrescribed: "March 14th, 2025",
      notes: "Take twice daily with meals. Monitor blood sugar levels regularly.",
      status: "Active",
    },
    {
      medicationName: "Lisinopril",
      patientName: "Shreya Sawant",
      dosage: "10mg",
      duration: "6 months",
      datePrescribed: "September 28th, 2025",
      notes: "Take once daily in the morning. Monitor blood pressure weekly.",
      status: "Active",
    },
    {
      medicationName: "Albuterol Inhaler",
      patientName: "Mannan Mallik",
      dosage: "2 puffs",
      duration: "As needed",
      datePrescribed: "September 30th, 2025",
      notes: "Use as needed for asthma symptoms. Carry at all times.",
      status: "Active",
    },
    {
      medicationName: "Sumatriptan",
      patientName: "Priya Sharma",
      dosage: "50mg",
      duration: "1 month",
      datePrescribed: "October 1st, 2025",
      notes: "Take at onset of migraine. Do not exceed 200mg per day.",
      status: "Active",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30 p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl lg:text-4xl font-bold text-foreground">
            Prescriptions
          </h1>
          <Button
            onClick={() => setIsDialogOpen(true)}
            className="bg-gradient-to-br from-primary to-blue-600 text-white shadow-md"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Prescription
          </Button>
        </div>

        {/* Prescription Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {prescriptions.map((prescription, index) => (
            <PrescriptionCard
              key={index}
              medicationName={prescription.medicationName}
              patientName={prescription.patientName}
              dosage={prescription.dosage}
              duration={prescription.duration}
              datePrescribed={prescription.datePrescribed}
              notes={prescription.notes}
              status={prescription.status}
            />
          ))}
        </div>

        {/* Add Prescription Modal */}
        <AddPrescriptionDialog
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
        />
      </div>
    </div>
  );
};

export default Prescriptions;
