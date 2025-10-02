import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "active" | "completed" | "scheduled" | "confirmed" | "allergen" | "condition";
  className?: string;
}

export function Badge({ children, variant = "active", className }: BadgeProps) {
  const variants = {
    active: "bg-primary/10 text-primary border-primary/20",
    completed: "bg-muted text-muted-foreground border-border",
    scheduled: "bg-success/10 text-success border-success/20",
    confirmed: "bg-success/10 text-success border-success/20",
    allergen: "bg-destructive text-destructive-foreground border-destructive",
    condition: "bg-secondary text-secondary-foreground border-border",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border",
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
