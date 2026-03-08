// Matches the CSV index fields returned by FileProfilerStorage::find()
export interface ProfileSummary {
  token: string;
  ip: string;
  method: string;
  url: string;
  status_code: number;
  time: number; // unix timestamp
  duration: number; // ms
}

export interface CollectorData {
  name: string;
  data: Record<string, unknown>;
}

export interface Profile {
  token: string;
  ip: string;
  method: string;
  url: string;
  status_code: number;
  time: number;
  duration: number;
  collectors: Record<string, Record<string, unknown>>;
}

export interface ToolbarData {
  token: string;
  method: string;
  url: string;
  status_code: number;
  time: number;
  collectors: Record<string, Record<string, unknown>>;
}

// Request collector — matches RequestCollector::collect()
export interface RequestData {
  method: string;
  url: string;
  path: string;
  query_string: string;
  headers: Record<string, string[]>;
  content_type: string;
  content_length: number;
  cookies: string[];
  session: { id?: string; data?: Record<string, unknown> } | unknown[];
  route:
    | {
        name?: string;
        action?: unknown;
        controller?: string | null;
        middleware?: string[];
        parameters?: Record<string, unknown>;
      }
    | unknown[];
  status_code: number;
  response_headers: Record<string, string[]>;
  format: string;
}

// Query collector — matches QueryCollector::getData()
export interface QueryEntry {
  sql: string;
  bindings: unknown[];
  bound_sql: string;
  time_ms: number;
  connection: string;
  is_slow: boolean;
  backtrace: Array<{
    file?: string;
    line?: number;
    function?: string;
    class?: string;
    type?: string;
  }>;
  is_duplicate: boolean;
  duplicate_count: number;
  index: number;
}

export interface QueryData {
  queries: QueryEntry[];
  total_count: number;
  total_time_ms: number;
  total_time_formatted: string;
  slow_count: number;
  duplicate_count: number;
}

// Log collector — matches LogCollector::getData()
export interface LogEntry {
  level: string;
  message: string;
  context: Record<string, unknown>;
  time: number;
}

export interface LogData {
  logs: LogEntry[];
  counts_by_level: Record<string, number>;
  total_count: number;
  highest_level: string;
  error_count: number;
}

// Time collector — matches TimeCollector::getData()
export interface StopwatchPeriod {
  start: number;
  end: number;
  memory: number;
  duration_ms: number;
}

export interface StopwatchEvent {
  category: string;
  origin: number;
  periods: StopwatchPeriod[];
  started: unknown[];
  duration_ms: number;
  memory: number;
  start_time: number;
  end_time: number;
}

export interface TimeData {
  duration_ms: number;
  duration_formatted: string;
  events: Record<string, StopwatchEvent>;
}

// Memory collector — matches MemoryCollector::getData()
export interface MemoryData {
  peak_memory_bytes: number;
  peak_memory_formatted: string;
  memory_limit_bytes: number;
  memory_limit_formatted: string;
  usage_percent: number;
  current_memory_bytes?: number;
  current_memory_formatted?: string;
  real_peak_memory_bytes?: number;
  emalloc_peak_bytes?: number;
  php_config?: {
    memory_limit: string;
    realpath_cache_size: string;
    opcache_memory: number | null;
  };
}

// Route collector — matches RouteCollector::getData()
export interface RouteData {
  uri: string;
  name: string | null;
  action: string | null;
  controller: string | null;
  middleware: string[];
  parameters: Record<string, string> | unknown[];
  wheres: unknown[];
  methods: string[];
  domain: string | null;
  prefix: string;
}

// Event collector — matches EventCollector::getData()
export interface EventEntry {
  count: number;
  listeners: number;
  total_duration: number;
}

export interface EventData {
  events: Record<string, EventEntry>;
  total_count: number;
  unique_count: number;
}

// Exception collector — matches ExceptionCollector::getData()
export interface ExceptionEntry {
  class: string;
  message: string;
  code: number;
  file: string;
  line: number;
  trace: Array<{
    file?: string;
    line?: number;
    function?: string;
    class?: string;
    type?: string;
  }>;
  previous: ExceptionEntry | null;
}

export interface ExceptionData {
  has_exception: boolean;
  exception?: ExceptionEntry;
}

// Cache collector — matches CacheCollector::getData()
export interface CacheOperation {
  type: "hit" | "miss" | "write" | "delete";
  key: string;
  store: string | null;
}

export interface CacheData {
  hits: number;
  misses: number;
  writes: number;
  deletes: number;
  total_operations: number;
  hit_ratio: number;
  operations: CacheOperation[];
}

// Mail collector — matches MailCollector::getData()
export interface MailEntry {
  to: string[];
  from: string[];
  subject: string;
}

export interface MailData {
  messages: MailEntry[];
  total_count: number;
}

// View collector — matches ViewCollector::getData()
export interface ViewEntry {
  name: string;
  path: string;
  data_keys: string[];
  render_time: number | null;
}

export interface ViewData {
  views: ViewEntry[];
  total_count: number;
  total_render_time: number;
}

// Gate collector — matches GateCollector::getData()
export interface GateEntry {
  ability: string;
  result: boolean;
  user: string | null;
  arguments: unknown[];
}

export interface GateData {
  checks: GateEntry[];
  total_count: number;
  allowed_count: number;
  denied_count: number;
}

// HTTP client collector — matches HttpClientCollector::getData()
export interface HttpClientEntry {
  method: string;
  url: string;
  status_code: number | null;
  duration_ms: number;
  request_headers: Record<string, string[]>;
  response_headers: Record<string, string[]>;
}

export interface HttpClientData {
  requests: HttpClientEntry[];
  total_count: number;
  total_duration: number;
}

// API response from ProfilerController::index()
export interface ProfilesResponse {
  profiles: ProfileSummary[];
  total: number;
}
