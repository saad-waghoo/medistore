export function ActivityItem({ title, user, action, time }) {
  return (
    <div className="flex gap-4 py-4 border-b border-border last:border-0">
      <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
      <div className="flex-1">
        <p className="font-medium text-foreground mb-1">{title}</p>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>{user}</span>
          <span>•</span>
          <span>{action}</span>
          <span>•</span>
          <span>{time}</span>
        </div>
      </div>
    </div>
  );
}
