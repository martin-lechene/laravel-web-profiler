import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: number;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const colorClass =
    status >= 500
      ? "bg-[var(--sf-red)] text-white"
      : status >= 400
        ? "bg-[var(--sf-yellow-bg)] text-[var(--sf-yellow-text)]"
        : status >= 300
          ? "bg-[#9a7d0a] text-white"
          : "bg-[var(--sf-green)] text-white";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm px-[6px] py-[1px] text-[11px] font-mono font-bold leading-tight",
        colorClass,
        className,
      )}
    >
      {status}
    </span>
  );
}
