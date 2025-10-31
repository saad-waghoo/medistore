import { Card } from "@/components/ui/card";

const iconColorClasses = {
  blue: "bg-stat-blue",
  green: "bg-stat-green",
  purple: "bg-stat-purple",
  orange: "bg-stat-orange",
};

export function StatCard({ title, value, icon: Icon, iconColor }) {
  return (
    <Card className="p-6 shadow-card hover:shadow-card-lg transition-shadow">
      <div className="flex flex-col gap-4">
        <div
          className={`w-14 h-14 rounded-xl ${iconColorClasses[iconColor]} flex items-center justify-center`}
        >
          <Icon className="h-7 w-7 text-white" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground mb-1">{title}</p>
          <p className="text-3xl font-bold text-foreground">{value}</p>
        </div>
      </div>
    </Card>
  );
}
