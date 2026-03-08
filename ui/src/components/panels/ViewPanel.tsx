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
import type { ViewData } from "@/types/profiler";

interface ViewPanelProps {
  data: ViewData;
}

export function ViewPanel({ data }: ViewPanelProps) {
  const { t } = useTranslation();
  const views = data.views ?? [];

  if (views.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4">
        {t("panels.view.no_views")}
      </p>
    );
  }

  return (
    <SfTable>
      <SfTableHeader>
        <SfTableRow>
          <SfTableHead>{t("common.name")}</SfTableHead>
          <SfTableHead>{t("common.path")}</SfTableHead>
          <SfTableHead className="w-24">{t("common.time")}</SfTableHead>
          <SfTableHead>{t("panels.view.data_keys")}</SfTableHead>
        </SfTableRow>
      </SfTableHeader>
      <SfTableBody>
        {views.map((view, i) => (
          <SfTableRow key={i}>
            <SfTableCell className="font-mono text-xs font-medium">
              {view.name}
            </SfTableCell>
            <SfTableCell className="text-xs text-muted-foreground">
              {view.path}
            </SfTableCell>
            <SfTableCell className="text-xs font-mono">
              {view.render_time != null
                ? `${view.render_time.toFixed(2)}ms`
                : "-"}
            </SfTableCell>
            <SfTableCell>
              <div className="flex flex-wrap gap-1">
                {(view.data_keys ?? []).slice(0, 5).map((k) => (
                  <SfBadge key={k} variant="gray">
                    {k}
                  </SfBadge>
                ))}
                {(view.data_keys ?? []).length > 5 && (
                  <SfBadge variant="gray">+{view.data_keys.length - 5}</SfBadge>
                )}
              </div>
            </SfTableCell>
          </SfTableRow>
        ))}
      </SfTableBody>
    </SfTable>
  );
}
