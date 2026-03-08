"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronRight } from "lucide-react";
import { CodeViewer } from "@/components/shared/CodeViewer";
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
import { cn } from "@/lib/utils";
import type { QueryData } from "@/types/profiler";

interface QueryPanelProps {
  data: QueryData;
}

export function QueryPanel({ data }: QueryPanelProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const queries = data.queries ?? [];

  const toggle = (i: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      <SfMetricsBar>
        <SfMetricItem
          value={String(data.total_count ?? queries.length)}
          label={t("panels.query.total_queries")}
        />
        <SfMetricItem
          value={`${(data.total_time_ms ?? 0).toFixed(2)}ms`}
          label={t("panels.query.total_time")}
        />
        <SfMetricItem
          value={String(data.slow_count ?? 0)}
          label={t("panels.query.slow_queries")}
          variant="red"
        />
        <SfMetricItem
          value={String(data.duplicate_count ?? 0)}
          label={t("panels.query.duplicates")}
          variant="yellow"
        />
      </SfMetricsBar>

      <SfTable>
        <SfTableHeader>
          <SfTableRow>
            <SfTableHead className="w-8" />
            <SfTableHead>SQL</SfTableHead>
            <SfTableHead className="w-24">{t("common.time")}</SfTableHead>
            <SfTableHead className="w-32">
              {t("panels.query.connection")}
            </SfTableHead>
            <SfTableHead className="w-24">{t("panels.query.tags")}</SfTableHead>
          </SfTableRow>
        </SfTableHeader>
        <SfTableBody>
          {queries.map((q, i) => {
            const isOpen = expanded.has(i);
            const backtrace = (q.backtrace ?? []).map((frame) => {
              if (typeof frame === "string") return frame;
              const loc = frame.file
                ? `${frame.file}:${frame.line ?? "?"}`
                : "[internal]";
              const fn = frame.class
                ? `${frame.class}${frame.type ?? "::"}${frame.function ?? "?"}`
                : (frame.function ?? "?");
              return `${loc} ${fn}`;
            });

            return (
              <>
                <SfTableRow
                  key={i}
                  className={cn("cursor-pointer", q.is_slow && "bg-red-500/5")}
                  onClick={() => toggle(i)}
                >
                  <SfTableCell>
                    {isOpen ? (
                      <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronRight className="h-3 w-3" />
                    )}
                  </SfTableCell>
                  <SfTableCell className="font-mono text-xs truncate max-w-xs">
                    {q.sql}
                  </SfTableCell>
                  <SfTableCell
                    className={cn(
                      "text-xs font-mono",
                      q.is_slow && "text-red-500 font-bold",
                    )}
                  >
                    {(q.time_ms ?? 0).toFixed(2)}ms
                  </SfTableCell>
                  <SfTableCell className="text-xs text-muted-foreground">
                    {q.connection}
                  </SfTableCell>
                  <SfTableCell>
                    <div className="flex gap-1 flex-wrap">
                      {q.is_slow && (
                        <SfBadge variant="red">
                          {t("panels.query.slow")}
                        </SfBadge>
                      )}
                      {q.is_duplicate && (
                        <SfBadge variant="yellow">
                          dup x{q.duplicate_count}
                        </SfBadge>
                      )}
                    </div>
                  </SfTableCell>
                </SfTableRow>
                {isOpen && (
                  <SfTableRow key={`${i}-detail`} className="bg-muted/30">
                    <SfTableCell colSpan={5} className="py-2 px-4">
                      <CodeViewer
                        code={q.bound_sql || q.sql}
                        language="sql"
                        className="mb-2"
                      />
                      {backtrace.length > 0 && (
                        <div className="mt-2">
                          <p className="text-xs font-semibold mb-1 text-muted-foreground">
                            {t("panels.query.backtrace")}
                          </p>
                          <pre className="text-xs text-muted-foreground overflow-x-auto font-mono">
                            {backtrace.join("\n")}
                          </pre>
                        </div>
                      )}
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
