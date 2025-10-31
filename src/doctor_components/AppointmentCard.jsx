import { User, Calendar as CalendarIcon, Clock, Check, X } from "lucide-react";
import { Card, CardContent } from "@/doctor_components/ui/card";
import { Badge } from "@/doctor_components/ui/badge";
import { Button } from "@/doctor_components/ui/button";

export function AppointmentCard({
  patientName,
  appointmentType,
  date,
  time,
  status,
}) {
  return (
    <Card className="border-border hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4 flex-1">
            <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
              <User className="h-6 w-6 text-primary" />
            </div>

            <div className="flex-1">
              <h3 className="text-lg font-semibold text-foreground mb-1">
                {patientName}
              </h3>
              <p className="text-sm text-muted-foreground mb-3">
                {appointmentType}
              </p>

              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <CalendarIcon className="h-4 w-4 text-primary" />
                  <span>{date}</span>
                </div>

                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="h-4 w-4 text-primary" />
                  <span>{time}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              variant={status === "Confirmed" ? "default" : "secondary"}
              className={
                status === "Confirmed"
                  ? "bg-success text-success-foreground"
                  : "bg-yellow-100 text-yellow-800"
              }
            >
              {status}
            </Badge>

            {status === "Pending" && (
              <div className="flex gap-2">
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-success hover:text-success"
                >
                  <Check className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-destructive hover:text-destructive"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
