import { cn } from "@/lib/utils";

type SfMetricVariant = "green" | "red" | "yellow" | "default";

interface SfMetricItemProps {
  value: React.ReactNode;
  label: string;
  variant?: SfMetricVariant;
  className?: string;
}

const valueVariantClasses: Record<SfMetricVariant, string> = {
  green: "text-[var(--sf-green)]",
  red: "text-[var(--sf-red)]",
  yellow: "text-[var(--sf-yellow-text)]",
  default: "",
};

export function SfMetricItem({
  value,
  label,
  variant = "default",
  className,
}: SfMetricItemProps) {
  return (
    <div className={cn("flex flex-col gap-0.5", className)}>
      <span
        className={cn(
          "text-2xl font-bold leading-none",
          valueVariantClasses[variant],
        )}
      >
        {value}
      </span>
      <span className="text-[12px] text-[var(--sf-gray-500)] dark:text-[var(--sf-gray-400)]">
        {label}
      </span>
    </div>
  );
}

interface SfMetricsBarProps {
  className?: string;
  children: React.ReactNode;
}

export function SfMetricsBar({ className, children }: SfMetricsBarProps) {
  return (
    <div className={cn("flex gap-6 flex-wrap", className)}>{children}</div>
  );
}
