"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronRight } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SfBadge } from "@/components/shared/SfBadge";
import { cn } from "@/lib/utils";
import type { LogData } from "@/types/profiler";

interface LogPanelProps {
  data: LogData;
}

const LEVEL_BORDER: Record<string, string> = {
  debug: "border-gray-500",
  info: "border-blue-500",
  notice: "border-cyan-500",
  warning: "border-yellow-500",
  error: "border-red-500",
  critical: "border-purple-500",
  alert: "border-orange-500",
  emergency: "border-red-700",
};

const LEVEL_BADGE_VARIANT: Record<string, "gray" | "green" | "yellow" | "red"> =
  {
    debug: "gray",
    info: "green",
    notice: "green",
    warning: "yellow",
    error: "red",
    critical: "red",
    alert: "red",
    emergency: "red",
  };

const LEVELS = [
  "debug",
  "info",
  "notice",
  "warning",
  "error",
  "critical",
  "alert",
  "emergency",
];

export function LogPanel({ data }: LogPanelProps) {
  const { t } = useTranslation();
  const [levelFilter, setLevelFilter] = useState("");
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  const logs = data.logs ?? [];
  const filtered = levelFilter
    ? logs.filter((e) => e.level === levelFilter)
    : logs;

  const toggle = (i: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Select
          value={levelFilter || "all"}
          onValueChange={(v) => setLevelFilter(v === "all" ? "" : v)}
        >
          <SelectTrigger className="w-36">
            <SelectValue placeholder={t("panels.log.all_levels")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("panels.log.all_levels")}</SelectItem>
            {LEVELS.map((l) => (
              <SelectItem key={l} value={l}>
                {l}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground">
          {filtered.length} {t("common.entries")}
        </span>
      </div>

      <div className="space-y-1">
        {filtered.map((entry, i) => {
          const isOpen = expanded.has(i);
          const borderClass = LEVEL_BORDER[entry.level] ?? LEVEL_BORDER.debug;
          const badgeVariant = LEVEL_BADGE_VARIANT[entry.level] ?? "gray";
          const ctx = entry.context ?? {};
          const hasContext =
            typeof ctx === "object" &&
            ctx !== null &&
            Object.keys(ctx).length > 0;
          return (
            <div
              key={i}
              className={cn(
                "rounded border-l-4 bg-card border border-border overflow-hidden",
                borderClass,
              )}
              onClick={() => hasContext && toggle(i)}
            >
              <div
                className={cn(
                  "flex items-start gap-2 p-2",
                  hasContext && "cursor-pointer hover:bg-muted/50",
                )}
              >
                {hasContext && (
                  <span className="mt-0.5 shrink-0">
                    {isOpen ? (
                      <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronRight className="h-3 w-3" />
                    )}
                  </span>
                )}
                <span className="shrink-0">
                  <SfBadge variant={badgeVariant}>{entry.level}</SfBadge>
                </span>
                <span className="text-xs font-mono break-all">
                  {entry.message}
                </span>
              </div>
              {isOpen && hasContext && (
                <div className="border-t bg-muted/30 p-2">
                  <pre className="text-xs overflow-x-auto">
                    {JSON.stringify(ctx, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="text-sm text-muted-foreground py-4">
          {t("panels.log.no_entries")}
        </p>
      )}
    </div>
  );
}
