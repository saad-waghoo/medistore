import { Badge } from "@/components/Badge";
import { Clock, Pill } from "lucide-react";

export default function MedicationsPage() {
  const currentMedications = [
    {
      id: 1,
      name: "Ibuprofen",
      dosage: "400mg",
      frequency: "Once daily",
      prescribedBy: "Dr Krish Dhameja on 01/15/2024",
      purpose: "For back pain",
      status: "ACTIVE",
    },
    {
      id: 2,
      name: "ala-tet capsule",
      dosage: "400mg",
      frequency: "2 times a day",
      prescribedBy: "Dr Luke Dsilva on 04/15/2024",
      purpose: "For:bacterial infection",
      status: "ACTIVE",
    },
    {
      id: 3,
      name: "Amoxicillin",
      dosage: "400mg",
      frequency: "Once daily",
      prescribedBy: "Dr Saarthakk Suri on 03/10/2024",
      purpose: "For: bacterial infection",
      status: "ACTIVE",
    },
  ];

  const pastMedications = [
    {
      id: 1,
      name: "Vitamin D3",
      dosage: "600 IU",
      frequency: "Once daily",
      prescribedBy: "Dr Saarthakk Suri on 03/10/2024",
      duration: "03/10/2024 - 15/10/2024",
      status: "COMPLETED",
    },
    {
      id: 2,
      name: "Paracetamol",
      dosage: "600mg",
      frequency: "Twice daily",
      prescribedBy: "Dr Hriday Doshi on 20/02/2024",
      duration: "20/02/2024 - 27/02/2024",
      status: "COMPLETED",
    },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-foreground">Medications</h1>

      <div>
        <div className="flex items-center gap-2 mb-6">
          <Pill className="w-5 h-5 text-destructive" />
          <h2 className="text-xl font-semibold text-foreground">Current Medication</h2>
        </div>

        <div className="space-y-4">
          {currentMedications.map((med) => (
            <div key={med.id} className="bg-card border border-border rounded-lg p-6">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-semibold text-primary">{med.name}</h3>
                <div className="flex gap-2">
                  <Badge variant="active" className="bg-primary/15 text-primary">
                    {med.dosage}
                  </Badge>
                  <Badge variant="active">{med.status}</Badge>
                </div>
              </div>

              <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
                <Clock className="w-4 h-4" />
                {med.frequency}
              </div>

              <p className="text-sm text-muted-foreground mb-1">
                Prescribed by {med.prescribedBy}
              </p>
              <p className="text-sm text-foreground">{med.purpose}</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-6">
          <Pill className="w-5 h-5 text-muted-foreground" />
          <h2 className="text-xl font-semibold text-foreground">Past Medication</h2>
        </div>

        <div className="space-y-4">
          {pastMedications.map((med) => (
            <div key={med.id} className="bg-card border border-border rounded-lg p-6">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-semibold text-primary">{med.name}</h3>
                <div className="flex gap-2">
                  <Badge variant="completed" className="bg-primary/15 text-primary">
                    {med.dosage}
                  </Badge>
                  <Badge variant="completed">{med.status}</Badge>
                </div>
              </div>

              <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
                <Clock className="w-4 h-4" />
                {med.frequency}
              </div>

              <p className="text-sm text-muted-foreground mb-1">
                Prescribed by {med.prescribedBy}
              </p>
              <p className="text-sm text-muted-foreground">{med.duration}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
