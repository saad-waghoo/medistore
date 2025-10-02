import { Badge } from "@/components/Badge";
import { Calendar, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function MedicalRecordsPage() {
  const records = [
    {
      id: 1,
      title: "Annual Physical",
      date: "3/15/2024",
      provider: "Dr. Michael Chen",
      description: "Normal physical examination. Blood pressure slightly elevated.",
      documents: ["Physical Exam Report", "Lab Results"],
      status: "Complete",
    },
    {
      id: 2,
      title: "Follow-up Visit",
      date: "2/8/2024",
      provider: "Dr. Sarah Williams",
      description: "Blood sugar levels improved. Continue current medication.",
      documents: ["Visit Notes", "Prescription"],
      status: "Complete",
    },
    {
      id: 3,
      title: "Emergency Visit",
      date: "1/22/2024",
      provider: "Dr. James Rodriguez",
      description: "Treated for minor allergic reaction. Prescribed antihistamine.",
      documents: ["ER Report", "Discharge Instructions"],
      status: "Complete",
    },
    {
      id: 4,
      title: "Lab Work",
      date: "1/10/2024",
      provider: "Dr. Michael Chen",
      description: "HbA1c levels at 7.2%. Continue monitoring blood glucose.",
      documents: ["Lab Results", "Test Report"],
      status: "Complete",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-foreground">Medical Records</h1>
        <Button className="bg-foreground text-background hover:bg-foreground/90">
          <span className="mr-2">📄</span> Add Record
        </Button>
      </div>

      <div className="space-y-4">
        {records.map((record) => (
          <div key={record.id} className="bg-card border border-border rounded-lg p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold text-foreground">{record.title}</h3>
                <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {record.date}
                  </div>
                  <span>• Dr. {record.provider}</span>
                </div>
              </div>
              <Badge variant="completed">{record.status}</Badge>
            </div>

            <p className="text-foreground mb-4">{record.description}</p>

            <div className="flex justify-between items-center">
              <div className="flex gap-3">
                <span className="text-sm text-muted-foreground">Documents:</span>
                {record.documents.map((doc, idx) => (
                  <button
                    key={idx}
                    className="text-sm text-primary hover:underline font-medium"
                  >
                    {doc}
                  </button>
                ))}
              </div>
              <Button variant="ghost" size="sm" className="text-foreground">
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
