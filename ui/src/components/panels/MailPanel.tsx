import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronRight } from "lucide-react";
import {
  SfTable,
  SfTableBody,
  SfTableCell,
  SfTableHead,
  SfTableHeader,
  SfTableRow,
} from "@/components/shared/SfTable";
import type { MailData } from "@/types/profiler";

interface MailPanelProps {
  data: MailData;
}

export function MailPanel({ data }: MailPanelProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const messages = data.messages ?? [];

  const toggle = (i: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  if (messages.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4">
        {t("panels.mail.no_emails")}
      </p>
    );
  }

  return (
    <SfTable>
      <SfTableHeader>
        <SfTableRow>
          <SfTableHead className="w-8" />
          <SfTableHead>{t("common.to")}</SfTableHead>
          <SfTableHead>{t("common.from")}</SfTableHead>
          <SfTableHead>{t("common.subject")}</SfTableHead>
        </SfTableRow>
      </SfTableHeader>
      <SfTableBody>
        {messages.map((mail, i) => {
          const isOpen = expanded.has(i);
          return (
            <>
              <SfTableRow
                key={i}
                className="cursor-pointer"
                onClick={() => toggle(i)}
              >
                <SfTableCell>
                  {isOpen ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronRight className="h-3 w-3" />
                  )}
                </SfTableCell>
                <SfTableCell className="text-xs">
                  {(mail.to ?? []).join(", ")}
                </SfTableCell>
                <SfTableCell className="text-xs">
                  {(mail.from ?? []).join(", ")}
                </SfTableCell>
                <SfTableCell className="text-xs">{mail.subject}</SfTableCell>
              </SfTableRow>
              {isOpen && (
                <SfTableRow key={`${i}-body`} className="bg-muted/30">
                  <SfTableCell colSpan={4} className="py-2 px-4">
                    <pre className="text-xs whitespace-pre-wrap">
                      {JSON.stringify(mail, null, 2)}
                    </pre>
                  </SfTableCell>
                </SfTableRow>
              )}
            </>
          );
        })}
      </SfTableBody>
    </SfTable>
  );
}
