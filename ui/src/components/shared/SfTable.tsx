import { cn } from "@/lib/utils";

interface SfTableProps {
  className?: string;
  children: React.ReactNode;
}

export function SfTable({ className, children }: SfTableProps) {
  return (
    <div className={cn("overflow-hidden w-full", className)}>
      <table className="w-full border-collapse">{children}</table>
    </div>
  );
}

export function SfTableHeader({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <thead
      className={cn(
        "text-[11px] uppercase tracking-wider bg-[var(--sf-dark-surface)] light:bg-[var(--sf-gray-100)] border-b border-[var(--sf-dark-border)] light:border-[var(--sf-gray-200)]",
        className,
      )}
    >
      {children}
    </thead>
  );
}

export function SfTableHead({
  className,
  children,
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement> & {
  children?: React.ReactNode;
}) {
  return (
    <th
      className={cn(
        "px-3 py-2 text-[11px] font-semibold text-left text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]",
        className,
      )}
      {...props}
    >
      {children}
    </th>
  );
}

export function SfTableBody({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return <tbody className={cn(className)}>{children}</tbody>;
}

export function SfTableRow({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLTableRowElement> & {
  children?: React.ReactNode;
}) {
  return (
    <tr
      className={cn(
        "border-b border-[var(--sf-dark-border)]/50 light:border-[var(--sf-gray-200)] last:border-0 hover:bg-[var(--sf-dark-surface)] light:hover:bg-[var(--sf-gray-50)] transition-colors duration-75",
        className,
      )}
      {...props}
    >
      {children}
    </tr>
  );
}

export function SfTableCell({
  className,
  children,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement> & {
  children?: React.ReactNode;
}) {
  return (
    <td className={cn("px-3 py-2 text-[13px]", className)} {...props}>
      {children}
    </td>
  );
}
