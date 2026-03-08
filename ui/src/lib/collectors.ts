import React from "react";
import {
  Clock,
  Database,
  FileText,
  Globe,
  MemoryStick,
  Route,
  Zap,
  AlertTriangle,
  HardDrive,
  Mail,
  Eye,
  Shield,
  Wifi,
} from "lucide-react";
import { RequestPanel } from "@/components/panels/RequestPanel";
import { QueryPanel } from "@/components/panels/QueryPanel";
import { LogPanel } from "@/components/panels/LogPanel";
import { TimePanel } from "@/components/panels/TimePanel";
import { MemoryPanel } from "@/components/panels/MemoryPanel";
import { RoutePanel } from "@/components/panels/RoutePanel";
import { EventPanel } from "@/components/panels/EventPanel";
import { ExceptionPanel } from "@/components/panels/ExceptionPanel";
import { CachePanel } from "@/components/panels/CachePanel";
import { MailPanel } from "@/components/panels/MailPanel";
import { ViewPanel } from "@/components/panels/ViewPanel";
import GatePanel from "@/components/panels/GatePanel";
import HttpClientPanel from "@/components/panels/HttpClientPanel";
import JsonPanel from "@/components/panels/JsonPanel";

export const COLLECTOR_CONFIG: Record<
  string,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    getCount?: (data: any) => number | undefined;
  }
> = {
  request: { label: "Request", icon: Globe },
  time: { label: "Performance", icon: Clock },
  memory: { label: "Memory", icon: MemoryStick },
  query: {
    label: "Queries",
    icon: Database,
    getCount: (d) => d?.total_count ?? d?.queries?.length,
  },
  log: {
    label: "Logs",
    icon: FileText,
    getCount: (d) => d?.logs?.length,
  },
  route: { label: "Route", icon: Route },
  event: {
    label: "Events",
    icon: Zap,
    getCount: (d) => d?.total_count,
  },
  exception: { label: "Exception", icon: AlertTriangle },
  cache: {
    label: "Cache",
    icon: HardDrive,
    getCount: (d) => (d?.hits ?? 0) + (d?.misses ?? 0),
  },
  mail: {
    label: "Mail",
    icon: Mail,
    getCount: (d) => d?.messages?.length,
  },
  view: {
    label: "Views",
    icon: Eye,
    getCount: (d) => d?.views?.length,
  },
  gate: {
    label: "Gate",
    icon: Shield,
    getCount: (d) => d?.checks?.length,
  },
  http_client: {
    label: "HTTP",
    icon: Wifi,
    getCount: (d) => d?.requests?.length,
  },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const PANEL_COMPONENTS: Record<string, React.ComponentType<any>> = {
  request: RequestPanel,
  time: TimePanel,
  memory: MemoryPanel,
  query: QueryPanel,
  log: LogPanel,
  route: RoutePanel,
  event: EventPanel,
  exception: ExceptionPanel,
  cache: CachePanel,
  mail: MailPanel,
  view: ViewPanel,
  gate: GatePanel,
  http_client: HttpClientPanel,
};

export { JsonPanel };
