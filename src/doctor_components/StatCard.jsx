import { Card, CardContent } from "@/doctor_components/ui/card";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export function StatCard({
  icon: Icon,
  value,
  label,
  subtitle,
  subtitleColor = "text-primary",
  linkTo,
}) {
  const content = (
    <CardContent className="p-6 h-full">
      <div className="flex flex-col h-full">
        <div className="flex items-start justify-between mb-4">
          <div className="p-3 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/10">
            <Icon className="h-6 w-6 text-primary" />
          </div>
          {linkTo && (
            <div className="p-2 rounded-lg bg-muted/50 opacity-0 group-hover:opacity-100 transition-opacity">
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </div>
          )}
        </div>
        
        <div className="flex-1">
          <div className="text-3xl font-bold text-foreground mb-2 tracking-tight">
            {value}
          </div>
          <div className="text-sm font-medium text-muted-foreground mb-2">
            {label}
          </div>
          {subtitle && (
            <div className={`text-xs font-semibold ${subtitleColor} flex items-center gap-1`}>
              <div className="w-1.5 h-1.5 rounded-full bg-current"></div>
              {subtitle}
            </div>
          )}
        </div>
      </div>
    </CardContent>
  );

  if (linkTo) {
    return (
      <Link to={linkTo} className="group">
        <Card className="border-border hover:border-primary/50 hover:shadow-lg transition-all duration-300 h-full bg-white/80 backdrop-blur-sm">
          {content}
        </Card>
      </Link>
    );
  }

  return (
    <Card className="border-border hover:shadow-md transition-all duration-300 h-full bg-white/80 backdrop-blur-sm">
      {content}
    </Card>
  );
}
