export function NotificationItem({ title, time }) {
  return (
    <div className="flex items-start gap-3 p-3 hover:bg-accent/50 rounded-lg transition-colors">
      <div className="mt-1">
        <div className="w-2 h-2 rounded-full bg-primary"></div>
      </div>
      <div className="flex-1">
        <p className="text-sm text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground mt-1">{time}</p>
      </div>
    </div>
  );
}
