import { Timeline } from "@/components/shared/Timeline";
import type { TimeData } from "@/types/profiler";
import { useProfile } from "@/pages/ProfileLayout";

interface TimePanelProps {
  data: TimeData;
}

function formatMs(ms: number): string {
  if (ms >= 1000) return (ms / 1000).toFixed(2);
  return ms.toFixed(0);
}

function unitMs(ms: number): string {
  return ms >= 1000 ? "s" : "ms";
}

function MetricCard({
  value,
  unit,
  label,
  status,
}: {
  value: string;
  unit: string;
  label: string;
  status?: "green" | "yellow" | "red";
}) {
  const statusColor = {
    green: "var(--sf-green)",
    yellow: "var(--sf-yellow-bg)",
    red: "var(--sf-red)",
  }[status ?? "green"];

  return (
    <div className="flex flex-col items-center justify-center px-6 py-4 min-w-[140px]">
      <div className="flex items-baseline gap-1">
        <span
          className="text-[28px] font-bold leading-none tabular-nums tracking-tight"
          style={{ color: statusColor }}
        >
          {value}
        </span>
        <span className="text-[13px] font-medium text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
          {unit}
        </span>
      </div>
      <span className="text-[11px] mt-1.5 text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)] uppercase tracking-wider font-medium">
        {label}
      </span>
    </div>
  );
}

export function TimePanel({ data }: TimePanelProps) {
  const profile = useProfile();

  const durationMs = data.duration_ms ?? 0;
  const memoryData = profile?.collectors?.memory as
    | {
        peak_memory_bytes?: number;
        peak_memory_formatted?: string;
        memory_limit_bytes?: number;
        memory_limit_formatted?: string;
        usage_percent?: number;
      }
    | undefined;
  const peakBytes = memoryData?.peak_memory_bytes ?? 0;
  const peakMb = peakBytes / 1024 / 1024;
  const limitBytes = memoryData?.memory_limit_bytes ?? -1;
  const limitMb = limitBytes > 0 ? limitBytes / 1024 / 1024 : -1;
  const usagePercent =
    memoryData?.usage_percent ??
    (limitBytes > 0 ? Math.min((peakBytes / limitBytes) * 100, 100) : 0);

  const timeStatus: "green" | "yellow" | "red" =
    durationMs > 3000 ? "red" : durationMs > 1000 ? "yellow" : "green";
  const memStatus: "green" | "yellow" | "red" =
    peakMb > 128 ? "red" : peakMb > 64 ? "yellow" : "green";

  const eventsArray = data.events
    ? Object.entries(data.events).map(([name, event]) => ({
        name,
        ...event,
      }))
    : [];

  return (
    <div className="space-y-6">
      {/* ─── Header ─── */}
      <h2 className="text-[15px] font-bold text-[var(--sf-dark-text)] light:text-[var(--sf-gray-800)] uppercase tracking-wide">
        Performance metrics
      </h2>

      {/* ─── Metric cards row ─── */}
      <div className="flex flex-wrap items-stretch rounded-md border border-[var(--sf-dark-border)] light:border-[var(--sf-gray-200)] bg-[var(--sf-dark-surface)] light:bg-[var(--sf-gray-50)] divide-x divide-[var(--sf-dark-border)] light:divide-[var(--sf-gray-200)]">
        <MetricCard
          value={formatMs(durationMs)}
          unit={unitMs(durationMs)}
          label="Total execution time"
          status={timeStatus}
        />

        <MetricCard
          value={peakMb.toFixed(1)}
          unit="MiB"
          label="Peak memory usage"
          status={memStatus}
        />

        {limitBytes > 0 && (
          <MetricCard
            value={limitMb.toFixed(0)}
            unit="MiB"
            label="Memory limit"
          />
        )}
      </div>

      {/* ─── Memory usage bar ─── */}
      {limitBytes > 0 && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
            <span className="uppercase tracking-wider font-medium">
              Memory usage
            </span>
            <span className="font-mono font-semibold">
              {usagePercent.toFixed(1)}%
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--sf-dark-border)] light:bg-[var(--sf-gray-200)] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${usagePercent}%`,
                backgroundColor:
                  usagePercent > 80
                    ? "var(--sf-red)"
                    : usagePercent > 60
                      ? "var(--sf-yellow-bg)"
                      : "var(--sf-green)",
              }}
            />
          </div>
        </div>
      )}

      {/* ─── Execution timeline ─── */}
      <div className="space-y-3">
        <h2 className="text-[15px] font-bold text-[var(--sf-dark-text)] light:text-[var(--sf-gray-800)] uppercase tracking-wide">
          Execution timeline
        </h2>
        <Timeline events={eventsArray} totalDuration={durationMs} />
      </div>
    </div>
  );
}
