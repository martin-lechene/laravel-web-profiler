import {
  NavLink,
  Outlet,
  useOutletContext,
  useParams,
  useLocation,
  Link,
} from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Clock, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { fetchProfile } from "@/api/profiler";
import { COLLECTOR_CONFIG } from "@/lib/collectors";
import type { Profile } from "@/types/profiler";
import { Skeleton } from "@/components/ui/skeleton";
import { SfBadge } from "@/components/shared/SfBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";

const METHOD_VARIANTS: Record<string, "green" | "gray" | "yellow" | "red"> = {
  GET: "green",
  POST: "gray",
  PUT: "yellow",
  PATCH: "yellow",
  DELETE: "red",
  HEAD: "gray",
  OPTIONS: "gray",
};

function ProfileToolbar({ profile }: { profile: Profile }) {
  return (
    <div className="border-b border-[var(--sf-dark-border)] light:border-[var(--sf-gray-200)] bg-[var(--sf-dark-surface)] light:bg-[var(--sf-gray-50)] shrink-0">
      <div className="flex items-center gap-2 px-4 py-1.5 text-[12px]">
        <SfBadge variant={METHOD_VARIANTS[profile.method] ?? "gray"}>
          {profile.method}
        </SfBadge>
        <StatusBadge status={profile.status_code} />
        <span className="text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
          IP {profile.ip ?? "127.0.0.1"}
        </span>
        <span className="text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
          Profiled on {new Date((profile.time ?? 0) * 1000).toLocaleString()}
        </span>
        <span className="ml-auto font-mono text-[11px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-400)]">
          Token: {profile.token.slice(0, 6)}
        </span>
      </div>
      <div className="px-4 pb-2">
        <span className="font-mono text-[13px] font-semibold text-[var(--sf-green)]">
          {profile.url}
        </span>
      </div>
    </div>
  );
}

function formatDuration(ms: number): string {
  if (ms >= 1000) return (ms / 1000).toFixed(1) + "s";
  return ms.toFixed(0) + "ms";
}

function formatMemory(bytes: number): string {
  if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + " MB";
  if (bytes >= 1024) return (bytes / 1024).toFixed(0) + " KB";
  return bytes + " B";
}

export default function ProfileLayout() {
  const { token } = useParams<{ token: string }>();
  const location = useLocation();
  const { t } = useTranslation();

  const {
    data: profile,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["profile", token],
    queryFn: () => fetchProfile(token!),
    enabled: !!token,
  });

  if (isLoading) {
    return (
      <div className="flex h-full">
        <div className="w-[220px] border-r border-[var(--sf-dark-border)] flex flex-col gap-2 p-3 bg-[var(--sf-dark-panel)]">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-7 w-full rounded-sm" />
          ))}
        </div>
        <div className="flex-1 p-6">
          <Skeleton className="h-full w-full rounded-sm" />
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-[var(--sf-red)]">
          {t("profile.failed_to_load")}{" "}
          {(error as Error)?.message || t("profile.not_found")}
        </p>
      </div>
    );
  }

  const collectors = profile.collectors ?? {};
  const orderedCollectors = Object.keys(COLLECTOR_CONFIG).filter(
    (name) => name in collectors,
  );

  const pathParts = location.pathname.split("/").filter(Boolean);
  const activePanel =
    pathParts.length >= 2 ? pathParts[pathParts.length - 1] : undefined;

  // Extract key metrics for sidebar header
  const timeData = collectors.time as { duration_ms?: number } | undefined;
  const memData = collectors.memory as
    | { peak_memory_bytes?: number }
    | undefined;
  const queryData = collectors.query as
    | { total_count?: number; total_time_ms?: number }
    | undefined;

  return (
    <SidebarProvider defaultOpen>
      <Sidebar collapsible="icon" variant="sidebar">
        <SidebarHeader className="p-3">
          {/* Search profiles link */}
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild size="sm">
                <Link
                  to="/"
                  className="flex items-center gap-2 text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)] hover:text-[var(--sf-dark-text)] light:hover:text-[var(--sf-gray-800)]"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span className="text-[12px]">Search profiles</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>

          {/* Inline metrics summary */}
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {timeData?.duration_ms != null && (
              <div className="flex flex-col items-center rounded-sm bg-[var(--sf-dark-surface)] light:bg-[var(--sf-gray-100)] px-2 py-1.5">
                <span className="text-[13px] font-bold tabular-nums text-[var(--sf-green)]">
                  {formatDuration(timeData.duration_ms)}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
                  Time
                </span>
              </div>
            )}
            {memData?.peak_memory_bytes != null && (
              <div className="flex flex-col items-center rounded-sm bg-[var(--sf-dark-surface)] light:bg-[var(--sf-gray-100)] px-2 py-1.5">
                <span className="text-[13px] font-bold tabular-nums text-[var(--sf-dark-text)] light:text-[var(--sf-gray-700)]">
                  {formatMemory(memData.peak_memory_bytes)}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
                  Memory
                </span>
              </div>
            )}
          </div>
        </SidebarHeader>

        <SidebarSeparator />

        <SidebarContent className="overflow-hidden">
          <SidebarGroup>
            <SidebarGroupLabel className="text-[10px] uppercase tracking-wider font-semibold">
              {t("nav.collectors")}
            </SidebarGroupLabel>
            <SidebarMenu>
              {orderedCollectors.map((name) => {
                const config = COLLECTOR_CONFIG[name];
                if (!config) return null;
                const Icon = config.icon;
                const count = config.getCount?.(collectors[name]);

                return (
                  <SidebarMenuItem key={name}>
                    <SidebarMenuButton
                      asChild
                      tooltip={t(`collectors.${name}`)}
                      isActive={activePanel === name}
                    >
                      <NavLink to={name}>
                        <Icon className="h-4 w-4" />
                        <span className="text-[12px]">
                          {t(`collectors.${name}`)}
                        </span>
                      </NavLink>
                    </SidebarMenuButton>
                    {count !== undefined && count > 0 && (
                      <SidebarMenuBadge>{count}</SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>

          <SidebarGroup className="mt-auto">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip={t("nav.timeline")}
                  isActive={activePanel === "timeline"}
                >
                  <NavLink to="timeline">
                    <Clock className="h-4 w-4" />
                    <span className="text-[12px]">{t("nav.timeline")}</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="p-3">
          <div className="flex items-center gap-2 text-[10px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-400)]">
            <span className="font-mono">{token?.slice(0, 8)}</span>
            {queryData && (
              <span className="ml-auto">
                {queryData.total_count ?? 0} db &middot;{" "}
                {(queryData.total_time_ms ?? 0).toFixed(0)}ms
              </span>
            )}
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarRail />

      <SidebarInset>
        <ProfileToolbar profile={profile} />
        <main className="flex-1 min-w-0 overflow-x-auto overflow-y-auto p-5">
          <Outlet context={profile satisfies Profile} />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useProfile() {
  return useOutletContext<Profile>();
}
