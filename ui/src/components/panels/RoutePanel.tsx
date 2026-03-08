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
import type { RouteData } from "@/types/profiler";

interface RoutePanelProps {
  data: RouteData;
}

export function RoutePanel({ data }: RoutePanelProps) {
  const { t } = useTranslation();
  const middleware = data.middleware ?? [];
  const parameters = data.parameters ?? {};

  const routeRows = [
    { key: t("panels.route.uri"), value: data.uri ?? "-" },
    {
      key: t("panels.route.action"),
      value: typeof data.action === "string" ? data.action : "-",
    },
    ...(data.name ? [{ key: t("panels.route.name"), value: data.name }] : []),
    ...((data.methods ?? []).length > 0
      ? [{ key: t("panels.route.methods"), value: data.methods.join(", ") }]
      : []),
  ];

  return (
    <div className="space-y-4">
      <SfTable>
        <SfTableHeader>
          <SfTableRow>
            <SfTableHead className="w-32">{t("common.key")}</SfTableHead>
            <SfTableHead>{t("common.value")}</SfTableHead>
          </SfTableRow>
        </SfTableHeader>
        <SfTableBody>
          {routeRows.map((row) => (
            <SfTableRow key={row.key}>
              <SfTableCell className="font-medium text-xs">
                {row.key}
              </SfTableCell>
              <SfTableCell className="font-mono text-xs break-all">
                {row.value}
              </SfTableCell>
            </SfTableRow>
          ))}
        </SfTableBody>
      </SfTable>

      {middleware.length > 0 && (
        <div>
          <p className="text-xs text-muted-foreground mb-2">
            {t("panels.route.middleware")}
          </p>
          <div className="flex flex-wrap gap-1">
            {middleware.map((m) => (
              <SfBadge key={m} variant="gray">
                {m}
              </SfBadge>
            ))}
          </div>
        </div>
      )}

      {!Array.isArray(parameters) && Object.keys(parameters).length > 0 && (
        <div>
          <p className="text-xs text-muted-foreground mb-2">
            {t("panels.route.route_parameters")}
          </p>
          <SfTable>
            <SfTableHeader>
              <SfTableRow>
                <SfTableHead>{t("common.key")}</SfTableHead>
                <SfTableHead>{t("common.value")}</SfTableHead>
              </SfTableRow>
            </SfTableHeader>
            <SfTableBody>
              {Object.entries(parameters as Record<string, unknown>).map(
                ([key, value]) => (
                  <SfTableRow key={key}>
                    <SfTableCell className="font-mono text-xs font-medium w-48">
                      {key}
                    </SfTableCell>
                    <SfTableCell className="font-mono text-xs break-all">
                      {typeof value === "object"
                        ? JSON.stringify(value)
                        : String(value ?? "")}
                    </SfTableCell>
                  </SfTableRow>
                ),
              )}
            </SfTableBody>
          </SfTable>
        </div>
      )}
    </div>
  );
}
