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
import { Check, X } from "lucide-react";

interface Props {
  data: {
    checks?: Array<{
      ability: string;
      result: boolean;
      user?: string | null;
      arguments?: unknown[];
    }>;
    total_count?: number;
    allowed_count?: number;
    denied_count?: number;
  };
}

export default function GatePanel({ data }: Props) {
  const { t } = useTranslation();
  const checks = data.checks || [];

  if (checks.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4">
        {t("panels.gate.no_checks")}
      </p>
    );
  }

  return (
    <SfTable>
      <SfTableHeader>
        <SfTableRow>
          <SfTableHead className="w-20">{t("common.result")}</SfTableHead>
          <SfTableHead>{t("panels.gate.ability")}</SfTableHead>
          <SfTableHead>{t("common.user")}</SfTableHead>
        </SfTableRow>
      </SfTableHeader>
      <SfTableBody>
        {checks.map((check, i) => (
          <SfTableRow key={i}>
            <SfTableCell>
              {check.result ? (
                <span className="inline-flex items-center gap-1">
                  <Check className="h-3 w-3 text-green-500" />
                  <SfBadge variant="green">{t("panels.gate.allowed")}</SfBadge>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <X className="h-3 w-3 text-red-500" />
                  <SfBadge variant="red">{t("panels.gate.denied")}</SfBadge>
                </span>
              )}
            </SfTableCell>
            <SfTableCell className="font-mono text-xs">
              {check.ability}
            </SfTableCell>
            <SfTableCell className="text-xs text-muted-foreground">
              {check.user || t("common.guest")}
            </SfTableCell>
          </SfTableRow>
        ))}
      </SfTableBody>
    </SfTable>
  );
}
