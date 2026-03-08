import { cn } from "@/lib/utils";

type SfBadgeVariant = "green" | "red" | "yellow" | "gray";

interface SfBadgeProps {
  variant?: SfBadgeVariant;
  className?: string;
  children: React.ReactNode;
}

const variantClasses: Record<SfBadgeVariant, string> = {
  green: "bg-[var(--sf-green)] text-white",
  red: "bg-[var(--sf-red)] text-white",
  yellow: "bg-[var(--sf-yellow-bg)] text-[var(--sf-yellow-text)]",
  gray: "bg-[var(--sf-dark-muted)] text-white light:bg-[var(--sf-gray-500)] light:text-white",
};

export function SfBadge({
  variant = "gray",
  className,
  children,
}: SfBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center text-[11px] font-mono font-bold rounded-sm px-[6px] py-[1px] leading-tight",
        variantClasses[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
