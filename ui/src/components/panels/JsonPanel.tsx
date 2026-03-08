interface Props {
  data: Record<string, unknown>;
}

function JsonTree({ data, depth = 0 }: { data: unknown; depth?: number }) {
  if (data === null || data === undefined) {
    return <span className="text-muted-foreground">null</span>;
  }

  if (typeof data === "boolean") {
    return (
      <span className="text-blue-600 dark:text-blue-400">{String(data)}</span>
    );
  }

  if (typeof data === "number") {
    return <span className="text-green-600 dark:text-green-400">{data}</span>;
  }

  if (typeof data === "string") {
    return <span className="text-amber-600 dark:text-amber-400">"{data}"</span>;
  }

  if (Array.isArray(data)) {
    if (data.length === 0)
      return <span className="text-muted-foreground">[]</span>;
    return (
      <div className="ml-4">
        {data.map((item, i) => (
          <div key={i} className="flex">
            <span className="text-muted-foreground mr-2">{i}:</span>
            <JsonTree data={item} depth={depth + 1} />
          </div>
        ))}
      </div>
    );
  }

  if (typeof data === "object") {
    const entries = Object.entries(data as Record<string, unknown>);
    if (entries.length === 0)
      return <span className="text-muted-foreground">{"{}"}</span>;
    return (
      <div className={depth > 0 ? "ml-4" : ""}>
        {entries.map(([key, value]) => (
          <div key={key} className="flex">
            <span className="text-purple-600 dark:text-purple-400 mr-2 shrink-0">
              {key}:
            </span>
            <JsonTree data={value} depth={depth + 1} />
          </div>
        ))}
      </div>
    );
  }

  return <span>{String(data)}</span>;
}

export default function JsonPanel({ data }: Props) {
  return (
    <div className="font-mono text-xs bg-[var(--sf-gray-50)] dark:bg-[var(--sf-gray-800)] p-4 rounded-md overflow-auto max-h-[600px]">
      <JsonTree data={data} />
    </div>
  );
}
