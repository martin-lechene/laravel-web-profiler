"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  SfTable,
  SfTableHead,
  SfTableBody,
  SfTableRow,
  SfTableCell,
  SfTableHeader,
} from "@/components/shared/SfTable";
import { cn } from "@/lib/utils";
import type { RequestData } from "@/types/profiler";

interface RequestPanelProps {
  data: RequestData;
}

const TABS = [
  { key: "request_headers", label: "panels.request.request_headers" },
  { key: "response_headers", label: "panels.request.response_headers" },
  { key: "cookies", label: "panels.request.cookies" },
  { key: "session", label: "panels.request.session" },
  { key: "route", label: "panels.request.route" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

function KeyValueSfTable({
  data,
  t,
}: {
  data: Record<string, unknown> | null | undefined;
  t: (key: string) => string;
}) {
  if (!data || Object.keys(data).length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-2">
        {t("common.no_data")}
      </p>
    );
  }
  return (
    <SfTable>
      <SfTableHeader>
        <SfTableRow>
          <SfTableHead>{t("common.key")}</SfTableHead>
          <SfTableHead>{t("common.value")}</SfTableHead>
        </SfTableRow>
      </SfTableHeader>
      <SfTableBody>
        {Object.entries(data).map(([key, value]) => (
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
        ))}
      </SfTableBody>
    </SfTable>
  );
}

export function RequestPanel({ data }: RequestPanelProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabKey>("request_headers");

  // Build session display data
  const sessionData =
    data.session && !Array.isArray(data.session) && data.session.data
      ? data.session.data
      : null;

  // Build cookies as key-value (cookies is just an array of names)
  const cookieData = Array.isArray(data.cookies)
    ? Object.fromEntries(data.cookies.map((c) => [c, "(present)"]))
    : data.cookies;

  const tabContent: Record<TabKey, Record<string, unknown> | null | undefined> =
    {
      request_headers: data.headers,
      response_headers: data.response_headers,
      cookies: cookieData as Record<string, unknown>,
      session: sessionData,
      route: !Array.isArray(data.route)
        ? (data.route as Record<string, unknown>)
        : null,
    };

  return (
    <div className="space-y-0">
      <div className="flex border-b border-border">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "px-4 py-2 text-sm font-medium transition-colors",
              activeTab === tab.key
                ? "border-b-2 border-[var(--sf-green)] text-[var(--sf-green)]"
                : "border-b-2 border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t(tab.label)}
          </button>
        ))}
      </div>
      <div className="pt-4">
        <KeyValueSfTable data={tabContent[activeTab]} t={t} />
      </div>
    </div>
  );
}
