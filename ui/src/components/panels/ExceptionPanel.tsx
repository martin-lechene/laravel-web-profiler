import { useTranslation } from "react-i18next";
import { CodeViewer } from "@/components/shared/CodeViewer";
import type { ExceptionData, ExceptionEntry } from "@/types/profiler";

interface ExceptionPanelProps {
  data: ExceptionData;
}

function ExceptionDetail({
  exception,
  depth = 0,
}: {
  exception: ExceptionEntry;
  depth?: number;
}) {
  const { t } = useTranslation();
  const traceText = (exception.trace ?? [])
    .map((frame, i) => {
      const location = frame.file
        ? `${frame.file}:${frame.line ?? "?"}`
        : "[internal]";
      const fn = frame.class
        ? `${frame.class}${frame.type ?? "::"}${frame.function ?? "?"}`
        : (frame.function ?? "?");
      return `#${i} ${location}\n   ${fn}`;
    })
    .join("\n");

  return (
    <div className={`space-y-3 ${depth > 0 ? "ml-4 border-l pl-4" : ""}`}>
      {depth > 0 && (
        <p className="text-xs font-semibold text-muted-foreground uppercase">
          {t("panels.exception.caused_by")}
        </p>
      )}
      <div>
        <p className="text-sm font-bold font-mono text-red-500">
          {exception.class}
        </p>
        <p className="text-sm mt-1">{exception.message}</p>
        <p className="text-xs text-muted-foreground mt-1 font-mono">
          {exception.file}:{exception.line}
        </p>
      </div>
      {traceText && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-1">
            {t("panels.exception.stack_trace")}
          </p>
          <CodeViewer code={traceText} language="text" />
        </div>
      )}
      {exception.previous && (
        <ExceptionDetail exception={exception.previous} depth={depth + 1} />
      )}
    </div>
  );
}

export function ExceptionPanel({ data }: ExceptionPanelProps) {
  const { t } = useTranslation();
  // PHP stores { has_exception: bool, exception?: {...} }
  if (!data.has_exception || !data.exception) {
    return (
      <p className="text-sm text-muted-foreground py-4">
        {t("panels.exception.no_exceptions")}
      </p>
    );
  }

  return (
    <div className="border-l-4 border-[var(--sf-red)] pl-4 space-y-6">
      <ExceptionDetail exception={data.exception} />
    </div>
  );
}
