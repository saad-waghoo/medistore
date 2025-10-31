import { Badge } from "@/doctor_components/ui/badge";

export function MedicalRecordCard({ title, date, notes, doctor }) {
  return (
    <div className="p-6 border border-border rounded-lg bg-card hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">
            {title}
          </h3>
          <p className="text-sm text-muted-foreground">{date}</p>
        </div>
        <Badge className="bg-accent text-primary">{doctor}</Badge>
      </div>
      <p className="text-sm text-foreground">{notes}</p>
    </div>
  );
}
