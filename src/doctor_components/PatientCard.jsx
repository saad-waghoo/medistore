import { User } from "lucide-react";
import { Card, CardContent } from "@/doctor_components/ui/card";

export function PatientCard({ name, age, gender, bloodType, lastVisit }) {
  return (
    <Card className="border-border hover:shadow-md transition-shadow cursor-pointer">
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
            <User className="h-6 w-6 text-primary" />
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-foreground mb-3">
              {name}
            </h3>

            <div className="grid grid-cols-2 gap-x-8 gap-y-2">
              <div>
                <span className="text-sm text-muted-foreground">Age: </span>
                <span className="text-sm text-foreground">{age}</span>
              </div>

              <div>
                <span className="text-sm text-muted-foreground">Gender: </span>
                <span className="text-sm text-foreground">{gender}</span>
              </div>

              <div>
                <span className="text-sm text-muted-foreground">
                  Blood Type:{" "}
                </span>
                <span className="text-sm text-foreground">{bloodType}</span>
              </div>

              <div>
                <span className="text-sm text-muted-foreground">
                  Last Visit:{" "}
                </span>
                <span className="text-sm text-foreground">{lastVisit}</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
