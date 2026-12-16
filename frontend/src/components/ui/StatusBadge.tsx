interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const s = status.toLowerCase();
  const colorClass =
    s === "pagado" || s === "confirmado"
      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
      : s.includes("pendiente")
        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
        : s === "anulado" || s === "cancelado"
          ? "bg-red-500/15 text-red-700 dark:text-red-300"
          : "bg-secondary text-secondary-foreground";

  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${colorClass}`}
    >
      {status}
    </span>
  );
}
