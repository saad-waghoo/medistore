import { Card, CardContent } from "@/doctor_components/ui/card";
import { Link } from "react-router-dom";

export function StatCard({
  icon: Icon,
  value,
  label,
  subtitle,
  subtitleColor = "text-primary",
  linkTo,
}) {
  const content = (
    <CardContent className="p-6">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="mb-4">
            <div className="w-12 h-12 rounded-lg bg-accent flex items-center justify-center">
              <Icon className="h-6 w-6 text-primary" />
            </div>
          </div>
          <div className="text-3xl font-bold mb-1">{value}</div>
          <div className="text-sm text-muted-foreground mb-2">{label}</div>
          {subtitle && (
            <div className={`text-sm font-medium ${subtitleColor}`}>
              {subtitle}
            </div>
          )}
        </div>
      </div>
    </CardContent>
  );

  if (linkTo) {
    return (
      <Link to={linkTo}>
        <Card className="border-border hover:shadow-md transition-shadow cursor-pointer">
          {content}
        </Card>
      </Link>
    );
  }

  return (
    <Card className="border-border hover:shadow-md transition-shadow">
      {content}
    </Card>
  );
}
