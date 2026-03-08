import { cn } from "@/lib/utils";
import { SfBadge } from "./SfBadge";

type PanelHeaderStatus = "success" | "error" | "warning" | "info";

interface PanelHeaderProps {
  title: string;
  status?: PanelHeaderStatus;
  count?: number;
  className?: string;
  children?: React.ReactNode;
}

const borderColorClasses: Record<PanelHeaderStatus, string> = {
  success: "border-l-[var(--sf-green)]",
  error: "border-l-[var(--sf-red)]",
  warning: "border-l-[var(--sf-yellow-bg)]",
  info: "border-l-[var(--sf-gray-400)]",
};

const countVariantMap: Record<
  PanelHeaderStatus,
  "green" | "red" | "yellow" | "gray"
> = {
  success: "green",
  error: "red",
  warning: "yellow",
  info: "gray",
};

export function PanelHeader({
  title,
  status,
  count,
  className,
  children,
}: PanelHeaderProps) {
  return (
    <div
      className={cn(
        "bg-[var(--sf-gray-50)] dark:bg-[var(--sf-gray-800)] p-4 rounded-[6px] mb-4",
        "border-l-[6px]",
        status ? borderColorClasses[status] : "border-l-[var(--sf-gray-300)]",
        className,
      )}
    >
      <div className="flex items-center gap-2 flex-wrap">
        <h2 className="text-sm font-semibold text-[var(--sf-gray-800)] dark:text-[var(--sf-gray-100)]">
          {title}
        </h2>
        {count !== undefined && status && (
          <SfBadge variant={countVariantMap[status]}>{count}</SfBadge>
        )}
        {children}
      </div>
    </div>
  );
}
