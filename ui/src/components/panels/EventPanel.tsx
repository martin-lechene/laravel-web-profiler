import { useTranslation } from "react-i18next";
import { SfBadge } from "@/components/shared/SfBadge";
import {
  SfTable,
  SfTableHead,
  SfTableBody,
  SfTableRow,
  SfTableCell,
  SfTableHeader,
} from "@/components/shared/SfTable";
import { SfMetricsBar, SfMetricItem } from "@/components/shared/SfMetrics";
import type { EventData } from "@/types/profiler";

interface EventPanelProps {
  data: EventData;
}

export function EventPanel({ data }: EventPanelProps) {
  const { t } = useTranslation();
  const events = data.events ?? {};
  const eventEntries = Object.entries(events)
    .map(([name, info]) => ({
      name,
      count: info.count ?? 0,
      listeners: info.listeners ?? 0,
      total_duration: info.total_duration ?? 0,
    }))
    .sort((a, b) => b.total_duration - a.total_duration);

  const totalDuration = eventEntries.reduce(
    (sum, e) => sum + e.total_duration,
    0,
  );

  return (
    <div className="space-y-4">
      <SfMetricsBar>
        <SfMetricItem
          value={String(data.total_count ?? eventEntries.length)}
          label={t("panels.event.total_events")}
        />
        <SfMetricItem
          value={String(data.unique_count ?? eventEntries.length)}
          label={t("panels.event.unique")}
        />
        <SfMetricItem
          value={`${totalDuration.toFixed(2)}ms`}
          label={t("panels.event.total_duration")}
        />
      </SfMetricsBar>

      <SfTable>
        <SfTableHeader>
          <SfTableRow>
            <SfTableHead>{t("common.event")}</SfTableHead>
            <SfTableHead className="w-20">{t("common.count")}</SfTableHead>
            <SfTableHead className="w-24">
              {t("panels.event.listeners")}
            </SfTableHead>
            <SfTableHead className="w-24 text-right">
              {t("common.duration")}
            </SfTableHead>
          </SfTableRow>
        </SfTableHeader>
        <SfTableBody>
          {eventEntries.map((event, i) => (
            <SfTableRow key={i}>
              <SfTableCell className="font-mono text-xs">
                {event.name}
              </SfTableCell>
              <SfTableCell className="text-xs">
                <SfBadge variant="gray">{event.count}</SfBadge>
              </SfTableCell>
              <SfTableCell className="text-xs">
                <SfBadge variant="gray">{event.listeners}</SfBadge>
              </SfTableCell>
              <SfTableCell className="text-right text-xs font-mono">
                {event.total_duration.toFixed(2)}ms
              </SfTableCell>
            </SfTableRow>
          ))}
        </SfTableBody>
      </SfTable>
    </div>
  );
}
