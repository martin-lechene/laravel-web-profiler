import { useTranslation } from "react-i18next";
import { SfBadge } from "@/components/shared/SfBadge";
import {
  SfTable,
  SfTableBody,
  SfTableCell,
  SfTableHead,
  SfTableHeader,
  SfTableRow,
} from "@/components/shared/SfTable";
import { SfMetricsBar, SfMetricItem } from "@/components/shared/SfMetrics";
import type { CacheData } from "@/types/profiler";

interface CachePanelProps {
  data: CacheData;
}

export function CachePanel({ data }: CachePanelProps) {
  const { t } = useTranslation();
  const total = (data.hits ?? 0) + (data.misses ?? 0);
  const hitRatio =
    data.hit_ratio ??
    (total > 0 ? ((data.hits / total) * 100).toFixed(1) : "-");

  return (
    <div className="space-y-4">
      <SfMetricsBar>
        <SfMetricItem
          value={String(data.hits ?? 0)}
          label={t("panels.cache.hits")}
          variant="green"
        />
        <SfMetricItem
          value={String(data.misses ?? 0)}
          label={t("panels.cache.misses")}
          variant="red"
        />
        <SfMetricItem
          value={String(data.writes ?? 0)}
          label={t("panels.cache.writes")}
        />
        <SfMetricItem
          value={String(data.deletes ?? 0)}
          label={t("panels.cache.deletes")}
        />
        <SfMetricItem
          value={`${hitRatio}%`}
          label={t("panels.cache.hit_ratio")}
        />
      </SfMetricsBar>

      <SfTable>
        <SfTableHeader>
          <SfTableRow>
            <SfTableHead className="w-20">{t("common.type")}</SfTableHead>
            <SfTableHead>{t("common.key")}</SfTableHead>
            <SfTableHead className="w-24">{t("common.store")}</SfTableHead>
          </SfTableRow>
        </SfTableHeader>
        <SfTableBody>
          {(data.operations ?? []).map((op, i) => (
            <SfTableRow key={i}>
              <SfTableCell>
                <SfBadge
                  variant={
                    op.type === "hit"
                      ? "green"
                      : op.type === "miss"
                        ? "red"
                        : "gray"
                  }
                >
                  {op.type}
                </SfBadge>
              </SfTableCell>
              <SfTableCell className="font-mono text-xs">{op.key}</SfTableCell>
              <SfTableCell className="text-xs text-muted-foreground">
                {op.store ?? "-"}
              </SfTableCell>
            </SfTableRow>
          ))}
        </SfTableBody>
      </SfTable>
    </div>
  );
}
