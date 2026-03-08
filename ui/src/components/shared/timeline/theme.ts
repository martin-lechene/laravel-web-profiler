const RESERVED_COLORS: Record<string, string> = {
  default: "#737373",
  section: "#a3a3a3",
  event_listener: "#54aeff",
  template: "#4ac26b",
  doctrine: "#fd8c73",
  db: "#fd8c73",
  messenger_middleware: "#ff8182",
  controller: "#3b82f6",
  "controller.argument_value_resolver": "#c297ff",
  http_client: "#d4a72c",
  view: "#4ac26b",
  event: "#a855f7",
};

const CUSTOM_COLORS = [
  "#d4a72c",
  "#ffaba8",
  "#e6af05",
  "#6fdd8b",
  "#76e3ea",
  "#a475f9",
];

function hash(s: string): number {
  let h = 5381;
  let i = s.length;
  while (i) {
    h = (h * 33) ^ s.charCodeAt(--i);
  }
  return h >>> 0;
}

export function getCategoryColor(category: string): string {
  if (RESERVED_COLORS[category]) return RESERVED_COLORS[category];
  return CUSTOM_COLORS[hash(category) % CUSTOM_COLORS.length];
}

export function getDefaultCategories(): string[] {
  return Object.keys(RESERVED_COLORS);
}
