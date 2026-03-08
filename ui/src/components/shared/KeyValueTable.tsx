import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface KeyValueTableProps {
  data: Record<string, unknown> | null | undefined;
  keyLabel?: string;
  valueLabel?: string;
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.join(", ");
  return JSON.stringify(value);
}

export function KeyValueTable({
  data,
  keyLabel = "Key",
  valueLabel = "Value",
}: KeyValueTableProps) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return <p className="text-sm text-muted-foreground py-4">No data</p>;
  }

  const entries = Object.entries(data);

  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground py-4">No data</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-1/3">{keyLabel}</TableHead>
          <TableHead>{valueLabel}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map(([key, value]) => (
          <TableRow key={key}>
            <TableCell className="font-mono text-xs font-medium">
              {key}
            </TableCell>
            <TableCell className="font-mono text-xs break-all">
              {formatValue(value)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
