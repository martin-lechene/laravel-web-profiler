"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronRight } from "lucide-react";
import { SfBadge } from "@/components/shared/SfBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  SfTable,
  SfTableBody,
  SfTableCell,
  SfTableHead,
  SfTableHeader,
  SfTableRow,
} from "@/components/shared/SfTable";
import { SfMetricsBar, SfMetricItem } from "@/components/shared/SfMetrics";
import { cn } from "@/lib/utils";
import type { HttpClientData } from "@/types/profiler";

interface Props {
  data: HttpClientData;
}

export default function HttpClientPanel({ data }: Props) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const requests = data.requests || [];

  const toggle = (i: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  const errorCount = requests.filter(
    (r) => r.status_code !== null && r.status_code >= 400,
  ).length;

  if (requests.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4">
        {t("panels.http_client.no_requests")}
      </p>
    );
  }

  const renderHeaders = (headers: Record<string, string[]>, title: string) => {
    const entries = Object.entries(headers);
    if (entries.length === 0) return null;
    return (
      <div>
        <p className="text-xs font-semibold mb-1 text-muted-foreground">
          {title}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <tbody>
              {entries.map(([key, values]) => (
                <tr key={key} className="border-b border-border/50">
                  <td className="py-1 pr-4 text-muted-foreground whitespace-nowrap">
                    {key}
                  </td>
                  <td className="py-1">{values.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <SfMetricsBar>
        <SfMetricItem
          value={String(data.total_count ?? requests.length)}
          label={t("panels.http_client.total_requests")}
        />
        <SfMetricItem
          value={`${(data.total_duration ?? 0).toFixed(2)}ms`}
          label={t("panels.http_client.total_duration")}
        />
        <SfMetricItem
          value={String(errorCount)}
          label={t("panels.http_client.errors")}
          variant="red"
        />
      </SfMetricsBar>

      <SfTable>
        <SfTableHeader>
          <SfTableRow>
            <SfTableHead className="w-8" />
            <SfTableHead className="w-20">{t("common.method")}</SfTableHead>
            <SfTableHead>{t("common.url")}</SfTableHead>
            <SfTableHead className="w-20">{t("common.status")}</SfTableHead>
            <SfTableHead className="w-24 text-right">
              {t("common.duration")}
            </SfTableHead>
          </SfTableRow>
        </SfTableHeader>
        <SfTableBody>
          {requests.map((req, i) => {
            const isOpen = expanded.has(i);
            return (
              <>
                <SfTableRow
                  key={i}
                  className={cn(
                    "cursor-pointer",
                    req.status_code !== null &&
                      req.status_code >= 400 &&
                      "bg-red-500/5",
                  )}
                  onClick={() => toggle(i)}
                >
                  <SfTableCell>
                    {isOpen ? (
                      <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronRight className="h-3 w-3" />
                    )}
                  </SfTableCell>
                  <SfTableCell>
                    <SfBadge variant="gray">{req.method}</SfBadge>
                  </SfTableCell>
                  <SfTableCell className="font-mono text-xs truncate max-w-md">
                    {req.url}
                  </SfTableCell>
                  <SfTableCell>
                    <StatusBadge status={req.status_code ?? 0} />
                  </SfTableCell>
                  <SfTableCell className="text-right text-xs font-mono">
                    {req.duration_ms.toFixed(0)}ms
                  </SfTableCell>
                </SfTableRow>
                {isOpen && (
                  <SfTableRow key={`${i}-detail`} className="bg-muted/30">
                    <SfTableCell colSpan={5} className="py-2 px-4">
                      <div className="space-y-3">
                        {renderHeaders(
                          req.request_headers ?? {},
                          t("panels.http_client.request_headers"),
                        )}
                        {renderHeaders(
                          req.response_headers ?? {},
                          t("panels.http_client.response_headers"),
                        )}
                      </div>
                    </SfTableCell>
                  </SfTableRow>
                )}
              </>
            );
          })}
        </SfTableBody>
      </SfTable>
    </div>
  );
}
