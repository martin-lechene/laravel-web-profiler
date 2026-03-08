import { useTranslation } from "react-i18next";
import type { MemoryData } from "@/types/profiler";
import {
  SfTable,
  SfTableHeader,
  SfTableHead,
  SfTableBody,
  SfTableRow,
  SfTableCell,
} from "@/components/shared/SfTable";

interface MemoryPanelProps {
  data: MemoryData;
}

function toMiB(bytes: number): number {
  return bytes / 1024 / 1024;
}

function formatMiB(bytes: number): string {
  const mib = toMiB(bytes);
  if (mib >= 1024) return `${(mib / 1024).toFixed(2)} GiB`;
  return `${mib.toFixed(2)} MiB`;
}

function MetricCard({
  value,
  unit,
  label,
  status = "green",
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
  }[status];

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

export function MemoryPanel({ data }: MemoryPanelProps) {
  const { t } = useTranslation();

  const peakBytes = data.peak_memory_bytes ?? 0;
  const limitBytes = data.memory_limit_bytes ?? -1;
  const emallocBytes = data.emalloc_peak_bytes ?? 0;
  const usagePercent =
    data.usage_percent ??
    (limitBytes > 0 ? Math.min((peakBytes / limitBytes) * 100, 100) : 0);

  const peakMiB = toMiB(peakBytes);
  const limitMiB = limitBytes > 0 ? toMiB(limitBytes) : -1;
  const emallocMiB = toMiB(emallocBytes);

  const peakStatus: "green" | "yellow" | "red" =
    peakMiB > 128 ? "red" : peakMiB > 64 ? "yellow" : "green";
  const usageStatus: "green" | "yellow" | "red" =
    usagePercent > 80 ? "red" : usagePercent > 60 ? "yellow" : "green";

  const phpConfig = data.php_config;

  return (
    <div className="space-y-6">
      {/* ─── Header ─── */}
      <h2 className="text-[15px] font-bold text-[var(--sf-dark-text)] light:text-[var(--sf-gray-800)] uppercase tracking-wide">
        {t("panels.memory.title")}
      </h2>

      {/* ─── Metric cards row ─── */}
      <div className="flex flex-wrap items-stretch rounded-md border border-[var(--sf-dark-border)] light:border-[var(--sf-gray-200)] bg-[var(--sf-dark-surface)] light:bg-[var(--sf-gray-50)] divide-x divide-[var(--sf-dark-border)] light:divide-[var(--sf-gray-200)]">
        <MetricCard
          value={peakMiB.toFixed(2)}
          unit="MiB"
          label={t("panels.memory.peak_memory")}
          status={peakStatus}
        />
        <MetricCard
          value={emallocMiB.toFixed(2)}
          unit="MiB"
          label={t("panels.memory.emalloc_peak")}
        />
        <MetricCard
          value={
            limitBytes > 0 ? limitMiB.toFixed(0) : t("panels.memory.unlimited")
          }
          unit={limitBytes > 0 ? "MiB" : ""}
          label={t("panels.memory.memory_limit")}
        />
        {limitBytes > 0 && (
          <MetricCard
            value={usagePercent.toFixed(1)}
            unit="%"
            label={t("panels.memory.usage")}
            status={usageStatus}
          />
        )}
      </div>

      {/* ─── Memory usage gauge ─── */}
      {limitBytes > 0 && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
            <span className="uppercase tracking-wider font-medium">
              {t("panels.memory.usage")}
            </span>
            <span className="font-mono font-semibold">
              {formatMiB(peakBytes)} / {formatMiB(limitBytes)}
            </span>
          </div>
          <div className="relative h-3 w-full rounded-full bg-[var(--sf-dark-border)] light:bg-[var(--sf-gray-200)] overflow-hidden">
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
            {/* 60% threshold marker */}
            <div
              className="absolute top-0 h-full border-l-2 border-dashed border-[var(--sf-dark-muted)] light:border-[var(--sf-gray-400)] opacity-40"
              style={{ left: "60%" }}
            />
            {/* 80% threshold marker */}
            <div
              className="absolute top-0 h-full border-l-2 border-dashed border-[var(--sf-dark-muted)] light:border-[var(--sf-gray-400)] opacity-40"
              style={{ left: "80%" }}
            />
          </div>
        </div>
      )}

      {/* ─── PHP Configuration ─── */}
      {phpConfig && (
        <div className="space-y-3">
          <h2 className="text-[15px] font-bold text-[var(--sf-dark-text)] light:text-[var(--sf-gray-800)] uppercase tracking-wide">
            {t("panels.memory.php_config")}
          </h2>
          <SfTable>
            <SfTableHeader>
              <tr>
                <SfTableHead>{t("panels.memory.setting")}</SfTableHead>
                <SfTableHead>{t("common.value")}</SfTableHead>
              </tr>
            </SfTableHeader>
            <SfTableBody>
              <SfTableRow>
                <SfTableCell className="font-mono">memory_limit</SfTableCell>
                <SfTableCell className="font-mono">
                  {phpConfig.memory_limit}
                </SfTableCell>
              </SfTableRow>
              <SfTableRow>
                <SfTableCell className="font-mono">
                  realpath_cache_size
                </SfTableCell>
                <SfTableCell className="font-mono">
                  {phpConfig.realpath_cache_size}
                </SfTableCell>
              </SfTableRow>
              {phpConfig.opcache_memory !== null && (
                <SfTableRow>
                  <SfTableCell className="font-mono">
                    opcache.memory_consumption
                  </SfTableCell>
                  <SfTableCell className="font-mono">
                    {phpConfig.opcache_memory} MiB
                  </SfTableCell>
                </SfTableRow>
              )}
            </SfTableBody>
          </SfTable>
        </div>
      )}
    </div>
  );
}
