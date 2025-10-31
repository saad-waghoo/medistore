import { Card, CardContent } from "@/doctor_components/ui/card";
import { Badge } from "@/doctor_components/ui/badge";

export function PrescriptionCard({
  medicationName,
  patientName,
  dosage,
  duration,
  datePrescribed,
  notes,
  status,
}) {
  return (
    <Card className="border-border hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-1">
              {medicationName}
            </h3>
            <p className="text-sm text-muted-foreground">
              Patient: {patientName}
            </p>
          </div>
          <Badge
            variant="default"
            className="bg-success text-success-foreground"
          >
            {status}
          </Badge>
        </div>

        <div className="grid grid-cols-3 gap-6 mb-4">
          <div>
            <p className="text-sm text-muted-foreground mb-1">Dosage:</p>
            <p className="text-sm text-foreground font-medium">{dosage}</p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground mb-1">Duration:</p>
            <p className="text-sm text-foreground font-medium">{duration}</p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground mb-1">
              Date Prescribed:
            </p>
            <p className="text-sm text-foreground font-medium">
              {datePrescribed}
            </p>
          </div>
        </div>

        <div className="bg-muted/50 rounded-lg p-3">
          <p className="text-sm text-muted-foreground">
            <span className="font-medium">Notes:</span> {notes}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
